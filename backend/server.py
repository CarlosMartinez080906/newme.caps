"""
Newme Caps - Backend API
FastAPI + MongoDB + JWT Auth
Mocked: Mercado Pago, International shipping (Envia.com), Admin notifications
"""
from fastapi import FastAPI, APIRouter, HTTPException, Depends, status
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from dotenv import load_dotenv
from starlette.middleware.cors import CORSMiddleware
from motor.motor_asyncio import AsyncIOMotorClient
import os
import logging
import uuid
import random
import string
import bcrypt
import jwt
from pathlib import Path
from pydantic import BaseModel, Field, EmailStr
from typing import List, Optional, Literal
from datetime import datetime, timezone, timedelta

ROOT_DIR = Path(__file__).parent
load_dotenv(ROOT_DIR / '.env')

from services.notifications import send_admin_email, send_admin_whatsapp, build_order_email_html, build_order_whatsapp_msg
from services import shipping as shipping_svc
from services import payments as payments_svc

MONGO_URL = os.environ['MONGO_URL']
DB_NAME = os.environ['DB_NAME']
JWT_SECRET = os.environ['JWT_SECRET']
ADMIN_EMAIL = os.environ['ADMIN_EMAIL']
USD_TO_MXN = float(os.environ.get('USD_TO_MXN_RATE', '17.5'))

client = AsyncIOMotorClient(MONGO_URL)
db = client[DB_NAME]

app = FastAPI(title="Newme Caps API")
api_router = APIRouter(prefix="/api")
security = HTTPBearer(auto_error=False)

logging.basicConfig(level=logging.INFO, format='%(asctime)s - %(name)s - %(levelname)s - %(message)s')
logger = logging.getLogger("newmecaps")


# ============ MODELS ============
class UserRegister(BaseModel):
    email: EmailStr
    password: str
    name: str

class UserLogin(BaseModel):
    email: EmailStr
    password: str

class SocialLogin(BaseModel):
    email: EmailStr
    name: str
    provider: Literal['google', 'apple', 'facebook']

class Variante(BaseModel):
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    color: str
    tipo_silueta: Literal['Trucker', 'Snapback', 'Dad Hat']
    imagen_url: str
    imagen_url_hover: Optional[str] = None
    sku: str
    stock: int = 0

class Producto(BaseModel):
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    nombre: str
    descripcion: str
    precio_base_mxn: float
    precio_base_usd: float
    slug: str
    is_best_seller: bool = False
    variantes: List[Variante] = []
    fecha_creacion: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

class ProductoCreate(BaseModel):
    nombre: str
    descripcion: str
    precio_base_mxn: float
    precio_base_usd: float
    slug: str
    is_best_seller: bool = False
    variantes: List[Variante] = []

class ProductoUpdate(BaseModel):
    nombre: Optional[str] = None
    descripcion: Optional[str] = None
    precio_base_mxn: Optional[float] = None
    precio_base_usd: Optional[float] = None
    is_best_seller: Optional[bool] = None
    variantes: Optional[List[Variante]] = None

class DetalleOrdenItem(BaseModel):
    variante_id: str
    producto_id: str
    nombre: str
    sku: str
    color: str
    tipo_silueta: str
    imagen_url: str
    cantidad: int
    precio_unitario: float

class CheckoutRequest(BaseModel):
    nombre_cliente: str
    correo: EmailStr
    telefono: str
    direccion: str
    pais: Literal['Mexico', 'USA']
    codigo_postal: str
    moneda: Literal['MXN', 'USD']
    items: List[DetalleOrdenItem]

class ShippingQuoteRequest(BaseModel):
    pais: Literal['Mexico', 'USA']
    codigo_postal: str
    moneda: Literal['MXN', 'USD']
    subtotal: float

