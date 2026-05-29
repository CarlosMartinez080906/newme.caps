"""
Newme Caps Backend Tests
Covers: Auth, Products, Shipping, Checkout, Webhook, Tracking, Admin (orders/stats/notifications/products CRUD)
"""
import os
import uuid
import pytest
import requests

BASE_URL = os.environ.get("REACT_APP_BACKEND_URL", "https://urban-caps-app.preview.emergentagent.com").rstrip("/")
API = f"{BASE_URL}/api"

ADMIN_EMAIL = "admin@newmecaps.com"
ADMIN_PASS = "admin123"


# --------- Shared session + fixtures ---------
@pytest.fixture(scope="session")
def client():
    s = requests.Session()
    s.headers.update({"Content-Type": "application/json"})
    return s


@pytest.fixture(scope="session")
def admin_token(client):
    r = client.post(f"{API}/auth/login", json={"email": ADMIN_EMAIL, "password": ADMIN_PASS})
    assert r.status_code == 200, f"Admin login failed: {r.status_code} {r.text}"
    data = r.json()
    assert data["user"]["is_admin"] is True
    return data["token"]


@pytest.fixture(scope="session")
def regular_user(client):
    email = f"TEST_user_{uuid.uuid4().hex[:8]}@example.com"
    r = client.post(f"{API}/auth/register", json={"email": email, "password": "pass1234", "name": "Test User"})
    assert r.status_code == 200, r.text
    return {"email": email, "token": r.json()["token"], "user": r.json()["user"]}


@pytest.fixture(scope="session")
def seeded_product(client):
    r = client.get(f"{API}/products")
    assert r.status_code == 200
    products = r.json()
    assert len(products) > 0, "No seed products found"
    return products[0]


# --------- Root / Health ---------
def test_root(client):
    r = client.get(f"{API}/")
    assert r.status_code == 200
    assert "Newme Caps" in r.json().get("message", "")


# --------- Products ---------
class TestProducts:
    def test_list_products_seed_data(self, client):
        r = client.get(f"{API}/products")
        assert r.status_code == 200
        data = r.json()
        assert isinstance(data, list) and len(data) >= 6
        p = data[0]
        for k in ["id", "nombre", "slug", "precio_base_mxn", "precio_base_usd", "variantes"]:
            assert k in p, f"Missing key {k} in product"
        assert "_id" not in p

    def test_get_product_by_slug(self, client, seeded_product):
        slug = seeded_product["slug"]
        r = client.get(f"{API}/products/{slug}")
        assert r.status_code == 200
        assert r.json()["slug"] == slug

    def test_get_product_404(self, client):
        r = client.get(f"{API}/products/no-existe-xyz")
        assert r.status_code == 404

    def test_filter_best_seller(self, client):
        r = client.get(f"{API}/products", params={"best_seller": "true"})
        assert r.status_code == 200
        for p in r.json():
            assert p["is_best_seller"] is True

    def test_filter_silueta(self, client):
        r = client.get(f"{API}/products", params={"silueta": "Trucker"})
        assert r.status_code == 200
        data = r.json()
        for p in data:
            assert any(v["tipo_silueta"] == "Trucker" for v in p["variantes"])

    def test_filter_search(self, client):
        r = client.get(f"{API}/products", params={"search": "trucker"})
        assert r.status_code == 200
        assert len(r.json()) > 0

    def test_filter_color(self, client, seeded_product):
        color = seeded_product["variantes"][0]["color"]
        r = client.get(f"{API}/products", params={"color": color})
        assert r.status_code == 200
        assert len(r.json()) >= 1


