"""Seed sample products for Newme Caps."""
import uuid
from datetime import datetime, timezone


def _v(color, silueta, img, hover, stock=25):
    return {
        "id": str(uuid.uuid4()),
        "color": color,
        "tipo_silueta": silueta,
        "imagen_url": img,
        "imagen_url_hover": hover,
        "sku": f"NMC-{silueta[:3].upper()}-{color[:3].upper()}-{uuid.uuid4().hex[:4].upper()}",
        "stock": stock,
    }


SAMPLE_PRODUCTS = [
    {
        "nombre": "OBSIDIAN TRUCKER",
        "descripcion": "Trucker oversize en obsidiana negra con detalle bordado en hilo neón. Edición limitada del drop 'Midnight Hype'.",
        "slug": "obsidian-trucker",
        "precio_base_mxn": 899.0,
        "precio_base_usd": 49.0,
        "is_best_seller": True,
        "variantes": [
            _v("Negro", "Trucker", "https://static.prod-images.emergentagent.com/jobs/a6520e78-1ebe-461d-9c39-c46b041cc8df/images/c7b29d2b3a0f6654375ead71c7358d79394115d8bb4d6bb8f95c2ea74d37241c.png", "https://images.pexels.com/photos/36048309/pexels-photo-36048309.jpeg"),
            _v("Verde Neón", "Trucker", "https://images.pexels.com/photos/36048309/pexels-photo-36048309.jpeg", "https://static.prod-images.emergentagent.com/jobs/a6520e78-1ebe-461d-9c39-c46b041cc8df/images/c7b29d2b3a0f6654375ead71c7358d79394115d8bb4d6bb8f95c2ea74d37241c.png"),
        ],
    },
    {
        "nombre": "NEON SNAPBACK",
        "descripcion": "Snapback de silueta clásica con bordado retro reflectante. Hecha para destacar en la calle.",
        "slug": "neon-snapback",
        "precio_base_mxn": 749.0,
        "precio_base_usd": 39.0,
        "is_best_seller": True,
        "variantes": [
            _v("Negro", "Snapback", "https://images.pexels.com/photos/18097719/pexels-photo-18097719.jpeg", "https://images.unsplash.com/photo-1777447458522-79367cd8e5d3"),
            _v("Blanco", "Snapback", "https://images.unsplash.com/photo-1777447458522-79367cd8e5d3", "https://images.pexels.com/photos/18097719/pexels-photo-18097719.jpeg"),
        ],
    },
    {
        "nombre": "STEALTH DAD HAT",
        "descripcion": "Dad Hat de bajo perfil en algodón premium lavado. Tipografía minimalista, vibras maximalistas.",
        "slug": "stealth-dad-hat",
        "precio_base_mxn": 649.0,
        "precio_base_usd": 34.0,
        "is_best_seller": True,
        "variantes": [
            _v("Negro", "Dad Hat", "https://images.unsplash.com/photo-1569008535617-1f4e5e683f20", "https://static.prod-images.emergentagent.com/jobs/a6520e78-1ebe-461d-9c39-c46b041cc8df/images/a39b6f3b64fd95e7d01bc80c9bd2e10b1d6e97a9e3b8ccec3a579fe8328d84fc.png"),
            _v("Gris", "Dad Hat", "https://static.prod-images.emergentagent.com/jobs/a6520e78-1ebe-461d-9c39-c46b041cc8df/images/a39b6f3b64fd95e7d01bc80c9bd2e10b1d6e97a9e3b8ccec3a579fe8328d84fc.png", "https://images.unsplash.com/photo-1569008535617-1f4e5e683f20"),
        ],
    },
    {
        "nombre": "VOID TRUCKER",
        "descripcion": "Trucker estructurada con malla técnica trasera. Diseñada para el calor del verano en CDMX y LA.",
        "slug": "void-trucker",
        "precio_base_mxn": 799.0,
        "precio_base_usd": 42.0,
        "is_best_seller": False,
        "variantes": [
            _v("Negro", "Trucker", "https://images.pexels.com/photos/36048309/pexels-photo-36048309.jpeg", "https://images.pexels.com/photos/18097719/pexels-photo-18097719.jpeg"),
        ],
    },
    {
        "nombre": "HYPE SNAPBACK PRO",
        "descripcion": "Snapback premium con cierre metálico personalizado. Bordado 3D, vibe limited drop.",
        "slug": "hype-snapback-pro",
        "precio_base_mxn": 1099.0,
        "precio_base_usd": 59.0,
        "is_best_seller": False,
        "variantes": [
            _v("Blanco", "Snapback", "https://images.unsplash.com/photo-1777447458522-79367cd8e5d3", "https://images.pexels.com/photos/18097719/pexels-photo-18097719.jpeg"),
            _v("Verde Neón", "Snapback", "https://images.pexels.com/photos/18097719/pexels-photo-18097719.jpeg", "https://images.unsplash.com/photo-1777447458522-79367cd8e5d3"),
        ],
    },
    {
        "nombre": "CULTO DAD HAT",
        "descripcion": "Dad Hat con logo bordado minimal. La favorita de los OG. Algodón orgánico.",
        "slug": "culto-dad-hat",
        "precio_base_mxn": 599.0,
        "precio_base_usd": 32.0,
        "is_best_seller": False,
        "variantes": [
            _v("Negro", "Dad Hat", "https://images.unsplash.com/photo-1569008535617-1f4e5e683f20", "https://static.prod-images.emergentagent.com/jobs/a6520e78-1ebe-461d-9c39-c46b041cc8df/images/a39b6f3b64fd95e7d01bc80c9bd2e10b1d6e97a9e3b8ccec3a579fe8328d84fc.png"),
        ],
    },
]


async def seed_data(db):
    for p in SAMPLE_PRODUCTS:
        doc = {
            "id": str(uuid.uuid4()),
            **p,
            "fecha_creacion": datetime.now(timezone.utc).isoformat(),
        }
        await db.products.insert_one(doc)
