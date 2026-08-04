import asyncio
import smtplib
import logging
from email.mime.text import MIMEText
from email.mime.multipart import MIMEMultipart
from typing import Dict, Any
from celery.utils.log import get_task_logger
from sqlalchemy import select, func

from app.workers.celery_app import celery_app
from app.core.config import settings
from app.core.database import AsyncSessionLocal
from app.db.models.models import PriceAlert, SupermarketProduct, PriceHistory

logger = get_task_logger(__name__)

def send_email_smtp(to_email: str, subject: str, html_content: str):
    """Función auxiliar para enviar correos vía SMTP (AWS SES / SendGrid / Gmail)."""
    msg = MIMEMultipart("alternative")
    msg["Subject"] = subject
    msg["From"] = settings.SMTP_FROM_EMAIL
    msg["To"] = to_email

    msg.attach(MIMEText(html_content, "html"))

    try:
        with smtplib.SMTP(settings.SMTP_HOST, settings.SMTP_PORT) as server:
            if settings.SMTP_TLS:
                server.starttls()
            if settings.SMTP_USER and settings.SMTP_PASSWORD:
                server.login(settings.SMTP_USER, settings.SMTP_PASSWORD)
            server.sendmail(settings.SMTP_FROM_EMAIL, to_email, msg.as_string())
        logger.info(f"Correo electrónico enviado con éxito a {to_email}")
    except Exception as e:
        logger.error(f"Fallo al enviar correo a {to_email}: {str(e)}")
        raise e


@celery_app.task(
    name="app.workers.tasks.check_price_drops_and_notify_task",
    bind=True,
    max_retries=2
)
def check_price_drops_and_notify_task(self, scraper_result: Dict[str, Any]):
    """
    Tarea de Celery que revisa si alguno de los productos procesados
    ha bajado de precio con respecto a las alertas activas en PostgreSQL.
    """
    logger.info("Iniciando revisión de alertas de precio...")
    
    supermarket_id = scraper_result.get("supermarket")
    if not supermarket_id:
        logger.error("No se especificó el supermercado en el resultado de scraping.")
        return {"status": "error", "message": "Falta el campo 'supermarket'"}

    try:
        # Ejecutamos el flujo asíncrono utilizando el event loop
        notifications_sent = asyncio.run(check_alerts_for_supermarket(supermarket_id))
        return {"status": "success", "alerts_triggered": notifications_sent}

    except Exception as exc:
        logger.error(f"Error procesando alertas de precio: {str(exc)}")
        raise self.retry(exc=exc, countdown=60)


async def check_alerts_for_supermarket(supermarket_id: str) -> int:
    """
    Función interna asíncrona que consulta la base de datos y evalúa las alertas de precios.
    """
    async with AsyncSessionLocal() as session:
        # Subconsulta para obtener la fecha de scraping más reciente de cada producto
        latest_price_subquery = (
            select(
                PriceHistory.supermarket_product_id,
                func.max(PriceHistory.scraped_at).label("latest_scraped_at")
            )
            .group_by(PriceHistory.supermarket_product_id)
            .subquery()
        )

        # Consulta principal para obtener las alertas activas, el producto y el último precio registrado
        stmt = (
            select(PriceAlert, SupermarketProduct, PriceHistory)
            .join(SupermarketProduct, PriceAlert.supermarket_product_id == SupermarketProduct.id)
            .join(
                latest_price_subquery,
                SupermarketProduct.id == latest_price_subquery.c.supermarket_product_id
            )
            .join(
                PriceHistory,
                (PriceHistory.supermarket_product_id == latest_price_subquery.c.supermarket_product_id) &
                (PriceHistory.scraped_at == latest_price_subquery.c.latest_scraped_at)
            )
            .where(PriceAlert.is_active == True)
            .where(SupermarketProduct.supermarket_id == supermarket_id)
        )

        result = await session.execute(stmt)
        rows = result.all()
        notifications_sent = 0

        for alert, product, history in rows:
            # Condición de activación: El precio actual es menor o igual al precio objetivo
            if history.price <= alert.target_price:
                logger.info(
                    f"¡Alerta activada! Producto '{product.title}' bajó a {history.price}€ "
                    f"(Objetivo: {alert.target_price}€) para {alert.user_email}"
                )

                # Renderizar plantilla HTML simple del correo
                html_body = f"""
                <h2>¡Buenas noticias! Bajada de precio detectada</h2>
                <p>El producto <strong>{product.title}</strong> ha bajado de precio en <strong>{product.supermarket_id.capitalize()}</strong>.</p>
                <ul>
                    <li><strong>Precio objetivo del usuario:</strong> {alert.target_price} €</li>
                    <li><strong>Nuevo precio actual:</strong> <span style="color: green; font-weight: bold;">{history.price} €</span></li>
                    <li><strong>Formato:</strong> {product.format_description or 'N/A'}</li>
                </ul>
                <p><a href="https://cestaradar.com/product/{product.sku}">Ver producto en CestaRadar</a></p>
                """

                # Enviar correo de forma asíncrona usando to_thread para no bloquear el loop de asyncio
                subject = f"¡Bajada de precio! {product.title} a {history.price}€"
                try:
                    await asyncio.to_thread(
                        send_email_smtp,
                        to_email=alert.user_email,
                        subject=subject,
                        html_content=html_body
                    )
                    # Desactivar la alerta una vez notificada para evitar spamear al usuario
                    alert.is_active = False
                    notifications_sent += 1
                except Exception as email_err:
                    logger.error(f"No se pudo procesar la notificación de alerta {alert.id} debido a un error de email: {str(email_err)}")

        if notifications_sent > 0:
            await session.commit()

        logger.info(f"Proceso de alertas completado. Notificaciones enviadas: {notifications_sent}")
        return notifications_sent