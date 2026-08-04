# app/scrapers/mercadona.py
import asyncio
import logging
import httpx
from typing import List, Optional
from app.schemas.product import ExtractedProduct

logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)

class MercadonaScraper:
    BASE_URL = "https://tienda.mercadona.es/api"
    HEADERS = {
        "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/125.0.0.0 Safari/537.36",
        "Accept": "application/json",
    }

    def __init__(self, postal_code: str = "28001", max_concurrent_requests: int = 5):
        # Limitamos la concurrencia para evitar bloqueos por Rate Limiting
        self.semaphore = asyncio.Semaphore(max_concurrent_requests)
        self.postal_code = postal_code

    async def initialize_session(self, client: httpx.AsyncClient) -> None:
        """Establece el código postal en la sesión para evitar errores 403."""
        url = f"{self.BASE_URL}/postal-codes/actions/change-pc/"
        payload = {"new_postal_code": self.postal_code}
        logger.info(f"[Mercadona] Estableciendo código postal a {self.postal_code}...")
        
        max_retries = 3
        backoff = 1.0
        for attempt in range(max_retries):
            try:
                response = await client.put(url, json=payload)
                if response.status_code == 200:
                    data = response.json()
                    logger.info(f"[Mercadona] Código postal establecido correctamente. Info: {data}")
                    return
                elif response.status_code in (403, 429):
                    logger.warning(f"[Mercadona] Intento {attempt + 1}/{max_retries} de inicialización fallido con {response.status_code}. Esperando {backoff}s...")
                    await asyncio.sleep(backoff)
                    backoff *= 2.0
                else:
                    response.raise_for_status()
            except Exception as e:
                if attempt == max_retries - 1:
                    raise
                logger.warning(f"[Mercadona] Intento {attempt + 1}/{max_retries} de inicialización fallido con excepción: {str(e)}. Esperando {backoff}s...")
                await asyncio.sleep(backoff)
                backoff *= 2.0

    async def get_categories(self, client: httpx.AsyncClient) -> List[int]:
        """Obtiene la lista de IDs de todas las categorías de Mercadona."""
        url = f"{self.BASE_URL}/categories/"
        response = await client.get(url)
        response.raise_for_status()
        data = response.json()
        
        category_ids = []
        for parent_cat in data.get("results", []):
            for sub_cat in parent_cat.get("categories", []):
                category_ids.append(sub_cat["id"])
        
        logger.info(f"[Mercadona] Obtenidas {len(category_ids)} categorías.")
        return category_ids

    async def scrape_category(self, client: httpx.AsyncClient, category_id: int) -> List[ExtractedProduct]:
        """Extrae los productos de una categoría específica respetando la concurrencia."""
        async with self.semaphore:
            # Añadimos un pequeño retardo inicial para espaciar las peticiones y evitar rate limiting de Akamai
            await asyncio.sleep(0.25)
            
            url = f"{self.BASE_URL}/categories/{category_id}/"
            max_retries = 3
            backoff = 1.0
            
            for attempt in range(max_retries):
                try:
                    response = await client.get(url)
                    if response.status_code == 200:
                        data = response.json()
                        category_name = data.get("name", "Sin Categoría")
                        extracted_products = []

                        for subcat in data.get("categories", []):
                            for item in subcat.get("products", []):
                                price_instructions = item.get("price_instructions", {})
                                
                                # Construimos format_description dinámicamente
                                packaging = item.get("packaging")
                                unit_size = price_instructions.get("unit_size")
                                reference_format = price_instructions.get("reference_format")
                                
                                format_parts = []
                                if packaging:
                                    format_parts.append(packaging)
                                if unit_size is not None:
                                    # Formateamos el float de forma más amigable
                                    size_str = str(int(unit_size)) if isinstance(unit_size, (int, float)) and float(unit_size).is_integer() else str(unit_size)
                                    format_parts.append(size_str)
                                if reference_format:
                                    format_parts.append(reference_format)
                                    
                                format_description = " ".join(format_parts) if format_parts else None
                                
                                product = ExtractedProduct(
                                    sku=str(item["id"]),
                                    name=item.get("display_name", ""),
                                    format_description=format_description,
                                    price=float(price_instructions.get("unit_price", 0.0)),
                                    price_per_unit=float(price_instructions.get("reference_price", 0.0)) if price_instructions.get("reference_price") else None,
                                    unit_name=price_instructions.get("reference_format"),
                                    image_url=item.get("thumbnail"),
                                    category_name=category_name
                                )
                                extracted_products.append(product)

                        return extracted_products
                    
                    elif response.status_code in (403, 429):
                        logger.warning(f"[Mercadona] Intento {attempt + 1}/{max_retries} fallido con {response.status_code} para categoría {category_id}. Esperando {backoff}s...")
                        await asyncio.sleep(backoff)
                        backoff *= 2.0
                    else:
                        logger.warning(f"[Mercadona] Error {response.status_code} en categoría {category_id}")
                        return []
                        
                except Exception as e:
                    if attempt == max_retries - 1:
                        logger.error(f"[Mercadona] Excepción final escaneando categoría {category_id}: {str(e)}")
                        return []
                    logger.warning(f"[Mercadona] Intento {attempt + 1}/{max_retries} fallido con excepción: {str(e)}. Esperando {backoff}s...")
                    await asyncio.sleep(backoff)
                    backoff *= 2.0
            
            logger.error(f"[Mercadona] No se pudo obtener la categoría {category_id} tras {max_retries} intentos.")
            return []

    async def run(self) -> List[ExtractedProduct]:
        """Ejecuta el pipeline completo de extracción asíncrona."""
        async with httpx.AsyncClient(headers=self.HEADERS, timeout=15.0) as client:
            await self.initialize_session(client)
            category_ids = await self.get_categories(client)
            
            # Disparamos todas las peticiones concurrentemente con asyncio.gather
            tasks = [self.scrape_category(client, cat_id) for cat_id in category_ids]
            results = await asyncio.gather(*tasks)

            # Aplanamos la lista de listas
            all_products = [product for sublist in results for product in sublist]
            logger.info(f"[Mercadona] Extracción finalizada. Total productos: {len(all_products)}")
            return all_products


# Punto de entrada para prueba local individual
if __name__ == "__main__":
    scraper = MercadonaScraper()
    products = asyncio.run(scraper.run())
    
    # Imprimimos los 3 primeros productos de muestra
    for p in products[:3]:
        print(p.model_dump_json(indent=2))