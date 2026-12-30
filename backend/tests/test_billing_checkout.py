"""Compare advertised prices with the checkout request, without external payments."""
from app.core.config import get_settings
from app.routers import billing


def test_professional_checkout_and_prices_agree(client, auth_headers, monkeypatch):
    settings = get_settings()
    monkeypatch.setattr(settings, "billing_provider", "mercadopago")
    monkeypatch.setattr(settings, "mercadopago_access_token", "mock-token")
    monkeypatch.setattr(settings, "mercadopago_sandbox", True)
    calls = []

    def fake_checkout(url, *, json, headers, timeout):
        calls.append(json)
        return billing.httpx.Response(201, json={
            "id": "fake-checkout",
            "sandbox_init_point": "https://checkout.example.invalid/qa",
        }, request=billing.httpx.Request("POST", url))

    monkeypatch.setattr(billing.httpx, "post", fake_checkout)
    plans = client.get("/api/billing/plans").json()
    prices = {p["plan"]: p["precio_cop_mes"] for p in plans}
    corporate = client.post("/api/billing/subscribe", json={"plan": "corporativo"}, headers=auth_headers)
    assert corporate.status_code == 422
    assert calls == []
    assert client.get("/api/billing", headers=auth_headers).json()["plan"] == "explorador"

    checkout = client.post("/api/billing/subscribe", json={"plan": "profesional"}, headers=auth_headers)
    assert checkout.status_code == 200, checkout.text
    assert checkout.json()["status"] == "pendiente_pago"
    assert calls[0]["auto_recurring"]["transaction_amount"] == prices["profesional"] == 59_900
    assert calls[0]["auto_recurring"]["currency_id"] == "COP"
    account = client.get("/api/billing", headers=auth_headers).json()
    assert account["precio_cop_mes"] == prices[account["plan"]]
    assert not account["es_pro"]
