import asyncio
import sys
from app.core.database import engine, Base
# Importar todos los modelos para que SQLAlchemy los reconozca en Base.metadata
from app.db.models.models import Supermarket, Product, SupermarketProduct, PriceHistory, PriceAlert

async def init_db():
    print("Conectando con la base de datos y creando tablas...")
    try:
        async with engine.begin() as conn:
            await conn.run_sync(Base.metadata.create_all)
        print("¡Tablas creadas con éxito en la base de datos!")
    except Exception as e:
        print(f"Error inicializando la base de datos: {e}", file=sys.stderr)
        sys.exit(1)

if __name__ == "__main__":
    asyncio.run(init_db())
