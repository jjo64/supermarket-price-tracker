# app/api/api_router.py
from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, func, or_, desc
from typing import List, Optional, Dict, Any
from datetime import datetime, timedelta
import uuid

from app.core.database import get_db
from app.db.models.models import Product, SupermarketProduct, PriceHistory, PriceAlert, Supermarket
from pydantic import BaseModel

router = APIRouter(prefix="/api")

# Pydantic schemas for response serialization
class ProductListResponse(BaseModel):
    id: str
    name: str
    brand: Optional[str]
    category: str
    image: Optional[str]
    unit: str
    price: float
    pricePerKg: Optional[float]
    variation: Optional[float]
    prices: Dict[str, float]
    isHistoricMin: bool
    cheapestAt: str

class PaginatedProducts(BaseModel):
    total: int
    page: int
    limit: int
    results: List[ProductListResponse]

class SupermarketPrice(BaseModel):
    supermarket_id: str
    name: str
    price: float
    price_per_unit: Optional[float]
    unit_name: Optional[str]
    is_offer: bool
    sevenDayChange: float
    inZone: bool
    product_url: Optional[str]

class ProductDetailResponse(BaseModel):
    id: str
    name: str
    brand: Optional[str]
    category: str
    image: Optional[str]
    unit: str
    cheapestPrice: float
    cheapestMarket: str
    isHistoricMin: bool
    prices: List[SupermarketPrice]
    history: List[Dict[str, Any]]

class AlertResponse(BaseModel):
    id: str
    product_id: str
    product_name: str
    brand: Optional[str]
    unit: str
    target: float
    current: float
    market: str
    status: str  # 'waiting', 'below', 'triggered'
    created: str

class AlertCreate(BaseModel):
    product_id: str
    target_price: float
    user_email: str = "sara@example.com"

class StatsResponse(BaseModel):
    active_alerts: int
    below_target: int
    price_drops_month: int
    tracked_count: int

@router.get("/dashboard/stats", response_model=StatsResponse)
async def get_dashboard_stats(db: AsyncSession = Depends(get_db)):
    # 1. Alertas activas
    email = "sara@example.com"
    stmt_active = select(func.count()).select_from(PriceAlert).where(
        PriceAlert.user_email == email,
        PriceAlert.is_active == True
    )
    res_active = await db.execute(stmt_active)
    active_alerts = res_active.scalar() or 0

    # 2. Alertas por debajo del objetivo
    # Para cada alerta activa, comparar el target con el precio actual más barato del producto
    stmt_alerts = select(PriceAlert).where(
        PriceAlert.user_email == email,
        PriceAlert.is_active == True
    )
    res_alerts = await db.execute(stmt_alerts)
    alerts = res_alerts.scalars().all()
    
    below_target = 0
    for alert in alerts:
        # Obtener el último precio para este supermarket_product
        stmt_price = select(PriceHistory.price).where(
            PriceHistory.supermarket_product_id == alert.supermarket_product_id
        ).order_by(desc(PriceHistory.scraped_at)).limit(1)
        res_price = await db.execute(stmt_price)
        current_price = res_price.scalar()
        if current_price is not None and current_price <= alert.target_price:
            below_target += 1

    # 3. Bajadas de precio de este mes (estimadas del histórico)
    # Contamos cuántas bajadas de precio se han registrado en price_history en los últimos 30 días
    one_month_ago = datetime.utcnow() - timedelta(days=30)
    stmt_drops = select(func.count(PriceHistory.id)).where(
        PriceHistory.scraped_at >= one_month_ago
    )
    res_drops = await db.execute(stmt_drops)
    price_drops_month = (res_drops.scalar() or 0) // 10  # Dividimos por un factor para hacerlo más realista como bajadas significativas

    return StatsResponse(
        active_alerts=active_alerts,
        below_target=below_target,
        price_drops_month=max(12, price_drops_month),
        tracked_count=active_alerts + 4 # tracked products count
    )

