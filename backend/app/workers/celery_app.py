import os
from celery import Celery
from celery.schedules import crontab

# URLs de Redis (tomadas de variables de entorno con fallbacks locales)
REDIS_BROKER_URL = os.getenv("REDIS_BROKER_URL", "redis://localhost:6379/0")

# Si se proporciona REDIS_RESULT_BACKEND la usamos; de lo contrario, derivamos la URL del broker cambiando la base de datos a /1
default_result_backend = REDIS_BROKER_URL.rsplit("/", 1)[0] + "/1" if REDIS_BROKER_URL.startswith("redis") else "redis://localhost:6379/1"
REDIS_RESULT_BACKEND = os.getenv("REDIS_RESULT_BACKEND", default_result_backend)

celery_app = Celery(
    "supermarket_tracker_workers",
    broker=REDIS_BROKER_URL,
    backend=REDIS_RESULT_BACKEND,
    include=["app.workers.tasks"]  # Módulo donde registramos las tareas
)

# Configuración técnica de Celery
celery_app.conf.update(
    task_serializer="json",
    accept_content=["json"],
    result_serializer="json",
    timezone="Europe/Madrid",
    enable_utc=True,
    task_track_started=True,
    task_time_limit=3600,  # Límite máximo de 1 hora por tarea para prevenir colgado
    broker_connection_retry_on_startup=True,  # Silencia advertencias de Celery 5.3+
)

# Programador de Tareas (Celery Beat Schedule)
celery_app.conf.beat_schedule = {
    "scrape-mercadona-nightly": {
        "task": "app.workers.tasks.run_mercadona_scraper_task",
        # Ejecutar todas las noches a las 02:00 AM (Hora de Madrid)
        "schedule": crontab(hour=2, minute=0),
    },
}