class Orden(BaseModel):
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    reference_number: str
    nombre_cliente: str
    correo: str
    telefono: str
    direccion: str
    pais: str
    codigo_postal: str
    moneda: str
    subtotal: float
    costo_envio: float
    total: float
    estado_pago: str = 'pendiente'
    id_transaccion_pasarela: Optional[str] = None
    tracking_number: Optional[str] = None
    url_guia_envio: Optional[str] = None
    paqueteria: Optional[str] = None
    tipo_logistica: Optional[str] = None
    items: List[DetalleOrdenItem] = []
    estado_envio: str = 'Preparando'
    fecha_orden: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))


# ============ AUTH HELPERS ============
def hash_password(password: str) -> str:
    return bcrypt.hashpw(password.encode(), bcrypt.gensalt()).decode()

def verify_password(password: str, hashed: str) -> bool:
    return bcrypt.checkpw(password.encode(), hashed.encode())

def create_jwt(payload: dict) -> str:
    data = payload.copy()
    data['exp'] = datetime.now(timezone.utc) + timedelta(days=7)
    return jwt.encode(data, JWT_SECRET, algorithm='HS256')

def decode_jwt(token: str) -> dict:
    return jwt.decode(token, JWT_SECRET, algorithms=['HS256'])

async def get_current_user(creds: Optional[HTTPAuthorizationCredentials] = Depends(security)):
    if not creds:
        raise HTTPException(status_code=401, detail="Token requerido")
    try:
        payload = decode_jwt(creds.credentials)
        return payload
    except Exception:
        raise HTTPException(status_code=401, detail="Token inválido o expirado")

async def get_admin_user(user: dict = Depends(get_current_user)):
    if not user.get('is_admin') or user.get('email') != ADMIN_EMAIL:
        raise HTTPException(status_code=403, detail="Acceso solo para administrador")
    return user


# ============ ROUTES: ROOT ============
@api_router.get("/")
async def root():
    return {"message": "Newme Caps API", "version": "1.0"}


# ============ ROUTES: AUTH ============
@api_router.post("/auth/register")
async def register(data: UserRegister):
    existing = await db.users.find_one({"email": data.email})
    if existing:
        raise HTTPException(status_code=400, detail="El correo ya está registrado")
    user_doc = {
        "id": str(uuid.uuid4()),
        "email": data.email,
        "name": data.name,
        "password_hash": hash_password(data.password),
        "is_admin": data.email == ADMIN_EMAIL,
        "provider": "email",
        "created_at": datetime.now(timezone.utc).isoformat(),
    }
    await db.users.insert_one(user_doc)
    token = create_jwt({"sub": user_doc["id"], "email": user_doc["email"], "is_admin": user_doc["is_admin"], "name": user_doc["name"]})
    return {"token": token, "user": {"id": user_doc["id"], "email": user_doc["email"], "name": user_doc["name"], "is_admin": user_doc["is_admin"]}}

@api_router.post("/auth/login")
async def login(data: UserLogin):
    user = await db.users.find_one({"email": data.email})
    if not user or not verify_password(data.password, user["password_hash"]):
        raise HTTPException(status_code=401, detail="Credenciales inválidas")
    is_admin = user["email"] == ADMIN_EMAIL
    token = create_jwt({"sub": user["id"], "email": user["email"], "is_admin": is_admin, "name": user["name"]})
    return {"token": token, "user": {"id": user["id"], "email": user["email"], "name": user["name"], "is_admin": is_admin}}

@api_router.post("/auth/social")
async def social_login(data: SocialLogin):
    """MOCKED: Social login simulado. En producción se valida el token con Supabase OAuth/Google/Apple/Facebook."""
    user = await db.users.find_one({"email": data.email})
    if not user:
        user_doc = {
            "id": str(uuid.uuid4()),
            "email": data.email,
            "name": data.name,
            "password_hash": "",
            "is_admin": data.email == ADMIN_EMAIL,
            "provider": data.provider,
            "created_at": datetime.now(timezone.utc).isoformat(),
        }
        await db.users.insert_one(user_doc)
        user = user_doc
    is_admin = user["email"] == ADMIN_EMAIL
    token = create_jwt({"sub": user["id"], "email": user["email"], "is_admin": is_admin, "name": user["name"]})
    return {"token": token, "user": {"id": user["id"], "email": user["email"], "name": user["name"], "is_admin": is_admin}}