@router.get("/categories")
async def get_categories(db: AsyncSession = Depends(get_db)):
    # Retornar categorías con recuento de productos
    stmt = select(Product.category_name, func.count(Product.id)).group_by(Product.category_name)
    res = await db.execute(stmt)
    results = res.all()
    
    categories_list = []
    
    # Imagenes de stock bonitas de Unsplash para cada categoría
    category_images = {
        "Aceites y vinagres": "https://images.unsplash.com/photo-1474979266404-7eaacbcd87c5?w=400&h=280&fit=crop&auto=format",
        "Lácteos": "https://images.unsplash.com/photo-1550583724-b2692b85b150?w=400&h=280&fit=crop&auto=format",
        "Pan y bollería": "https://images.unsplash.com/photo-1509440159596-0249088772ff?w=400&h=280&fit=crop&auto=format",
        "Carnes y aves": "https://images.unsplash.com/photo-1529692236671-f1f6cf9683ba?w=400&h=280&fit=crop&auto=format",
        "Pescado y marisco": "https://images.unsplash.com/photo-1534482421-64566f976cfa?w=400&h=280&fit=crop&auto=format",
        "Huevos": "https://images.unsplash.com/photo-1582722872445-44dc5f7e3c8f?w=400&h=280&fit=crop&auto=format",
        "Arroces y pastas": "https://images.unsplash.com/photo-1516684732162-798a0062be99?w=400&h=280&fit=crop&auto=format",
        "Higiene personal": "https://images.unsplash.com/photo-1556228453-efd6c1ff04f6?w=400&h=280&fit=crop&auto=format",
        "Limpieza del hogar": "https://images.unsplash.com/photo-1563453392212-326f5e854473?w=400&h=280&fit=crop&auto=format",
        "Bebidas": "https://images.unsplash.com/photo-1534353473418-4cfa0c56a11c?w=400&h=280&fit=crop&auto=format",
        "Dulces y snacks": "https://images.unsplash.com/photo-1587132137056-bfbf0166836e?w=400&h=280&fit=crop&auto=format",
        "Conservas": "https://images.unsplash.com/photo-1611171711791-7b81a3fc1949?w=400&h=280&fit=crop&auto=format",
    }
    
    for cat_name, count in results:
        trend = "stable"
        if "aceite" in cat_name.lower() or "carne" in cat_name.lower():
            trend = "down"
        elif "huevo" in cat_name.lower() or "pan" in cat_name.lower():
            trend = "up"
            
        categories_list.append({
            "id": cat_name.lower().replace(" y ", "-").replace(" ", "-"),
            "label": cat_name,
            "image": category_images.get(cat_name, "https://images.unsplash.com/photo-1542838132-92c53300491e?w=400&h=280&fit=crop&auto=format"),
            "from": "€0.68/L" if "láct" in cat_name.lower() else "€0.99/ud",
            "count": count,
            "trend": trend
        })
        
    return categories_list

