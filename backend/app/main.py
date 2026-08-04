from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from app.core.database import engine, Base
from app.workers.tasks import run_daily_pipeline
from app.api.api_router import router as api_router

app = FastAPI(
    title="Supermarket Price Tracker API",
    description="API para el seguimiento y alertas de precios de supermercados",
    version="1.0.0"
)

# Configuración de CORS para permitir la comunicación del frontend
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],  # En producción, restringir a los orígenes correspondientes
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Registrar las rutas de la API
app.include_router(api_router)

@app.on_event("startup")
async def startup_event():
    # Inicializar de forma automática las tablas de la base de datos al arrancar
    async with engine.begin() as conn:
        await conn.run_sync(Base.metadata.create_all)

@app.get("/")
def read_root():
    return {
        "name": "Supermarket Price Tracker API",
        "status": "online",
        "description": "Monitoreo automático de precios de supermercados y alertas de bajadas de precio"
    }

@app.post("/scrapers/run")
def trigger_scrapers():
    """Ejecuta el pipeline de scraping y validación de alertas en segundo plano."""
    task = run_daily_pipeline.delay()
    return {
        "status": "triggered",
        "task_id": task.id,
        "detail": "El pipeline diario ha sido encolado en Celery en segundo plano."
    }