@api_router.get("/auth/me")
async def me(user: dict = Depends(get_current_user)):
    return {"id": user["sub"], "email": user["email"], "name": user.get("name"), "is_admin": user.get("is_admin", False)}


# ============ ROUTES: PRODUCTS ============
@api_router.get("/products")
async def list_products(
    silueta: Optional[str] = None,
    color: Optional[str] = None,
    search: Optional[str] = None,
    best_seller: Optional[bool] = None,
):
    query = {}
    if best_seller is not None:
        query["is_best_seller"] = best_seller
    if search:
        query["$or"] = [
            {"nombre": {"$regex": search, "$options": "i"}},
            {"descripcion": {"$regex": search, "$options": "i"}},
        ]
    products = await db.products.find(query, {"_id": 0}).to_list(200)
    # Filter variants by silueta/color
    if silueta or color:
        filtered = []
        for p in products:
            matches = False
            for v in p.get("variantes", []):
                if silueta and v.get("tipo_silueta") != silueta:
                    continue
                if color and v.get("color", "").lower() != color.lower():
                    continue
                matches = True
                break
            if matches:
                filtered.append(p)
        products = filtered
    return products

@api_router.get("/products/{slug}")
async def get_product(slug: str):
    p = await db.products.find_one({"slug": slug}, {"_id": 0})
    if not p:
        raise HTTPException(status_code=404, detail="Producto no encontrado")
    return p

@api_router.post("/admin/products")
async def create_product(data: ProductoCreate, admin: dict = Depends(get_admin_user)):
    existing = await db.products.find_one({"slug": data.slug})
    if existing:
        raise HTTPException(status_code=400, detail="Slug ya existe")
    prod = Producto(**data.dict())
    doc = prod.dict()
    doc["fecha_creacion"] = doc["fecha_creacion"].isoformat()
    await db.products.insert_one(doc)
    doc.pop("_id", None)
    return doc

@api_router.put("/admin/products/{product_id}")
async def update_product(product_id: str, data: ProductoUpdate, admin: dict = Depends(get_admin_user)):
    updates = {k: v for k, v in data.dict().items() if v is not None}
    if not updates:
        raise HTTPException(status_code=400, detail="Sin cambios")
    if "variantes" in updates:
        updates["variantes"] = [v if isinstance(v, dict) else v.dict() for v in updates["variantes"]]
    res = await db.products.update_one({"id": product_id}, {"$set": updates})
    if res.matched_count == 0:
        raise HTTPException(status_code=404, detail="Producto no encontrado")
    p = await db.products.find_one({"id": product_id}, {"_id": 0})
    return p

@api_router.delete("/admin/products/{product_id}")
async def delete_product(product_id: str, admin: dict = Depends(get_admin_user)):
    res = await db.products.delete_one({"id": product_id})
    if res.deleted_count == 0:
        raise HTTPException(status_code=404, detail="Producto no encontrado")
    return {"ok": True}


# ============ ROUTES: SHIPPING (MOCKED) ============
@api_router.post("/shipping/quote")
async def shipping_quote(data: ShippingQuoteRequest):
    """Cotización de envío.
    - Mexico: MOCKED Mercado Envíos (constante)
    - USA: Skydropx real si SKYDROPX_API_KEY está configurada; sino, MOCK DHL/FedEx/UPS.
    """
    return await shipping_svc.quote(
        pais=data.pais, moneda=data.moneda,
        codigo_postal=data.codigo_postal, subtotal=data.subtotal,
    )


# ============ ROUTES: CHECKOUT ============
def gen_reference():
    return "NMC-" + "".join(random.choices(string.ascii_uppercase + string.digits, k=8))

def gen_tracking_number(tipo_logistica: str):
    if tipo_logistica == 'mercado_envios':
        return "ME" + "".join(random.choices(string.digits, k=10))
    prefixes = {'DHL': 'DHL', 'FedEx': 'FX', 'UPS': '1Z'}
    return random.choice(list(prefixes.values())) + "".join(random.choices(string.digits, k=12))


