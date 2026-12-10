# RescueAI – Autonomous Emergency Response & Supply Chain Logistics Swarm

RescueAI is a full-stack emergency operations command-center platform coordinating disaster relief across floods, earthquakes, cyclones, wildfires, and major supply chain disruptions using six specialized AI agents with mandatory human-in-the-loop approval for high-impact operations.

## Key Capabilities

- **Multi-Agent AI Swarm**: Six specialized agents (`Emergency Monitoring`, `Weather Intelligence`, `Supply Management`, `Vehicle Coordination`, `Route Optimization`, and `Coordination`) communicating in a structured pipeline with configurable LLM integration and deterministic rule-based fallback.
- **Human-in-the-Loop Governance**: AI recommendations never auto-authorize critical dispatches; commanders approve or reject proposed supply allocations and vehicle deployments.
- **Live Operations Map**: Interactive Leaflet + OpenStreetMap view with marker clustering, severity filters, warehouses, hospitals, relief centers, road closures, and clearly labeled simulated GPS vehicle tracking.
- **Supply Chain & Fleet Control**: Full inventory management (with negative-quantity prevention), emergency request lifecycle (`Pending` -> `Under Review` -> `Approved` -> `Dispatched` -> `Delivered`), vehicle tracking, and safety-aware route optimization that explicitly flags missing/stale/unverified road data.
- **Real-Time Telemetry & Analytics**: Backend-computed KPIs, WebSocket live event feeds, and interactive Recharts analytics.
- **RBAC & Security**: JWT authentication with role-based access control (`admin`, `commander`, `logistics`, `viewer`).

## Quick Start (Docker Compose)

1. Copy `.env.example` to `.env` (optional; defaults work out of the box in Demo Mode):
   ```bash
   cp .env.example .env
   ```
2. Build and start PostgreSQL, FastAPI backend, and React frontend:
   ```bash
   docker compose up --build
   ```
3. Access the platform:
   - **Frontend UI**: http://localhost:3000
   - **Backend API Docs (Swagger)**: http://localhost:8000/docs

## Local Development (Without Docker)

### Backend
```bash
cd backend
python -m venv .venv
# Windows: .venv\Scripts\activate | Linux/Mac: source .venv/bin/activate
pip install -r requirements.txt
uvicorn app.main:app --reload --port 8000
```
*Note: Without `DATABASE_URL` pointing to PostgreSQL, the backend defaults to a local SQLite database (`rescueai.db`) and auto-seeds demonstration data on startup.*

### Frontend
```bash
cd frontend
npm install
npm run dev
```
Open http://localhost:5173.

## Demo Accounts (Seeded Automatically)

| Role | Email | Password | Permissions |
| --- | --- | --- | --- |
| System Admin | `admin@rescueai.org` | `RescueAdmin!2026` | Full access, user management, settings, approvals |
| Incident Commander | `commander@rescueai.org` | `Commander!2026` | AI Command Center, approvals, emergencies, requests |
| Logistics Officer | `logistics@rescueai.org` | `Logistics!2026` | Inventory, vehicles, routes, requests |
| Operations Viewer | `viewer@rescueai.org` | `Viewer!2026` | Read-only monitoring & analytics |
