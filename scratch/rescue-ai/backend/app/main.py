from contextlib import asynccontextmanager
from fastapi import FastAPI, WebSocket, WebSocketDisconnect
from fastapi.middleware.cors import CORSMiddleware
from app.api.routes import (
    agents,
    analytics,
    auth,
    dashboard,
    emergencies,
    inventory,
    map_data,
    requests,
    routes_opt,
    settings as settings_routes,
    users,
    vehicles,
)
from app.core.config import get_settings
from app.core.database import Base, SessionLocal, engine
from app.services.seed import seed_database
from app.services.ws_manager import ws_manager

cfg = get_settings()


@asynccontextmanager
async def lifespan(_: FastAPI):
    Base.metadata.create_all(bind=engine)
    db = SessionLocal()
    try:
        seed_database(db)
    finally:
        db.close()
    yield


app = FastAPI(
    title=cfg.APP_NAME,
    version=cfg.APP_VERSION,
    lifespan=lifespan,
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=cfg.cors_origin_list,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(auth.router)
app.include_router(dashboard.router)
app.include_router(emergencies.router)
app.include_router(map_data.router)
app.include_router(agents.router)
app.include_router(inventory.router)
app.include_router(requests.router)
app.include_router(vehicles.router)
app.include_router(routes_opt.router)
app.include_router(analytics.router)
app.include_router(users.router)
app.include_router(settings_routes.router)


@app.get("/api/health")
def health_check():
    return {
        "status": "ok",
        "service": "RescueAI Backend",
        "version": cfg.APP_VERSION,
        "demo_mode": cfg.DEMO_MODE,
    }


@app.websocket("/ws/telemetry")
async def telemetry_websocket(websocket: WebSocket):
    await ws_manager.connect(websocket)
    try:
        while True:
            # Keep connection alive and acknowledge client pings
            msg = await websocket.receive_text()
            if msg == "ping":
                await websocket.send_text('{"event":"pong","data":{}}')
    except WebSocketDisconnect:
        ws_manager.disconnect(websocket)