@api_router.post("/checkout")
async def checkout(data: CheckoutRequest):
    """MOCKED Mercado Pago: en producción se usa SDK Mercado Pago para crear preference.
    Valida stock, calcula envío, crea orden 'pendiente' y devuelve init_point simulado.
    """
    # Validate products & stock
    subtotal = 0.0
    for item in data.items:
        prod = await db.products.find_one({"id": item.producto_id}, {"_id": 0})
        if not prod:
            raise HTTPException(status_code=400, detail=f"Producto no encontrado: {item.nombre}")
        variante = next((v for v in prod.get("variantes", []) if v["id"] == item.variante_id), None)
        if not variante:
            raise HTTPException(status_code=400, detail=f"Variante no encontrada: {item.sku}")
        if variante["stock"] < item.cantidad:
            raise HTTPException(status_code=400, detail=f"Stock insuficiente para {item.nombre} - {item.color}")
        # Validate price matches
        expected = prod["precio_base_mxn"] if data.moneda == 'MXN' else prod["precio_base_usd"]
        if abs(item.precio_unitario - expected) > 0.01:
            raise HTTPException(status_code=400, detail=f"Precio inválido para {item.nombre}")
        subtotal += item.precio_unitario * item.cantidad

    # Get shipping quote
    quote = await shipping_quote(ShippingQuoteRequest(
        pais=data.pais, codigo_postal=data.codigo_postal, moneda=data.moneda, subtotal=subtotal
    ))

    total = subtotal + quote["costo_envio"]
    reference = gen_reference()
    tracking_num = gen_tracking_number(quote["tipo_logistica"])

    orden_doc = {
        "id": str(uuid.uuid4()),
        "reference_number": reference,
        "nombre_cliente": data.nombre_cliente,
        "correo": data.correo,
        "telefono": data.telefono,
        "direccion": data.direccion,
        "pais": data.pais,
        "codigo_postal": data.codigo_postal,
        "moneda": data.moneda,
        "subtotal": round(subtotal, 2),
        "costo_envio": quote["costo_envio"],
        "total": round(total, 2),
        "estado_pago": "pendiente",
        "id_transaccion_pasarela": f"MP-MOCK-{uuid.uuid4().hex[:12].upper()}",
        "tracking_number": tracking_num,
        "url_guia_envio": f"https://mock.guia.newmecaps.com/{tracking_num}.pdf",
        "paqueteria": quote["paqueteria"],
        "tipo_logistica": quote["tipo_logistica"],
        "items": [item.dict() for item in data.items],
        "estado_envio": "Preparando",
        "fecha_orden": datetime.now(timezone.utc).isoformat(),
    }
    await db.orders.insert_one(orden_doc)

    # Create Mercado Pago Preference (real if MP_ACCESS_TOKEN set, MOCK otherwise)
    backend_base = os.environ.get("BACKEND_BASE_URL", "http://localhost:8001").rstrip("/")
    frontend_base = os.environ.get("FRONTEND_BASE_URL", "").rstrip("/")
    mp_result = await payments_svc.create_preference(orden_doc, backend_base, frontend_base)
    # Persist real preference id if available
    if mp_result.get("preference_id"):
        await db.orders.update_one(
            {"id": orden_doc["id"]},
            {"$set": {"id_transaccion_pasarela": mp_result["preference_id"]}},
        )

    return {
        "reference_number": reference,
        "init_point": mp_result["init_point"],
        "total": orden_doc["total"],
        "moneda": data.moneda,
        "costo_envio": quote["costo_envio"],
        "paqueteria": quote["paqueteria"],
        "eta_dias": quote["eta_dias"],
        "preference_id": mp_result.get("preference_id"),
        "mocked": mp_result.get("mocked", False),
    }


