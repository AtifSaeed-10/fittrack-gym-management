from types import SimpleNamespace

import pytest
from fastapi.testclient import TestClient

from app.database import get_db
from app.main import app
from app.models import Member, MembershipPlan, Subscription, Trainer, User
from app.utils.security import get_password_hash


PROTECTED_LIST_ENDPOINTS = (
    "/members/",
    "/trainers/",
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
        self.member = SimpleNamespace(
            member_id=42,
            user_id=user.user_id,
            trainer_id=None,
            trainer_status="none",
            date_of_birth=None,
            gender=None,
            emergency_contact=None,
        )
        self.plan = SimpleNamespace(plan_id=5, duration_days=30)
        self.trainer = SimpleNamespace(trainer_id=9)
        self.subscription = None
        self.added = []

    def scalar(self, statement):
        entity = statement.column_descriptions[0].get("entity")
        if entity is Member:
            return self.member
        if entity is Subscription:
            return None
        return self.user

    def get(self, model, identity):
        if model is User and identity == self.user.user_id:
            return self.user
        if model is Member and identity == self.member.member_id:
            return self.member
        if model is Trainer and identity == self.trainer.trainer_id:
            return self.trainer
        if (
            model is Subscription
            and self.subscription is not None
            and identity == self.subscription.subscription_id
        ):
            return self.subscription
        if model is MembershipPlan and identity == self.plan.plan_id:
            return self.plan
        return None

    def scalars(self, statement):
        return FakeResult()

    def execute(self, statement):
        return FakeResult()

    def add(self, instance):
        self.added.append(instance)
        if isinstance(instance, Subscription):
            self.subscription = instance

    def commit(self):
        pass

    def refresh(self, instance):
        if isinstance(instance, Subscription):
            instance.subscription_id = 1
            self.subscription = instance


class RegistrationSession:
    def __init__(self):
        self.added = []

    def scalar(self, statement):
        return None

    def add(self, instance):
        self.added.append(instance)

    def flush(self):
        self.added[0].user_id = 7

    def commit(self):
        pass

    def refresh(self, instance):
        pass


class AdminAccountSession:
    def __init__(self):
        self.user = SimpleNamespace(
            user_id=1,
            full_name="Admin",
            email="admin-account-test@example.com",
            role="admin",
            password_hash=get_password_hash("test-only-password"),
        )
        self.user_lookups = 0
        self.added = []

    def scalar(self, statement):
        entity = statement.column_descriptions[0].get("entity")
        if entity is User:
            self.user_lookups += 1
            return self.user if self.user_lookups == 1 else None
        return None

    def get(self, model, identity):
        return self.user if model is User and identity == self.user.user_id else None

    def add(self, instance):
        self.added.append(instance)

    def flush(self):
        self.added[0].user_id = 2

    def commit(self):
        pass

    def refresh(self, instance):
        if isinstance(instance, Member):
            instance.member_id = 22
            instance.trainer_id = None
            instance.trainer_status = "none"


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


def test_registration_creates_a_member_profile():
    session = RegistrationSession()

    def override_db():
        yield session

    app.dependency_overrides[get_db] = override_db
    try:
        with TestClient(app) as client:
            response = client.post(
                "/auth/register",
                json={
                    "full_name": "New Member",
                    "email": "new-member@example.com",
                    "password": "test-only-password",
                },
            )
    finally:
        app.dependency_overrides.clear()

    assert response.status_code == 201
    assert response.json()["role"] == "member"
    assert len(session.added) == 2
    assert isinstance(session.added[1], Member)
    assert session.added[1].user_id == session.added[0].user_id == 7


def test_admin_can_create_a_member_account_and_profile():
    session = AdminAccountSession()

    def override_db():
        yield session

    app.dependency_overrides[get_db] = override_db
    try:
        with TestClient(app) as client:
            login_response = client.post(
                "/auth/login",
                data={"username": session.user.email, "password": "test-only-password"},
            )
            token = login_response.json()["access_token"]
            response = client.post(
                "/members/accounts",
                json={
                    "full_name": "New Member",
                    "email": "new-member@example.com",
                    "password": "test-only-password",
                    "emergency_contact": "03001234567",
                },
                headers={"Authorization": f"Bearer {token}"},
            )
    finally:
        app.dependency_overrides.clear()

    assert response.status_code == 201
    assert response.json()["member_id"] == 22
    assert session.added[0].role == "member"
    assert session.added[1].user_id == session.added[0].user_id == 2


def test_member_cannot_create_member_accounts(api_client):
    client, user = api_client
    user.role = "member"
    login_response = client.post(
        "/auth/login",
        data={"username": user.email, "password": "test-only-password"},
    )
    token = login_response.json()["access_token"]

    response = client.post(
        "/members/accounts",
        json={
            "full_name": "Another Member",
            "email": "another-member@example.com",
            "password": "test-only-password",
        },
        headers={"Authorization": f"Bearer {token}"},
    )

    assert response.status_code == 403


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


def test_member_can_access_member_facing_reads(api_client):
    client, user = api_client
    user.role = "member"
    login_response = client.post(
        "/auth/login",
        data={"username": user.email, "password": "test-only-password"},
    )
    assert login_response.status_code == 200
    token = login_response.json()["access_token"]
    headers = {"Authorization": f"Bearer {token}"}

    responses = [
        client.get("/members/me", headers=headers),
        client.get("/trainers/directory", headers=headers),
        client.get("/membership-plans/", headers=headers),
        client.get("/subscriptions/mine", headers=headers),
        client.get("/payments/mine", headers=headers),
    ]

    assert [response.status_code for response in responses] == [200] * len(responses)
    assert responses[0].json()["member_id"] == 42


def test_member_can_request_plan_only_for_their_own_member_record(api_client):
    client, user = api_client
    user.role = "member"
    login_response = client.post(
        "/auth/login",
        data={"username": user.email, "password": "test-only-password"},
    )
    assert login_response.status_code == 200
    token = login_response.json()["access_token"]

    response = client.post(
        "/subscriptions/request",
        json={"plan_id": 5, "member_id": 999},
        headers={"Authorization": f"Bearer {token}"},
    )

    assert response.status_code == 201
    assert response.json()["member_id"] == 42
    assert response.json()["status"] == "pending"


def test_member_can_request_membership_and_admin_can_approve_it(api_client):
    client, user = api_client
    user.role = "member"
    login_response = client.post(
        "/auth/login",
        data={"username": user.email, "password": "test-only-password"},
    )
    member_token = login_response.json()["access_token"]

    response = client.post(
        "/subscriptions/request",
        json={"plan_id": 5},
        headers={"Authorization": f"Bearer {member_token}"},
    )

    assert response.status_code == 201
    assert response.json()["member_id"] == 42
    assert response.json()["plan_id"] == 5
    assert response.json()["status"] == "pending"

    user.role = "admin"
    login_response = client.post(
        "/auth/login",
        data={"username": user.email, "password": "test-only-password"},
    )
    admin_token = login_response.json()["access_token"]
    response = client.put(
        "/subscriptions/1",
        json={"status": "active"},
        headers={"Authorization": f"Bearer {admin_token}"},
    )

    assert response.status_code == 200
    assert response.json()["status"] == "active"


def test_member_can_request_and_admin_can_approve_a_trainer(api_client):
    client, user = api_client
    user.role = "member"
    login_response = client.post(
        "/auth/login",
        data={"username": user.email, "password": "test-only-password"},
    )
    member_token = login_response.json()["access_token"]
    response = client.post(
        "/members/me/trainer-request",
        json={"trainer_id": 9},
        headers={"Authorization": f"Bearer {member_token}"},
    )

    assert response.status_code == 200
    assert response.json()["trainer_id"] == 9
    assert response.json()["trainer_status"] == "pending"

    duplicate_request = client.post(
        "/members/me/trainer-request",
        json={"trainer_id": 9},
        headers={"Authorization": f"Bearer {member_token}"},
    )
    assert duplicate_request.status_code == 409

    user.role = "admin"
    login_response = client.post(
        "/auth/login",
        data={"username": user.email, "password": "test-only-password"},
    )
    admin_token = login_response.json()["access_token"]
    response = client.put(
        "/members/42",
        json={"trainer_status": "assigned", "trainer_id": 9},
        headers={"Authorization": f"Bearer {admin_token}"},
    )

    assert response.status_code == 200
    assert response.json()["trainer_status"] == "assigned"


def test_member_cannot_create_trainer_accounts(api_client):
    client, user = api_client
    user.role = "member"
    login_response = client.post(
        "/auth/login",
        data={"username": user.email, "password": "test-only-password"},
    )
    assert login_response.status_code == 200
    token = login_response.json()["access_token"]

    response = client.post(
        "/trainers/accounts",
        json={
            "full_name": "New Trainer",
            "email": "new-trainer@example.com",
            "password": "test-only-password",
        },
        headers={"Authorization": f"Bearer {token}"},
    )

    assert response.status_code == 403


@pytest.mark.parametrize(("endpoint", "payload"), PROTECTED_WRITE_ENDPOINTS)
def test_non_admin_cannot_write_admin_resources(api_client, endpoint, payload):
    client, user = api_client
    user.role = "member"
    login_response = client.post(
        "/auth/login",
        data={"username": user.email, "password": "test-only-password"},
    )
    assert login_response.status_code == 200
    token = login_response.json()["access_token"]
    headers = {"Authorization": f"Bearer {token}"}

    response = (
        client.post(endpoint, json=payload, headers=headers)
        if endpoint.endswith("/")
        else client.put(endpoint, json=payload, headers=headers)
    )

    assert response.status_code == 403


@pytest.mark.parametrize(("endpoint", "payload"), PROTECTED_WRITE_ENDPOINTS)
def test_sensitive_resource_writes_require_authentication(api_client, endpoint, payload):
    client, _ = api_client

    response = client.post(endpoint, json=payload) if endpoint.endswith("/") else client.put(endpoint, json=payload)

    assert response.status_code == 401