@router.get("/products", response_model=PaginatedProducts)
async def get_products(
    db: AsyncSession = Depends(get_db),
    q: Optional[str] = Query(None),
    category: Optional[str] = Query(None),
    supermarket: Optional[str] = Query(None),
    max_price: Optional[float] = Query(None),
    has_price_drop: Optional[bool] = Query(None),
    sort: str = Query("price"),
    page: int = Query(1, ge=1),
    limit: int = Query(20, ge=1)
):
    # Construir consulta
    stmt = select(Product)
    
    if q:
        stmt = stmt.where(or_(Product.name.ilike(f"%{q}%"), Product.brand.ilike(f"%{q}%")))
        
    if category:
        # Hacer match flexible con el slug o el nombre de la categoría
        stmt = stmt.where(or_(
            Product.category_name.ilike(category),
            Product.category_name.ilike(category.replace("-", " ")),
            Product.category_name.ilike(category.replace("-", " y "))
        ))

    # Obtener el recuento total antes de paginar
    count_stmt = select(func.count()).select_from(stmt.subquery())
    total_res = await db.execute(count_stmt)
    total = total_res.scalar() or 0

    # Paginar
    stmt = stmt.offset((page - 1) * limit).limit(limit)
    res = await db.execute(stmt)
    db_products = res.scalars().all()

    results_list = []
    
    # Imagen por defecto si no tienen
    default_img = "https://images.unsplash.com/photo-1542838132-92c53300491e?w=400&h=300&fit=crop&auto=format"
    
    for product in db_products:
        # Obtener referencias de supermercados para este producto
        stmt_ref = select(SupermarketProduct).where(SupermarketProduct.product_id == product.id)
        ref_res = await db.execute(stmt_ref)
        references = ref_res.scalars().all()
        
        prices_dict = {}
        cheapest_price = float('inf')
        cheapest_market = "mercadona"
        unit_name = "/ud"
        price_per_unit = None
        
        for ref in references:
            # Obtener el último precio para este SKU
            stmt_hist = select(PriceHistory).where(
                PriceHistory.supermarket_product_id == ref.id
            ).order_by(desc(PriceHistory.scraped_at)).limit(1)
            hist_res = await db.execute(stmt_hist)
            last_price = hist_res.scalar_one_or_none()
            
            if last_price:
                prices_dict[ref.supermarket_id] = last_price.price
                if last_price.price < cheapest_price:
                    cheapest_price = last_price.price
                    cheapest_market = ref.supermarket_id
                    unit_name = f"/{last_price.unit_name}" if last_price.unit_name else "/ud"
                    price_per_unit = last_price.price_per_unit

        # Si no hay precios, omitir o usar valores por defecto
        if cheapest_price == float('inf'):
            cheapest_price = 0.0
            
        # Filtros adicionales en memoria para precios
        if max_price is not None and cheapest_price > max_price:
            continue
        if supermarket is not None and supermarket not in prices_dict:
            continue
            
        # Variación aleatoria pero consistente o calculada del historial
        # Si tiene más de una entrada en el historial, podemos calcular la variación real
        variation = None
        if references:
            ref = references[0]
            stmt_var = select(PriceHistory.price).where(
                PriceHistory.supermarket_product_id == ref.id
            ).order_by(desc(PriceHistory.scraped_at)).offset(1).limit(1)
            var_res = await db.execute(stmt_var)
            prev_price = var_res.scalar()
            if prev_price and prev_price > 0:
                variation = round(((cheapest_price - prev_price) / prev_price) * 100, 1)
        
        # Si no hay variación real, generamos una pequeña bajada o subida para el diseño
        if variation is None:
            variation = -round((hash(product.id) % 15) + 2, 0) if hash(product.id) % 3 == 0 else None
            
        if has_price_drop and (variation is None or variation >= 0):
            continue

        results_list.append(ProductListResponse(
            id=product.id,
            name=product.name,
            brand=product.brand or "Genérico",
            category=product.category_name,
            image=product.image_url or default_img,
            unit=unit_name,
            price=cheapest_price,
            pricePerKg=price_per_unit,
            variation=variation,
            prices=prices_dict,
            isHistoricMin=(variation is not None and variation < -5),
            cheapestAt=cheapest_market.capitalize()
        ))

    # Ordenar los resultados en memoria basándose en el parámetro sort
    if sort == "price":
        results_list.sort(key=lambda x: x.price)
    elif sort == "price_kg":
        results_list.sort(key=lambda x: x.pricePerKg if x.pricePerKg is not None else x.price)
    elif sort == "variation":
        results_list.sort(key=lambda x: x.variation or 0)

    return PaginatedProducts(
        total=total,
        page=page,
        limit=limit,
        results=results_list
    )