# --------- Auth ---------
class TestAuth:
    def test_register_duplicate(self, client, regular_user):
        r = client.post(f"{API}/auth/register", json={
            "email": regular_user["email"], "password": "x", "name": "x"})
        assert r.status_code == 400

    def test_login_admin(self, client, admin_token):
        # admin_token fixture already validates login
        assert isinstance(admin_token, str) and len(admin_token) > 20

    def test_login_invalid(self, client):
        r = client.post(f"{API}/auth/login", json={"email": ADMIN_EMAIL, "password": "wrong"})
        assert r.status_code == 401

    def test_auth_me(self, client, regular_user):
        h = {"Authorization": f"Bearer {regular_user['token']}"}
        r = requests.get(f"{API}/auth/me", headers=h)
        assert r.status_code == 200
        body = r.json()
        assert body["email"] == regular_user["email"]
        assert body["is_admin"] is False

    def test_auth_me_no_token(self, client):
        r = requests.get(f"{API}/auth/me")
        assert r.status_code == 401

    def test_social_login_mocked(self, client):
        email = f"TEST_social_{uuid.uuid4().hex[:8]}@example.com"
        r = client.post(f"{API}/auth/social", json={"email": email, "name": "Soc User", "provider": "google"})
        assert r.status_code == 200
        assert r.json()["user"]["email"] == email
        # Second call: existing
        r2 = client.post(f"{API}/auth/social", json={"email": email, "name": "Soc User", "provider": "google"})
        assert r2.status_code == 200


# --------- Shipping ---------
class TestShipping:
    def test_quote_mexico_paid(self, client):
        r = client.post(f"{API}/shipping/quote", json={
            "pais": "Mexico", "codigo_postal": "11000", "moneda": "MXN", "subtotal": 500})
        assert r.status_code == 200
        d = r.json()
        assert d["tipo_logistica"] == "mercado_envios"
        assert d["paqueteria"] == "Mercado Envíos"
        assert d["costo_envio"] == 149.0

    def test_quote_mexico_free_over_threshold(self, client):
        r = client.post(f"{API}/shipping/quote", json={
            "pais": "Mexico", "codigo_postal": "11000", "moneda": "MXN", "subtotal": 1500})
        assert r.status_code == 200
        assert r.json()["costo_envio"] == 0.0

    def test_quote_usa_usd(self, client):
        r = client.post(f"{API}/shipping/quote", json={
            "pais": "USA", "codigo_postal": "10001", "moneda": "USD", "subtotal": 30})
        assert r.status_code == 200
        d = r.json()
        assert d["tipo_logistica"] == "internacional"
        assert d["paqueteria"] in ["DHL", "FedEx", "UPS"]
        assert d["costo_envio"] == 24.99


