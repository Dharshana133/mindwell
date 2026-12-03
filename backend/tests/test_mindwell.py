from datetime import datetime, timedelta, timezone
from pathlib import Path
import tempfile

import pytest
from fastapi.testclient import TestClient
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker

from app.core.config import get_settings
from app.db.base import Base, get_db
from app.main import app
from app.services.quote_seed import seed_quotes_if_empty


@pytest.fixture()
def client(tmp_path: Path):
    db_file = tmp_path / "test_mindwell.db"
    engine = create_engine(f"sqlite:///{db_file}", connect_args={"check_same_thread": False})
    TestingSessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)
    Base.metadata.create_all(bind=engine)

    settings = get_settings()
    settings.UPLOAD_DIR = str(tmp_path / "uploads")
    settings.GEMINI_API_KEY = ""

    db = TestingSessionLocal()
    seed_quotes_if_empty(db)
    db.close()

    def override_get_db():
        session = TestingSessionLocal()
        try:
            yield session
        finally:
            session.close()

    app.dependency_overrides[get_db] = override_get_db
    with TestClient(app) as test_client:
        yield test_client
    app.dependency_overrides.clear()


def register_and_login(client: TestClient, name: str, email: str, password: str = "SafePass123!") -> str:
    res = client.post("/api/auth/register", json={"name": name, "email": email, "password": password})
    assert res.status_code == 201
    return res.json()["access_token"]


def auth_headers(token: str) -> dict:
    return {"Authorization": f"Bearer {token}"}


def test_auth_lifecycle_and_protected_routes(client: TestClient):
    # Unauthenticated access should fail
    assert client.get("/api/journal").status_code == 401
    assert client.get("/api/auth/me").status_code == 401

    token = register_and_login(client, "Alice", "alice@example.com")
    me = client.get("/api/auth/me", headers=auth_headers(token))
    assert me.status_code == 200
    assert me.json()["email"] == "alice@example.com"
    assert "hashed_password" not in me.json()

    # Duplicate email fails
    dup = client.post(
        "/api/auth/register",
        json={"name": "Alice2", "email": "alice@example.com", "password": "SafePass123!"},
    )
    assert dup.status_code == 409

    # Wrong password fails
    bad_login = client.post(
        "/api/auth/login",
        json={"email": "alice@example.com", "password": "wrong"},
    )
    assert bad_login.status_code == 401

    # Valid login works
    good_login = client.post(
        "/api/auth/login",
        json={"email": "alice@example.com", "password": "SafePass123!"},
    )
    assert good_login.status_code == 200
    assert "access_token" in good_login.json()

    # Logout succeeds
    assert client.post("/api/auth/logout", headers=auth_headers(token)).status_code == 200


def test_journal_and_user_isolation(client: TestClient):
    token_a = register_and_login(client, "User A", "a@example.com")
    token_b = register_and_login(client, "User B", "b@example.com")

    create = client.post(
        "/api/journal",
        headers=auth_headers(token_a),
        json={"title": "Quiet Morning", "content": "Today I drank tea by the window.", "source": "journal"},
    )
    assert create.status_code == 201
    entry_id = create.json()["id"]

    # Quick vent entry
    vent = client.post(
        "/api/journal",
        headers=auth_headers(token_a),
        json={"content": "Just letting everything out.", "is_quick_vent": True, "source": "quick_vent"},
    )
    assert vent.status_code == 201

    # Search and sort
    search_res = client.get("/api/journal?search=tea&sort=newest", headers=auth_headers(token_a))
    assert search_res.status_code == 200
    assert len(search_res.json()) == 1

    # User B cannot read, update, or delete User A's entry
    assert client.get(f"/api/journal/{entry_id}", headers=auth_headers(token_b)).status_code == 404
    assert (
        client.patch(
            f"/api/journal/{entry_id}",
            headers=auth_headers(token_b),
            json={"content": "Hacked"},
        ).status_code
        == 404
    )
    assert client.delete(f"/api/journal/{entry_id}", headers=auth_headers(token_b)).status_code == 404

    # User A can update and delete
    upd = client.patch(
        f"/api/journal/{entry_id}",
        headers=auth_headers(token_a),
        json={"title": "Edited Morning", "content": "Updated reflection."},
    )
    assert upd.status_code == 200
    assert upd.json()["title"] == "Edited Morning"
    assert client.delete(f"/api/journal/{entry_id}", headers=auth_headers(token_a)).status_code == 200


def test_unsent_and_future_letters(client: TestClient):
    token = register_and_login(client, "Clara", "clara@example.com")

    unsent = client.post(
        "/api/letters/unsent",
        headers=auth_headers(token),
        json={
            "recipient_name": "Old Friend",
            "recipient_type": "someone_missed",
            "title": "Things left unsaid",
            "content": "I still hope you are doing well.",
        },
    )
    assert unsent.status_code == 201
    unsent_id = unsent.json()["id"]

    listed = client.get("/api/letters/unsent?search=Old", headers=auth_headers(token))
    assert len(listed.json()) == 1

    client.patch(
        f"/api/letters/unsent/{unsent_id}",
        headers=auth_headers(token),
        json={"content": "Edited unsent words."},
    )
    assert client.delete(f"/api/letters/unsent/{unsent_id}", headers=auth_headers(token)).status_code == 200

    # Future letter sealed until tomorrow
    tomorrow = (datetime.now(timezone.utc) + timedelta(days=1)).isoformat()
    future = client.post(
        "/api/letters/future",
        headers=auth_headers(token),
        json={"title": "To Tomorrow Me", "content": "Secret future note.", "unlock_date": tomorrow},
    )
    assert future.status_code == 201
    assert future.json()["is_unlocked"] is False
    assert future.json()["content"] is None


