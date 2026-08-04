# app/db/sync_catalog.py
import asyncio
import uuid
from sqlalchemy import select
from app.core.database import AsyncSessionLocal
from app.db.models.models import SupermarketProduct, Product

def extract_brand(title: str) -> str:
    title_lower = title.lower()
    brands = {
        "hacendado": "Hacendado",
        "deliplus": "Deliplus",
        "bosque verde": "Bosque Verde",
        "compy": "Compy",
        "danone": "Danone",
        "bimbo": "Bimbo",
        "coca-cola": "Coca-Cola",
        "coca cola": "Coca-Cola",
        "fanta": "Fanta",
        "nestle": "Nestle",
        "pescanova": "Pescanova",
        "gallina blanca": "Gallina Blanca",
        "carretilla": "Carretilla",
        "gullon": "Gullón",
        "central lechera asturiana": "Central Lechera Asturiana",
        "pascual": "Pascual",
        "el pozo": "El Pozo",
        "elpozo": "El Pozo",
        "campofrio": "Campofrio",
        "knorr": "Knorr",
        "orlando": "Orlando",
        "coosur": "Coosur",
        "carbonell": "Carbonell",
        "heineken": "Heineken",
        "mahou": "Mahou",
        "cruzial": "Cruzial",
        "valiente": "Valiente",
        "san miguel": "San Miguel",
        "estrella galicia": "Estrella Galicia",
        "don simon": "Don Simón",
        "don simón": "Don Simón",
        "herdez": "Herdez",
        "gallo": "Gallo",
        "ybarra": "Ybarra",
    }
    for key, val in brands.items():
        if key in title_lower:
            return val
    return "Genérico"

def classify_category(title: str) -> str:
    title_lower = title.lower()
    
    # 1. Aceites y vinagres
    if any(x in title_lower for x in ["aceite", "vinagre", "oliva", "girasol"]):
        return "Aceites y vinagres"
        
    # 2. Lácteos
    if any(x in title_lower for x in ["leche", "yogur", "queso", "mantequilla", "nata", "cuajada", "kefir", "bífidus", "postre lácteo", "lactive", "petit"]):
        return "Lácteos"
        
    # 3. Pan y bollería
    if any(x in title_lower for x in ["pan ", "pan de", "molde", "croissant", "bollo", "magdalena", "galleta", "bizcocho", "tarta", "hojaldre", "roscón", "brioche", "colines", "picos", "tostadas"]):
        return "Pan y bollería"
        
    # 4. Carnes y aves
    if any(x in title_lower for x in ["pollo", "pavo", "cerdo", "vacuno", "ternera", "burguer", "salchicha", "jamón", "chorizo", "lomo", "panceta", "carne", "picada", "pechuga", "muslo", "chistorra", "morcilla", "cordero"]):
        return "Carnes y aves"
        
    # 5. Pescado y marisco
    if any(x in title_lower for x in ["pescado", "salmón", "atún", "merluza", "bacalao", "marisco", "gamba", "langostino", "pulpo", "calamar", "mejillón", "sepia", "lubina", "dorada", "trucha", "gulas", "sardina"]):
        return "Pescado y marisco"
        
    # 6. Huevos
    if "huevo" in title_lower:
        return "Huevos"
        
    # 7. Arroces y pastas
    if any(x in title_lower for x in ["arroz", "tallarines", "macarrones", "espaguetis", "pasta", "fideos", "harina", "legumbre", "garbanzo", "lenteja", "alubia", "cuscus", "sémola"]):
        return "Arroces y pastas"
        
    # 8. Higiene personal
    if any(x in title_lower for x in ["champú", "gel", "jabón", "desodorante", "dientes", "dental", "colonia", "perfume", "afeitar", "crema", "maquillaje", "compresa", "pañal", "toallitas"]):
        return "Higiene personal"
        
    # 9. Limpieza del hogar
    if any(x in title_lower for x in ["detergente", "suavizante", "lavavajillas", "limpiador", "lejía", "fregona", "estropajo", "papel higiénico", "servilleta", "quitagrasas", "insecticida"]):
        return "Limpieza del hogar"
        
    # 10. Bebidas
    if any(x in title_lower for x in ["agua", "refresco", "coca", "fanta", "zumo", "cerveza", "vino", "bebida", "sidra", "cava", "tónica", "gaseosa", "néctar"]):
        return "Bebidas"
        
    # 11. Dulces y snacks
    if any(x in title_lower for x in ["chocolate", "caramelo", "gominola", "patatas fritas", "snack", "pipas", "cacahuete", "almendra", "nuez", "dulce", "bombón", "turrón", "mazapán", "gofre", "crema de cacao"]):
        return "Dulces y snacks"
        
    # 12. Conservas
    if any(x in title_lower for x in ["conserva", "lata", "tomate frito", "aceituna", "pepinillo", "alcaparra", "pimiento en conserva", "esparrago"]):
        return "Conservas"
        
    return "Otros"

async def sync():
    print("Iniciando sincronización del catálogo...")
    async with AsyncSessionLocal() as session:
        # Obtener todos los productos de supermercados que no están vinculados a un producto global
        stmt = select(SupermarketProduct).where(SupermarketProduct.product_id == None)
        res = await session.execute(stmt)
        sps = res.scalars().all()
        print(f"Encontrados {len(sps)} productos de supermercado sin vincular.")
        
        if not sps:
            print("No hay productos pendientes de vincular.")
            return

        # Para agruparlos y evitar duplicar el catálogo global, usamos una clave (title, brand, category)
        product_map = {}
        linked_count = 0
        created_count = 0
        
        for sp in sps:
            title = sp.title
            brand = extract_brand(title)
            category = classify_category(title)
            
            key = (title.strip().lower(), brand.lower(), category.lower())
            
            if key not in product_map:
                # Verificar si ya existe un producto global con este nombre, marca y categoría en la BD
                stmt_p = select(Product).where(
                    Product.name == title,
                    Product.brand == brand,
                    Product.category_name == category
                )
                p_res = await session.execute(stmt_p)
                p_obj = p_res.scalar_one_or_none()
                
                if not p_obj:
                    # Crear nuevo producto global
                    p_obj = Product(
                        id=str(uuid.uuid4()),
                        name=title,
                        brand=brand,
                        category_name=category,
                        image_url=None
                    )
                    session.add(p_obj)
                    created_count += 1
                    
                product_map[key] = p_obj
                
            # Vincular el producto del supermercado al producto global
            sp.product_id = product_map[key].id
            linked_count += 1
            
            # Hacer commits parciales para no saturar la memoria
            if linked_count % 500 == 0:
                await session.flush()
                
        await session.commit()
        print(f"Sincronización completada: creados {created_count} productos globales, vinculados {linked_count} productos de supermercado.")

if __name__ == "__main__":
    asyncio.run(sync())