# --------- Checkout / Webhook / Tracking ---------
class TestCheckoutFlow:
    @pytest.fixture(scope="class")
    def checkout_data(self, client):
        # Get a fresh product
        r = client.get(f"{API}/products")
        prod = r.json()[0]
        var = prod["variantes"][0]
        item = {
            "variante_id": var["id"],
            "producto_id": prod["id"],
            "nombre": prod["nombre"],
            "sku": var["sku"],
            "color": var["color"],
            "tipo_silueta": var["tipo_silueta"],
            "imagen_url": var["imagen_url"],
            "cantidad": 1,
            "precio_unitario": prod["precio_base_mxn"],
        }
        return {
            "nombre_cliente": "TEST Cliente",
            "correo": f"test_buyer_{uuid.uuid4().hex[:6]}@example.com",
            "telefono": "5512345678",
            "direccion": "Calle TEST 123",
            "pais": "Mexico",
            "codigo_postal": "11000",
            "moneda": "MXN",
            "items": [item],
            "_initial_stock": var["stock"],
            "_producto_id": prod["id"],
            "_variante_id": var["id"],
        }

    def test_checkout_creates_pending_order(self, client, checkout_data):
        body = {k: v for k, v in checkout_data.items() if not k.startswith("_")}
        r = client.post(f"{API}/checkout", json=body)
        assert r.status_code == 200, r.text
        d = r.json()
        assert d["reference_number"].startswith("NMC-")
        assert "init_point" in d and "mercadopago" in d["init_point"].lower()
        assert d["total"] > 0
        checkout_data["_reference"] = d["reference_number"]
        checkout_data["_correo"] = body["correo"]

    def test_checkout_invalid_stock(self, client, checkout_data):
        body = {k: v for k, v in checkout_data.items() if not k.startswith("_")}
        body = {**body, "items": [{**body["items"][0], "cantidad": 999999}]}
        r = client.post(f"{API}/checkout", json=body)
        assert r.status_code == 400

    def test_checkout_invalid_price(self, client, checkout_data):
        body = {k: v for k, v in checkout_data.items() if not k.startswith("_")}
        body = {**body, "items": [{**body["items"][0], "precio_unitario": 1.0}]}
        r = client.post(f"{API}/checkout", json=body)
        assert r.status_code == 400

    def test_simulate_payment_marks_paid_and_decrements_stock(self, client, checkout_data):
        ref = checkout_data["_reference"]
        r = client.post(f"{API}/checkout/{ref}/simulate-payment", json={})
        assert r.status_code == 200
        assert r.json()["status"] == "approved"

        # Verify stock decremented
        prod = client.get(f"{API}/products").json()
        found = next(p for p in prod if p["id"] == checkout_data["_producto_id"])
        var = next(v for v in found["variantes"] if v["id"] == checkout_data["_variante_id"])
        assert var["stock"] == checkout_data["_initial_stock"] - 1

    def test_rastreo_public(self, client, checkout_data):
        ref = checkout_data["_reference"]
        email = checkout_data["_correo"]
        r = client.get(f"{API}/rastreo/{ref}", params={"email": email})
        assert r.status_code == 200, r.text
        d = r.json()
        assert d["reference_number"] == ref
        assert d["estado_pago"] == "pagado"
        assert d["stepper_index"] >= 0
        assert d["stepper_total"] == 4
        assert d["tracking_number"]

    def test_rastreo_wrong_email(self, client, checkout_data):
        r = client.get(f"{API}/rastreo/{checkout_data['_reference']}", params={"email": "wrong@x.com"})
        assert r.status_code == 404

    def test_rastreo_tracking_prefix_mexico(self, client, checkout_data):
        r = client.get(f"{API}/rastreo/{checkout_data['_reference']}", params={"email": checkout_data["_correo"]})
        assert r.json()["tracking_number"].startswith("ME")


# --------- Admin ---------
class TestAdmin:
    def test_admin_orders_requires_admin(self, client, regular_user):
        h = {"Authorization": f"Bearer {regular_user['token']}"}
        r = requests.get(f"{API}/admin/orders", headers=h)
        assert r.status_code == 403

    def test_admin_orders_no_token(self, client):
        r = requests.get(f"{API}/admin/orders")
        assert r.status_code == 401

    def test_admin_orders_ok(self, client, admin_token):
        h = {"Authorization": f"Bearer {admin_token}"}
        r = requests.get(f"{API}/admin/orders", headers=h)
        assert r.status_code == 200
        assert isinstance(r.json(), list)

    def test_admin_stats(self, client, admin_token):
        h = {"Authorization": f"Bearer {admin_token}"}
        r = requests.get(f"{API}/admin/stats", headers=h)
        assert r.status_code == 200
        d = r.json()
        for k in ["total_orders", "paid_orders", "mexico_orders", "usa_orders", "revenue_mxn", "revenue_usd"]:
            assert k in d

    def test_admin_notifications(self, client, admin_token):
        h = {"Authorization": f"Bearer {admin_token}"}
        r = requests.get(f"{API}/admin/notifications", headers=h)
        assert r.status_code == 200
        assert isinstance(r.json(), list)

    def test_admin_product_crud(self, client, admin_token):
        h = {"Authorization": f"Bearer {admin_token}"}
        slug = f"test-cap-{uuid.uuid4().hex[:6]}"
        payload = {
            "nombre": "TEST CAP",
            "descripcion": "Test description",
            "precio_base_mxn": 499.0,
            "precio_base_usd": 28.0,
            "slug": slug,
            "is_best_seller": False,
            "variantes": [{
                "color": "Negro",
                "tipo_silueta": "Trucker",
                "imagen_url": "https://example.com/img.jpg",
                "sku": f"TST-{uuid.uuid4().hex[:6]}",
                "stock": 10
            }]
        }
        # Create
        r = requests.post(f"{API}/admin/products", headers=h, json=payload)
        assert r.status_code == 200, r.text
        created = r.json()
        assert created["slug"] == slug
        assert "_id" not in created
        pid = created["id"]

        # Update
        r2 = requests.put(f"{API}/admin/products/{pid}", headers=h,
                          json={"precio_base_mxn": 599.0})
        assert r2.status_code == 200
        assert r2.json()["precio_base_mxn"] == 599.0

        # Persistence check
        r3 = client.get(f"{API}/products/{slug}")
        assert r3.status_code == 200
        assert r3.json()["precio_base_mxn"] == 599.0

        # Delete
        r4 = requests.delete(f"{API}/admin/products/{pid}", headers=h)
        assert r4.status_code == 200

        # Verify gone
        r5 = client.get(f"{API}/products/{slug}")
        assert r5.status_code == 404

    def test_admin_product_create_forbidden_for_regular(self, client, regular_user):
        h = {"Authorization": f"Bearer {regular_user['token']}"}
        r = requests.post(f"{API}/admin/products", headers=h, json={
            "nombre": "x", "descripcion": "x", "precio_base_mxn": 1, "precio_base_usd": 1,
            "slug": f"bad-{uuid.uuid4().hex[:6]}", "is_best_seller": False, "variantes": []
        })
        assert r.status_code == 403


