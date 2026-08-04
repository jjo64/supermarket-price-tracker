import asyncio
import logging
from celery import chain
from celery.utils.log import get_task_logger
from app.workers.celery_app import celery_app
from app.scrapers.mercadona import MercadonaScraper
from app.workers.alert_tasks import check_price_drops_and_notify_task
from app.services.product_service import save_products_to_db

logger = get_task_logger(__name__)

@celery_app.task(name="app.workers.tasks.run_mercadona_scraper_task", bind=True, max_retries=3)
def run_mercadona_scraper_task(self):
    """
    Tarea de Celery para ejecutar el scraper de Mercadona.
    Al ser un método asíncrono (asyncio), creamos un event loop para su ejecución.
    """
    logger.info("Iniciando tarea programada: Scraping Mercadona...")
    
    try:
        # Instanciamos el scraper
        scraper = MercadonaScraper(max_concurrent_requests=5)
        
        # Ejecutamos el loop asíncrono dentro del worker síncrono de Celery
        products = asyncio.run(scraper.run())
        
        logger.info(f"Scraping finalizado exitosamente. Total productos obtenidos: {len(products)}")
        
        # Guardamos en la base de datos PostgreSQL de forma asíncrona
        asyncio.run(save_products_to_db(products))
        
        return {
            "status": "success",
            "supermarket": "mercadona",
            "total_extracted": len(products)
        }

    except Exception as exc:
        logger.error(f"Error durante el scraping de Mercadona: {str(exc)}")
        # Reintentar la tarea tras 5 minutos en caso de fallo de red/servidor
        raise self.retry(exc=exc, countdown=300)

@celery_app.task(name="app.workers.tasks.run_daily_pipeline")
def run_daily_pipeline():
    """
    Flujo continuo (Pipeline): 
    1. Ejecuta el scraper de Mercadona y guarda los productos.
    2. Pasa los metadatos a la tarea de verificación de alertas.
    """
    pipeline = chain(
        run_mercadona_scraper_task.s(),
        check_price_drops_and_notify_task.s() 
    )
    pipeline.apply_async()