# ============ ROUTES: WEBHOOK MERCADO PAGO (MOCKED) ============
@api_router.post("/webhooks/pago")
async def webhook_pago(payload: dict):
    """MOCKED: Webhook Mercado Pago. En producción se valida HMAC y se consulta la API de MP.
    Aquí: si payload trae reference_number y status='approved', marca orden como pagada.
    """
    reference = payload.get("reference_number") or payload.get("external_reference")
    payment_status = payload.get("status", "approved")
    if not reference:
        raise HTTPException(status_code=400, detail="reference_number requerido")
    orden = await db.orders.find_one({"reference_number": reference})
    if not orden:
        raise HTTPException(status_code=404, detail="Orden no encontrada")
    if payment_status == "approved":
        await db.orders.update_one(
            {"reference_number": reference},
            {"$set": {"estado_pago": "pagado", "estado_envio": "Preparando"}},
        )
        # Decrement stock
        for item in orden.get("items", []):
            await db.products.update_one(
                {"id": item["producto_id"], "variantes.id": item["variante_id"]},
                {"$inc": {"variantes.$.stock": -item["cantidad"]}},
            )
        msg_short = f"Nueva venta de {orden['nombre_cliente']} ({orden['pais']}) por {orden['total']} {orden['moneda']}"
        logger.info(f"[NOTIFICATION] {msg_short}")
        await db.notifications.insert_one({
            "id": str(uuid.uuid4()),
            "reference_number": reference,
            "type": "new_order",
            "message": msg_short,
            "created_at": datetime.now(timezone.utc).isoformat(),
            "read": False,
        })
        # Fire admin notifications (real if keys set, mock log otherwise) — non-blocking
        try:
            email_res = await send_admin_email(
                subject=f"🟢 Nueva venta · {reference} · {orden['total']} {orden['moneda']}",
                html=build_order_email_html(orden),
            )
            wa_res = await send_admin_whatsapp(message=build_order_whatsapp_msg(orden))
            logger.info(f"[ADMIN NOTIFY] email={email_res.get('status')} whatsapp={wa_res.get('status')}")
        except Exception as e:
            logger.error(f"[ADMIN NOTIFY ERROR] {e}")
    return {"ok": True, "status": payment_status}


@api_router.post("/checkout/{reference}/simulate-payment")
async def simulate_payment(reference: str):
    """MOCKED: simula pago aprobado para demo (en prod lo dispara Mercado Pago)."""
    return await webhook_pago({"reference_number": reference, "status": "approved"})


# ============ ROUTES: TRACKING ============
@api_router.get("/rastreo/{reference}")
async def rastreo(reference: str, email: str):
    """Tracking público. Valida correo + reference.
    MOCKED: estado simulado basado en tiempo desde la orden.
    """
    orden = await db.orders.find_one({"reference_number": reference, "correo": email.lower()}, {"_id": 0})
    if not orden:
        # try case insensitive
        orden = await db.orders.find_one({"reference_number": reference}, {"_id": 0})
        if not orden or orden["correo"].lower() != email.lower():
            raise HTTPException(status_code=404, detail="No se encontró una orden con ese número y correo")

    # MOCKED real-time carrier status
    estados = ['Preparando', 'En camino', 'Listo para entrega', 'Entregado']
    if orden["estado_pago"] != "pagado":
        estado_actual = "Pago pendiente"
        index = -1
    else:
        try:
            fecha = datetime.fromisoformat(orden["fecha_orden"].replace("Z", "+00:00")) if isinstance(orden["fecha_orden"], str) else orden["fecha_orden"]
        except Exception:
            fecha = datetime.now(timezone.utc)
        horas_pasadas = (datetime.now(timezone.utc) - fecha).total_seconds() / 3600
        if orden["pais"] == "Mexico":
            if horas_pasadas < 6:
                index = 0
            elif horas_pasadas < 36:
                index = 1
            elif horas_pasadas < 72:
                index = 2
            else:
                index = 3
        else:
            if horas_pasadas < 12:
                index = 0
            elif horas_pasadas < 96:
                index = 1
            elif horas_pasadas < 168:
                index = 2
            else:
                index = 3
        estado_actual = estados[index]

    return {
        "reference_number": orden["reference_number"],
        "estado_pago": orden["estado_pago"],
        "estado_envio": estado_actual,
        "stepper_index": index,
        "stepper_total": len(estados),
        "stepper_labels": estados,
        "tracking_number": orden.get("tracking_number"),
        "paqueteria": orden.get("paqueteria"),
        "url_guia_envio": orden.get("url_guia_envio"),
        "pais": orden["pais"],
        "fecha_orden": orden["fecha_orden"],
        "total": orden["total"],
        "moneda": orden["moneda"],
        "items": orden.get("items", []),
    }