def test_chat_saved_responses_quotes_memories_comfort_and_account_deletion(client: TestClient):
    token_a = register_and_login(client, "Maya", "maya@example.com")
    token_b = register_and_login(client, "Liam", "liam@example.com")

    # Create conversation & send message
    convo = client.post(
        "/api/chat/conversations",
        headers=auth_headers(token_a),
        json={"title": "Late night thoughts", "mode": "listen"},
    )
    assert convo.status_code == 201
    convo_id = convo.json()["id"]

    msg_res = client.post(
        f"/api/chat/conversations/{convo_id}/messages",
        headers=auth_headers(token_a),
        json={"content": "I had a heavy day and just want someone to listen.", "mode": "listen"},
    )
    assert msg_res.status_code == 200
    assistant_msg = msg_res.json()["assistant_message"]
    assert "GEMINI_API_KEY" not in assistant_msg["content"]
    assert ".env" not in assistant_msg["content"]

    msg_res_2 = client.post(
        f"/api/chat/conversations/{convo_id}/messages",
        headers=auth_headers(token_a),
        json={"content": "dinner?", "mode": "listen"},
    )
    assert msg_res_2.status_code == 200
    assert msg_res_2.json()["assistant_message"]["content"] != assistant_msg["content"]

    # Verify >= 15 quotes exist per category
    from app.models.models import Quote
    from app.services.quote_seed import QUOTE_CATEGORIES
    db_gen = app.dependency_overrides[get_db]()
    session = next(db_gen)
    try:
        for cat in QUOTE_CATEGORIES:
            assert session.query(Quote).filter(Quote.category == cat).count() >= 15
    finally:
        session.close()

    # User B cannot access User A's conversation
    assert client.get(f"/api/chat/conversations/{convo_id}", headers=auth_headers(token_b)).status_code == 404

    # Save AI response to Words I Needed
    saved = client.post(
        "/api/chat/saved-responses",
        headers=auth_headers(token_a),
        json={"conversation_id": convo_id, "message_id": assistant_msg["id"], "content": assistant_msg["content"], "is_favorite": True},
    )
    assert saved.status_code == 201

    # Save conversation to journal
    journaled = client.post(
        f"/api/chat/conversations/{convo_id}/save-to-journal",
        headers=auth_headers(token_a),
    )
    assert journaled.status_code == 201
    shared_entry_id = journaled.json()["id"]

    # Explicit journal sharing into Talk it out
    shared_msg = client.post(
        f"/api/chat/conversations/{convo_id}/messages",
        headers=auth_headers(token_a),
        json={"content": "Can we talk about this entry?", "mode": "think", "shared_journal_entry_id": shared_entry_id},
    )
    assert shared_msg.status_code == 200

    # User B cannot share User A's journal entry
    convo_b = client.post(
        "/api/chat/conversations",
        headers=auth_headers(token_b),
        json={"title": "B chat", "mode": "listen"},
    ).json()["id"]
    forbidden_share = client.post(
        f"/api/chat/conversations/{convo_b}/messages",
        headers=auth_headers(token_b),
        json={"content": "Read A's entry", "shared_journal_entry_id": shared_entry_id},
    )
    assert forbidden_share.status_code == 404

    # Clear chat history
    assert client.delete(f"/api/chat/conversations/{convo_id}/messages", headers=auth_headers(token_a)).status_code == 200
    assert client.get(f"/api/chat/conversations/{convo_id}", headers=auth_headers(token_a)).json()["messages"] == []

    # Quotes
    quote = client.get("/api/quotes/random?category=Calm", headers=auth_headers(token_a))
    assert quote.status_code == 200
    q_id = quote.json()["id"]
    fav = client.post(f"/api/quotes/{q_id}/favorite", headers=auth_headers(token_a), json={"saved_to_my_space": True})
    assert fav.status_code == 200
    assert fav.json()["is_favorite"] is True

    # Image upload + Little Things memory + isolation
    upload_res = client.post(
        "/api/uploads/image",
        headers=auth_headers(token_a),
        files={"file": ("sunset.png", b"\x89PNG\r\n\x1a\nfake", "image/png")},
    )
    assert upload_res.status_code == 201
    image_path = upload_res.json()["image_path"]

    mem = client.post(
        "/api/memories",
        headers=auth_headers(token_a),
        json={"title": "Warm sunset", "content": "Watched the sky turn rose gold.", "image_path": image_path},
    )
    assert mem.status_code == 201
    assert client.get(f"/api/uploads/{image_path}", headers=auth_headers(token_a)).status_code == 200
    assert client.get(f"/api/uploads/{image_path}", headers=auth_headers(token_b)).status_code == 403

    # Comfort item
    comfort = client.post(
        "/api/comfort",
        headers=auth_headers(token_a),
        json={"item_type": "song", "title": "Clair de Lune", "content": "Always slows my breathing."},
    )
    assert comfort.status_code == 201

    # Settings
    settings_res = client.patch(
        "/api/settings",
        headers=auth_headers(token_a),
        json={"daily_reminder_enabled": True, "daily_reminder_time": "21:30"},
    )
    assert settings_res.status_code == 200
    assert settings_res.json()["daily_reminder_time"] == "21:30"

    # Dashboard overview
    dash = client.get("/api/dashboard", headers=auth_headers(token_a))
    assert dash.status_code == 200
    assert dash.json()["collection_summary"]["saved_memories"] == 1

    # Account deletion
    del_res = client.request(
        "DELETE",
        "/api/auth/account",
        headers=auth_headers(token_a),
        json={"confirmation": "DELETE"},
    )
    assert del_res.status_code == 200
    assert client.get("/api/auth/me", headers=auth_headers(token_a)).status_code == 401
