from types import SimpleNamespace

import pytest
from fastapi.testclient import TestClient

from app.database import get_db
from app.main import app
from app.models import User
from app.utils.security import get_password_hash


PROTECTED_LIST_ENDPOINTS = (
    "/members/",
    "/trainers/",
    "/membership-plans/",
    "/subscriptions/",
    "/payments/",
    "/attendance/",
)

PROTECTED_WRITE_ENDPOINTS = (
    ("/members/", {"user_id": 1}),
    ("/members/1", {}),
    ("/trainers/", {"user_id": 1}),
    ("/trainers/1", {}),
    ("/membership-plans/", {"plan_name": "Test", "price": 20, "duration_days": 30}),
    ("/membership-plans/1", {}),
    ("/subscriptions/", {"member_id": 1, "plan_id": 1, "start_date": "2025-01-01"}),
    ("/subscriptions/1", {}),
    ("/payments/", {
        "subscription_id": 1,
        "amount": "10.00",
        "payment_method": "cash",
        "payment_status": "pending",
    }),
    ("/payments/1", {}),
)


class FakeResult:
    def all(self):
        return []


class FakeSession:
    def __init__(self, user):
        self.user = user

    def scalar(self, statement):
        return self.user

    def get(self, model, identity):
        if model is User and identity == self.user.user_id:
            return self.user
        return None

    def scalars(self, statement):
        return FakeResult()


@pytest.fixture
def api_client():
    user = SimpleNamespace(
        user_id=1,
        full_name="Authorization Test",
        email="authorization-test@example.com",
        role="admin",
        password_hash=get_password_hash("test-only-password"),
    )
    session = FakeSession(user)

    def override_db():
        yield session

    app.dependency_overrides[get_db] = override_db
    with TestClient(app) as client:
        yield client, user
    app.dependency_overrides.clear()


@pytest.mark.parametrize("endpoint", PROTECTED_LIST_ENDPOINTS)
def test_sensitive_resource_lists_require_authentication(api_client, endpoint):
    client, _ = api_client

    response = client.get(endpoint)

    assert response.status_code == 401


@pytest.mark.parametrize("endpoint", PROTECTED_LIST_ENDPOINTS)
def test_admin_can_read_resource_lists(api_client, endpoint):
    client, user = api_client
    login_response = client.post(
        "/auth/login",
        data={"username": user.email, "password": "test-only-password"},
    )
    assert login_response.status_code == 200
    token = login_response.json()["access_token"]

    response = client.get(
        endpoint,
        headers={"Authorization": f"Bearer {token}"},
    )

    assert response.status_code == 200
    assert response.json() == []


@pytest.mark.parametrize("endpoint", PROTECTED_LIST_ENDPOINTS)
def test_non_admin_cannot_read_admin_resources(api_client, endpoint):
    client, user = api_client
    user.role = "member"
    login_response = client.post(
        "/auth/login",
        data={"username": user.email, "password": "test-only-password"},
    )
    assert login_response.status_code == 200
    token = login_response.json()["access_token"]

    response = client.get(
        endpoint,
        headers={"Authorization": f"Bearer {token}"},
    )

    assert response.status_code == 403


@pytest.mark.parametrize(("endpoint", "payload"), PROTECTED_WRITE_ENDPOINTS)
def test_sensitive_resource_writes_require_authentication(api_client, endpoint, payload):
    client, _ = api_client

    response = client.post(endpoint, json=payload) if endpoint.endswith("/") else client.put(endpoint, json=payload)

    assert response.status_code == 401