# --------- Iteration 2: MOCK fallback for Resend / Twilio / Skydropx / Mercado Pago ---------
class TestIteration2MockFallbacks:
    """Verify the system gracefully falls back to MOCK when third-party credentials are absent."""

    def test_checkout_returns_mocked_true_when_no_mp_token(self, client):
        # Need a fresh order with valid stock
        prod = client.get(f"{API}/products").json()[0]
        var = prod["variantes"][0]
        body = {
            "nombre_cliente": "TEST IT2",
            "correo": f"TEST_it2_{uuid.uuid4().hex[:6]}@example.com",
            "telefono": "5512345678",
            "direccion": "Av TEST 1",
            "pais": "Mexico",
            "codigo_postal": "11000",
            "moneda": "MXN",
            "items": [{
                "variante_id": var["id"], "producto_id": prod["id"],
                "nombre": prod["nombre"], "sku": var["sku"], "color": var["color"],
                "tipo_silueta": var["tipo_silueta"], "imagen_url": var["imagen_url"],
                "cantidad": 1, "precio_unitario": prod["precio_base_mxn"],
            }],
        }
        r = client.post(f"{API}/checkout", json=body)
        assert r.status_code == 200, r.text
        d = r.json()
        # New field added in iter 2
        assert d.get("mocked") is True, f"Expected mocked=True without MP_ACCESS_TOKEN, got {d.get('mocked')}"
        assert "MOCK" in d.get("init_point", "") or "preference-id=MOCK" in d.get("init_point", "")
        assert d.get("preference_id", "").startswith("MP-MOCK-")

    def test_quote_usa_falls_back_to_mock_without_skydropx(self, client):
        # Without SKYDROPX_API_KEY, expect mock DHL/FedEx/UPS, fixed price 24.99 USD
        r = client.post(f"{API}/shipping/quote", json={
            "pais": "USA", "codigo_postal": "10001", "moneda": "USD", "subtotal": 30})
        assert r.status_code == 200
        d = r.json()
        assert d["tipo_logistica"] == "internacional"
        assert d["paqueteria"] in ["DHL", "FedEx", "UPS"]
        assert d["costo_envio"] == 24.99
        assert d["eta_dias"] == "7-12 días hábiles"

    def test_quote_mexico_uses_mercado_envios(self, client):
        r = client.post(f"{API}/shipping/quote", json={
            "pais": "Mexico", "codigo_postal": "11000", "moneda": "MXN", "subtotal": 500})
        assert r.status_code == 200
        d = r.json()
        assert d["tipo_logistica"] == "mercado_envios"
        assert d["paqueteria"] == "Mercado Envíos"
        assert d["costo_envio"] == 149.0

    def test_simulate_payment_creates_notification_and_does_not_crash(self, client, admin_token):
        # Full flow: checkout -> simulate-payment -> notification visible to admin
        prod = client.get(f"{API}/products").json()[1]
        var = prod["variantes"][0]
        body = {
            "nombre_cliente": "TEST Notif",
            "correo": f"TEST_notif_{uuid.uuid4().hex[:6]}@example.com",
            "telefono": "5599999999",
            "direccion": "Calle Notif 99",
            "pais": "Mexico",
            "codigo_postal": "11000",
            "moneda": "MXN",
            "items": [{
                "variante_id": var["id"], "producto_id": prod["id"],
                "nombre": prod["nombre"], "sku": var["sku"], "color": var["color"],
                "tipo_silueta": var["tipo_silueta"], "imagen_url": var["imagen_url"],
                "cantidad": 1, "precio_unitario": prod["precio_base_mxn"],
            }],
        }
        r = client.post(f"{API}/checkout", json=body)
        assert r.status_code == 200, r.text
        ref = r.json()["reference_number"]
        initial_stock = var["stock"]

        # simulate-payment must NOT crash even with missing Resend/Twilio creds
        r2 = client.post(f"{API}/checkout/{ref}/simulate-payment", json={})
        assert r2.status_code == 200
        assert r2.json()["status"] == "approved"

        # Stock decremented
        prod2 = next(p for p in client.get(f"{API}/products").json() if p["id"] == prod["id"])
        var2 = next(v for v in prod2["variantes"] if v["id"] == var["id"])
        assert var2["stock"] == initial_stock - 1

        # Notification appears in admin endpoint
        h = {"Authorization": f"Bearer {admin_token}"}
        r3 = requests.get(f"{API}/admin/notifications", headers=h)
        assert r3.status_code == 200
        notifs = r3.json()
        matching = [n for n in notifs if n.get("reference_number") == ref]
        assert len(matching) >= 1, f"No notification found for ref {ref}"
        n = matching[0]
        assert n["type"] == "new_order"
        assert "_id" not in n
        assert n["read"] is False


