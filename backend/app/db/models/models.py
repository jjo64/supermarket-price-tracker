# app/db/models/models.py
from datetime import datetime
from typing import List, Optional
from sqlalchemy import String, Float, Boolean, DateTime, ForeignKey, Index, Text
from sqlalchemy.orm import Mapped, mapped_column, relationship
from app.core.database import Base


class Supermarket(Base):
    __tablename__ = "supermarkets"

    id: Mapped[str] = mapped_column(String(50), primary_key=True)  # ej: 'mercadona', 'carrefour'
    name: Mapped[str] = mapped_column(String(100), nullable=False)
    website_url: Mapped[Optional[str]] = mapped_column(String(255))
    is_active: Mapped[bool] = mapped_column(Boolean, default=True)

    # Relación
    products: Mapped[List["SupermarketProduct"]] = relationship(back_populates="supermarket")


class Product(Base):
    """Producto base / genérico en el catálogo global."""
    __tablename__ = "products"

    id: Mapped[str] = mapped_column(String(36), primary_key=True)  # UUID v4
    name: Mapped[str] = mapped_column(String(255), nullable=False, index=True)
    brand: Mapped[Optional[str]] = mapped_column(String(100), index=True)
    category_name: Mapped[str] = mapped_column(String(100), index=True)
    image_url: Mapped[Optional[str]] = mapped_column(Text)
    created_at: Mapped[datetime] = mapped_column(DateTime, default=datetime.utcnow)

    # Relaciones
    supermarket_references: Mapped[List["SupermarketProduct"]] = relationship(back_populates="product")


class SupermarketProduct(Base):
    """Enlace entre un producto base y la referencia concreta de un supermercado (SKU)."""
    __tablename__ = "supermarket_products"

    id: Mapped[str] = mapped_column(String(36), primary_key=True)  # UUID
    supermarket_id: Mapped[str] = mapped_column(ForeignKey("supermarkets.id"), nullable=False)
    product_id: Mapped[Optional[str]] = mapped_column(ForeignKey("products.id"), nullable=True)
    sku: Mapped[str] = mapped_column(String(100), nullable=False, index=True)  # ID interno del super
    title: Mapped[str] = mapped_column(String(255), nullable=False)
    format_description: Mapped[Optional[str]] = mapped_column(String(100))     # ej: 'Botella 1 L'
    product_url: Mapped[Optional[str]] = mapped_column(Text)

    # Relaciones
    supermarket: Mapped["Supermarket"] = relationship(back_populates="products")
    product: Mapped[Optional["Product"]] = relationship(back_populates="supermarket_references")
    price_history: Mapped[List["PriceHistory"]] = relationship(back_populates="supermarket_product")

    __table_args__ = (
        Index("idx_supermarket_sku", "supermarket_id", "sku", unique=True),
    )


class PriceHistory(Base):
    """Histórico de precios diario (Serie Temporal)."""
    __tablename__ = "price_history"

    id: Mapped[int] = mapped_column(primary_key=True, autoincrement=True)
    supermarket_product_id: Mapped[str] = mapped_column(ForeignKey("supermarket_products.id"), nullable=False, index=True)
    price: Mapped[float] = mapped_column(Float, nullable=False)               # Precio total en €
    price_per_unit: Mapped[Optional[float]] = mapped_column(Float)           # Precio normalizado (€/kg o €/L)
    unit_name: Mapped[Optional[str]] = mapped_column(String(20))              # 'kg', 'L', 'ud'
    is_offer: Mapped[bool] = mapped_column(Boolean, default=False)
    scraped_at: Mapped[datetime] = mapped_column(DateTime, default=datetime.utcnow, index=True)

    # Relación
    supermarket_product: Mapped["SupermarketProduct"] = relationship(back_populates="price_history")


class PriceAlert(Base):
    """Alertas de usuario cuando un producto baja de precio."""
    __tablename__ = "price_alerts"

    id: Mapped[str] = mapped_column(String(36), primary_key=True)
    user_email: Mapped[str] = mapped_column(String(255), nullable=False, index=True)
    supermarket_product_id: Mapped[str] = mapped_column(ForeignKey("supermarket_products.id"), nullable=False)
    target_price: Mapped[float] = mapped_column(Float, nullable=False)
    is_active: Mapped[bool] = mapped_column(Boolean, default=True)
    created_at: Mapped[datetime] = mapped_column(DateTime, default=datetime.utcnow)