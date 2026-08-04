from pydantic import BaseModel, HttpUrl
from typing import Optional

class ExtractedProduct(BaseModel):
    supermarket_id: str = "mercadona"
    sku: str # ID unico en Mercadona
    name: str # Nombre del producto (ej: "Aceite de oliva virgen extra")
    format_description: Optional[str] #Ej: "Botella 1 L"
    price: float # Precio actual en €
    price_per_unit: Optional[float] # Precio normalizado (€/kg o €/L)
    unit_name: Optional[str] # "kg", "L", "ud"
    image_url: Optional[str]
    category_name: str