# --------- Iteration 2: Direct unit-style checks on services (no creds → mocked) ---------
class TestIteration2Services:
    """Directly invoke services to ensure they return {'status':'mocked'} without exceptions."""

    def test_send_admin_email_mocked(self):
        import asyncio
        import sys
        sys.path.insert(0, "/app/backend")
        from services.notifications import send_admin_email
        res = asyncio.run(send_admin_email(subject="TEST", html="<p>x</p>"))
        assert res["status"] == "mocked"

    def test_send_admin_whatsapp_mocked(self):
        import asyncio
        import sys
        sys.path.insert(0, "/app/backend")
        from services.notifications import send_admin_whatsapp
        res = asyncio.run(send_admin_whatsapp(message="TEST msg"))
        assert res["status"] == "mocked"

    def test_payments_create_preference_mocked(self):
        import asyncio
        import sys
        sys.path.insert(0, "/app/backend")
        from services.payments import create_preference
        order = {
            "reference_number": "NMC-TEST1234",
            "moneda": "MXN", "nombre_cliente": "T", "correo": "t@t.com",
            "telefono": "1", "direccion": "x", "codigo_postal": "1",
            "costo_envio": 0, "paqueteria": "X",
            "items": [{"nombre": "x", "color": "x", "tipo_silueta": "Trucker",
                       "cantidad": 1, "precio_unitario": 100}],
        }
        res = asyncio.run(create_preference(order, "http://b", "http://f"))
        assert res["mocked"] is True
        assert res["preference_id"].startswith("MP-MOCK-")
        assert "MOCK-NMC-TEST1234" in res["init_point"]