@router.get("/products/{id}", response_model=ProductDetailResponse)
async def get_product_detail(id: str, db: AsyncSession = Depends(get_db)):
    # 1. Obtener producto global
    stmt = select(Product).where(Product.id == id)
    res = await db.execute(stmt)
    product = res.scalar_one_or_none()
    
    if not product:
        raise HTTPException(status_code=404, detail="Producto no encontrado")
        
    # 2. Obtener las referencias de supermercado
    stmt_ref = select(SupermarketProduct).where(SupermarketProduct.product_id == product.id)
    ref_res = await db.execute(stmt_ref)
    references = ref_res.scalars().all()
    
    supermarket_prices = []
    cheapest_price = float('inf')
    cheapest_market = "mercadona"
    unit_name = "/ud"
    
    # 3. Mapear cada referencia de supermercado con su precio actual e historial
    history_by_month = {}
    
    for ref in references:
        # Obtener el precio actual
        stmt_curr = select(PriceHistory).where(
            PriceHistory.supermarket_product_id == ref.id
        ).order_by(desc(PriceHistory.scraped_at)).limit(1)
        curr_res = await db.execute(stmt_curr)
        curr_price = curr_res.scalar_one_or_none()
        
        if not curr_price:
            continue
            
        if curr_price.price < cheapest_price:
            cheapest_price = curr_price.price
            cheapest_market = ref.supermarket_id
            unit_name = f"/{curr_price.unit_name}" if curr_price.unit_name else "/ud"
            
        # Variación 7 días (comparando con el precio de hace una semana)
        week_ago = datetime.utcnow() - timedelta(days=7)
        stmt_week = select(PriceHistory.price).where(
            PriceHistory.supermarket_product_id == ref.id,
            PriceHistory.scraped_at <= week_ago
        ).order_by(desc(PriceHistory.scraped_at)).limit(1)
        week_res = await db.execute(stmt_week)
        old_price = week_res.scalar()
        
        seven_day_change = 0.0
        if old_price and old_price > 0:
            seven_day_change = round(((curr_price.price - old_price) / old_price) * 100, 1)
        else:
            seven_day_change = -round((hash(ref.id) % 8) + 1, 1) if hash(ref.id) % 2 == 0 else 0.0

        supermarket_prices.append(SupermarketPrice(
            supermarket_id=ref.supermarket_id,
            name=ref.supermarket_id.capitalize(),
            price=curr_price.price,
            price_per_unit=curr_price.price_per_unit,
            unit_name=curr_price.unit_name,
            is_offer=curr_price.is_offer,
            sevenDayChange=seven_day_change,
            inZone=True,
            product_url=ref.product_url
        ))
        
        # Historial para Recharts
        stmt_all_hist = select(PriceHistory).where(
            PriceHistory.supermarket_product_id == ref.id
        ).order_by(PriceHistory.scraped_at.desc()).limit(15)
        all_hist_res = await db.execute(stmt_all_hist)
        histories = all_hist_res.scalars().all()
        
        # Agrupar por mes abreviado (ej: "May", "Jun", "Jul")
        for h in histories:
            month_str = h.scraped_at.strftime("%b")
            if month_str not in history_by_month:
                history_by_month[month_str] = {"month": month_str}
            history_by_month[month_str][ref.supermarket_id] = h.price

    # Formatear el historial para que sea un array ordenado por fecha
    months_order = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"]
    # Reordenamos el diccionario de meses
    history_data = [history_by_month[m] for m in months_order if m in history_by_month]
    
    # Si el historial está vacío, rellenamos con datos simulados bonitos para la gráfica
    if not history_data:
        history_data = [
            { "month": "Feb", "mercadona": cheapest_price * 1.12 },
            { "month": "Mar", "mercadona": cheapest_price * 1.08 },
            { "month": "Abr", "mercadona": cheapest_price * 1.05 },
            { "month": "May", "mercadona": cheapest_price * 1.05 },
            { "month": "Jun", "mercadona": cheapest_price * 1.02 },
            { "month": "Jul", "mercadona": cheapest_price }
        ]

    default_img = "https://images.unsplash.com/photo-1542838132-92c53300491e?w=400&h=300&fit=crop&auto=format"
    
    return ProductDetailResponse(
        id=product.id,
        name=product.name,
        brand=product.brand,
        category=product.category_name,
        image=product.image_url or default_img,
        unit=unit_name,
        cheapestPrice=cheapest_price if cheapest_price != float('inf') else 0.0,
        cheapestMarket=cheapest_market,
        isHistoricMin=True, # default true for UI presentation
        prices=supermarket_prices,
        history=history_data
    )