# ============ ROUTES: ADMIN ORDERS ============
@api_router.get("/admin/orders")
async def admin_orders(admin: dict = Depends(get_admin_user)):
    orders = await db.orders.find({}, {"_id": 0}).sort("fecha_orden", -1).to_list(500)
    return orders

@api_router.get("/admin/orders/{order_id}")
async def admin_order_detail(order_id: str, admin: dict = Depends(get_admin_user)):
    o = await db.orders.find_one({"id": order_id}, {"_id": 0})
    if not o:
        raise HTTPException(status_code=404, detail="Orden no encontrada")
    return o

@api_router.get("/admin/notifications")
async def admin_notifications(admin: dict = Depends(get_admin_user)):
    notifs = await db.notifications.find({}, {"_id": 0}).sort("created_at", -1).to_list(100)
    return notifs

@api_router.get("/admin/stats")
async def admin_stats(admin: dict = Depends(get_admin_user)):
    total_orders = await db.orders.count_documents({})
    paid_orders = await db.orders.count_documents({"estado_pago": "pagado"})
    mexico_orders = await db.orders.count_documents({"pais": "Mexico"})
    usa_orders = await db.orders.count_documents({"pais": "USA"})
    revenue_mxn_cursor = db.orders.aggregate([
        {"$match": {"estado_pago": "pagado", "moneda": "MXN"}},
        {"$group": {"_id": None, "total": {"$sum": "$total"}}}
    ])
    revenue_usd_cursor = db.orders.aggregate([
        {"$match": {"estado_pago": "pagado", "moneda": "USD"}},
        {"$group": {"_id": None, "total": {"$sum": "$total"}}}
    ])
    rev_mxn = await revenue_mxn_cursor.to_list(1)
    rev_usd = await revenue_usd_cursor.to_list(1)
    return {
        "total_orders": total_orders,
        "paid_orders": paid_orders,
        "mexico_orders": mexico_orders,
        "usa_orders": usa_orders,
        "revenue_mxn": rev_mxn[0]["total"] if rev_mxn else 0,
        "revenue_usd": rev_usd[0]["total"] if rev_usd else 0,
    }


# ============ Setup ============
app.include_router(api_router)
app.add_middleware(
    CORSMiddleware,
    allow_credentials=True,
    allow_origins=os.environ.get('CORS_ORIGINS', '*').split(','),
    allow_methods=["*"],
    allow_headers=["*"],
)

@app.on_event("startup")
async def on_startup():
    # Ensure indexes
    await db.products.create_index("slug", unique=True)
    await db.orders.create_index("reference_number", unique=True)
    await db.users.create_index("email", unique=True)
    # Seed if empty
    count = await db.products.count_documents({})
    if count == 0:
        from seed import seed_data
        await seed_data(db)
        logger.info("Seed data inserted")
    # Seed admin user if missing
    admin = await db.users.find_one({"email": ADMIN_EMAIL})
    if not admin:
        admin_doc = {
            "id": str(uuid.uuid4()),
            "email": ADMIN_EMAIL,
            "name": "Admin Newme",
            "password_hash": hash_password("admin123"),
            "is_admin": True,
            "provider": "email",
            "created_at": datetime.now(timezone.utc).isoformat(),
        }
        await db.users.insert_one(admin_doc)
        logger.info(f"Admin seeded: {ADMIN_EMAIL} / admin123")


@app.on_event("shutdown")
async def shutdown():
    client.close()
