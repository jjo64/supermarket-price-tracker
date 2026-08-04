import uuid
import logging
from typing import List
from sqlalchemy import select
from app.core.database import AsyncSessionLocal
from app.db.models.models import Supermarket, SupermarketProduct, PriceHistory, Product
from app.schemas.product import ExtractedProduct

logger = logging.getLogger(__name__)

async def save_products_to_db(products: List[ExtractedProduct]):
    """
    Guarda una lista de productos extraídos en la base de datos PostgreSQL.
    Realiza un 'upsert' de los registros en 'supermarket_products' y crea una nueva entrada
    en 'price_history' si el precio ha cambiado o si no existían registros previos.
    """
    if not products:
        logger.info("No hay productos para guardar en la base de datos.")
        return

    # Usamos la primera entrada para determinar el ID del supermercado (ej: 'mercadona')
    supermarket_id = products[0].supermarket_id

    async with AsyncSessionLocal() as session:
        try:
            # 1. Aseguramos la existencia del supermercado en la base de datos
            stmt_super = select(Supermarket).where(Supermarket.id == supermarket_id)
            super_res = await session.execute(stmt_super)
            supermarket = super_res.scalar_one_or_none()
            
            if not supermarket:
                logger.info(f"Supermercado '{supermarket_id}' no encontrado. Creándolo en la base de datos...")
                supermarket = Supermarket(
                    id=supermarket_id,
                    name=supermarket_id.capitalize(),
                    is_active=True
                )
                session.add(supermarket)
                await session.commit()
                # Reabrimos la sesión para evitar problemas de persistencia
                await session.close()
                session = AsyncSessionLocal()

            # 2. Cargamos todos los SupermarketProducts existentes para este supermercado en memoria
            stmt_products = select(SupermarketProduct).where(SupermarketProduct.supermarket_id == supermarket_id)
            prod_res = await session.execute(stmt_products)
            existing_products = {p.sku: p for p in prod_res.scalars().all()}

            # 3. Guardamos o actualizamos los productos y añadimos su historial de precio
            for p in products:
                db_product = existing_products.get(p.sku)
                
                if not db_product:
                    # Crear nuevo producto en el catálogo
                    db_product = SupermarketProduct(
                        id=str(uuid.uuid4()),
                        supermarket_id=supermarket_id,
                        sku=p.sku,
                        title=p.name,
                        format_description=p.format_description,
                        product_url=f"https://tienda.mercadona.es/api/products/{p.sku}/"  # O URL generalizable
                    )
                    session.add(db_product)
                    # Lo añadimos a la caché en memoria por si hay duplicados en el lote
                    existing_products[p.sku] = db_product
                else:
                    # Actualizar metadatos si han cambiado
                    if db_product.title != p.name or db_product.format_description != p.format_description:
                        db_product.title = p.name
                        db_product.format_description = p.format_description

                # Asegurar vinculación con el Producto global
                if not db_product.product_id:
                    from app.db.sync_catalog import extract_brand
                    brand = extract_brand(p.name)
                    stmt_global = select(Product).where(
                        Product.name == p.name,
                        Product.brand == brand,
                        Product.category_name == p.category_name
                    )
                    global_res = await session.execute(stmt_global)
                    global_product = global_res.scalar_one_or_none()
                    
                    if not global_product:
                        global_product = Product(
                            id=str(uuid.uuid4()),
                            name=p.name,
                            brand=brand,
                            category_name=p.category_name,
                            image_url=p.image_url
                        )
                        session.add(global_product)
                        await session.flush()
                    
                    db_product.product_id = global_product.id

            # Enviamos los productos creados/actualizados a la transacción para poder consultar sus IDs
            await session.flush()

            # 4. Registrar los precios en el historial
            for p in products:
                db_product = existing_products.get(p.sku)
                if not db_product:
                    continue

                # Consultar el último precio histórico registrado para este producto
                stmt_last_price = (
                    select(PriceHistory)
                    .where(PriceHistory.supermarket_product_id == db_product.id)
                    .order_by(PriceHistory.scraped_at.desc())
                    .limit(1)
                )
                last_price_res = await session.execute(stmt_last_price)
                last_price_record = last_price_res.scalar_one_or_none()

                # Si no hay historial previo, o si el precio ha cambiado, insertamos un registro
                if not last_price_record or last_price_record.price != p.price:
                    new_price_history = PriceHistory(
                        supermarket_product_id=db_product.id,
                        price=p.price,
                        price_per_unit=p.price_per_unit,
                        unit_name=p.unit_name,
                        is_offer=False,
                    )
                    session.add(new_price_history)

            await session.commit()
            logger.info(f"Productos y precios guardados correctamente para {supermarket_id}.")

        except Exception as e:
            await session.rollback()
            logger.error(f"Error guardando productos en la base de datos: {str(e)}")
            raise e
