from contextlib import asynccontextmanager

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.api.routes import auth, chat, comfort, dashboard, journal, letters, memories, quotes, settings, uploads
from app.core.config import get_settings
from app.db.base import Base, SessionLocal, engine
from app.services.quote_seed import seed_quotes_if_empty


@asynccontextmanager
async def lifespan(app: FastAPI):
    Base.metadata.create_all(bind=engine)
    app_settings = get_settings()
    app_settings.upload_path.mkdir(parents=True, exist_ok=True)
    db = SessionLocal()
    try:
        seed_quotes_if_empty(db)
    finally:
        db.close()
    yield


def create_app() -> FastAPI:
    app_settings = get_settings()
    app = FastAPI(
        title=app_settings.APP_NAME,
        description="A calm, private emotional journaling and comfort sanctuary.",
        version="1.0.0",
        lifespan=lifespan,
    )

    app.add_middleware(
        CORSMiddleware,
        allow_origins=app_settings.cors_origins_list,
        allow_credentials=True,
        allow_methods=["*"],
        allow_headers=["*"],
    )

    app.include_router(auth.router)
    app.include_router(dashboard.router)
    app.include_router(journal.router)
    app.include_router(letters.router)
    app.include_router(chat.router)
    app.include_router(quotes.router)
    app.include_router(memories.router)
    app.include_router(comfort.router)
    app.include_router(settings.router)
    app.include_router(uploads.router)

    @app.get("/api/health")
    def health_check():
        return {"status": "ok", "app": app_settings.APP_NAME}

    return app


app = create_app()