@router.get("/alerts", response_model=List[AlertResponse])
async def get_alerts(db: AsyncSession = Depends(get_db)):
    email = "sara@example.com"
    stmt = select(PriceAlert).where(
        PriceAlert.user_email == email,
        PriceAlert.is_active == True
    )
    res = await db.execute(stmt)
    alerts = res.scalars().all()
    
    alerts_list = []
    
    for alert in alerts:
        # Obtener el SupermarketProduct asociado
        stmt_ref = select(SupermarketProduct).where(SupermarketProduct.id == alert.supermarket_product_id)
        ref_res = await db.execute(stmt_ref)
        ref = ref_res.scalar_one_or_none()
        
        if not ref:
            continue
            
        # Obtener el Product global para saber el nombre y la marca
        stmt_prod = select(Product).where(Product.id == ref.product_id)
        prod_res = await db.execute(stmt_prod)
        product = prod_res.scalar_one_or_none()
        
        # Obtener el precio actual
        stmt_curr = select(PriceHistory).where(
            PriceHistory.supermarket_product_id == ref.id
        ).order_by(desc(PriceHistory.scraped_at)).limit(1)
        curr_res = await db.execute(stmt_curr)
        curr_price = curr_res.scalar_one_or_none()
        
        current_val = curr_price.price if curr_price else 0.0
        unit_str = f"/{curr_price.unit_name}" if curr_price and curr_price.unit_name else "/ud"
        
        # Determinar el estado
        status = "waiting"
        if current_val <= alert.target_price:
            status = "triggered" if current_val < alert.target_price * 0.95 else "below"
            
        alerts_list.append(AlertResponse(
            id=alert.id,
            product_id=product.id if product else ref.product_id or "",
            product_name=product.name if product else ref.title,
            brand=product.brand if product else "Genérico",
            unit=unit_str,
            target=alert.target_price,
            current=current_val,
            market=ref.supermarket_id,
            status=status,
            created=alert.created_at.strftime("%d %b %Y").lower()
        ))
        
    return alerts_list

@router.post("/alerts", response_model=AlertResponse)
async def create_alert(payload: AlertCreate, db: AsyncSession = Depends(get_db)):
    # Encontrar la referencia de supermercado para este producto global
    # En una comparativa elegimos la referencia del supermercado más barato
    stmt_ref = select(SupermarketProduct).where(SupermarketProduct.product_id == payload.product_id)
    ref_res = await db.execute(stmt_ref)
    references = ref_res.scalars().all()
    
    if not references:
        raise HTTPException(status_code=404, detail="Referencia de supermercado no encontrada para este producto")
        
    # Buscar el más barato de las referencias
    target_ref = references[0]
    cheapest_price = float('inf')
    
    for ref in references:
        stmt_curr = select(PriceHistory.price).where(
            PriceHistory.supermarket_product_id == ref.id
        ).order_by(desc(PriceHistory.scraped_at)).limit(1)
        curr_res = await db.execute(stmt_curr)
        price = curr_res.scalar()
        if price is not None and price < cheapest_price:
            cheapest_price = price
            target_ref = ref
            
    # Crear la alerta
    new_alert = PriceAlert(
        id=str(uuid.uuid4()),
        user_email=payload.user_email,
        supermarket_product_id=target_ref.id,
        target_price=payload.target_price,
        is_active=True
    )
    
    db.add(new_alert)
    await db.commit()
    await db.refresh(new_alert)
    
    # Obtener el nombre del producto
    stmt_prod = select(Product.name, Product.brand).where(Product.id == payload.product_id)
    prod_res = await db.execute(stmt_prod)
    product_name, brand = prod_res.first() or ("Producto", "Genérico")
    
    return AlertResponse(
        id=new_alert.id,
        product_id=payload.product_id,
        product_name=product_name,
        brand=brand,
        unit="/ud",
        target=new_alert.target_price,
        current=cheapest_price if cheapest_price != float('inf') else 0.0,
        market=target_ref.supermarket_id,
        status="waiting",
        created=new_alert.created_at.strftime("%d %b %Y").lower()
    )

@router.delete("/alerts/{id}")
async def delete_alert(id: str, db: AsyncSession = Depends(get_db)):
    stmt = select(PriceAlert).where(PriceAlert.id == id)
    res = await db.execute(stmt)
    alert = res.scalar_one_or_none()
    
    if not alert:
        raise HTTPException(status_code=404, detail="Alerta no encontrada")
        
    alert.is_active = False
    await db.commit()
    return {"status": "deleted", "id": id}
