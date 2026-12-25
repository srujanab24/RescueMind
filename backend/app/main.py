import os
from datetime import datetime, timezone
from fastapi import FastAPI, Depends, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from sqlalchemy.orm import Session
from sqlalchemy import select
from .database import Base, engine, get_db
from .models import Incident, IncidentEvent, Resource
from .schemas import IncidentCreate, IncidentOut, ResourceOut, StatusUpdate
from .services import analyze_report, haversine_km

app = FastAPI(
    title="RescueMind API",
    description="Academic prototype API for human-supervised emergency coordination. No real dispatch integration.",
    version="1.0.0"
)
origins = os.getenv("CORS_ORIGINS", "http://localhost:5173,http://127.0.0.1:5173").split(",")
app.add_middleware(CORSMiddleware, allow_origins=[x.strip() for x in origins], allow_credentials=True, allow_methods=["*"], allow_headers=["*"])

Base.metadata.create_all(bind=engine)

DEMO_RESOURCES = [
    dict(name="Central City Ambulance Unit", type="Ambulance", location="Shivajinagar, Bengaluru", latitude=12.9857, longitude=77.6057, status="Available", capabilities="Basic life support, transport"),
    dict(name="Civic General Hospital", type="Hospital", location="Sampangiram Nagar, Bengaluru", latitude=12.9667, longitude=77.5963, status="Available", capabilities="Emergency, trauma, general medicine"),
    dict(name="South Fire & Rescue Station", type="Fire Station", location="Wilson Garden, Bengaluru", latitude=12.9516, longitude=77.6009, status="Available", capabilities="Fire response, rescue"),
    dict(name="Metro Rescue Ambulance", type="Ambulance", location="Ulsoor, Bengaluru", latitude=12.9817, longitude=77.6205, status="Busy", capabilities="Advanced life support"),
]
DEMO_INCIDENTS = [
    dict(code="RM-26041", title="Vehicle collision near Richmond Road", description="Two vehicles collided. One person may need medical attention.", category="Road Accident", priority="High", status="Assigned", location="Richmond Road, Bengaluru", latitude=12.9668, longitude=77.6068, reporter="Aarav S.", ai_summary="Possible road accident with medical assistance required.", duplicate_count=1),
    dict(code="RM-26040", title="Smoke reported near market street", description="Smoke visible from a small commercial building.", category="Fire", priority="Critical", status="Under Review", location="KR Market, Bengaluru", latitude=12.9634, longitude=77.5765, reporter="Citizen report", ai_summary="Potential structural fire; verify current conditions.", duplicate_count=2),
    dict(code="RM-26039", title="Waterlogging after heavy rain", description="Road is flooded and vehicles are moving slowly.", category="Flood", priority="Medium", status="En Route", location="Koramangala 5th Block, Bengaluru", latitude=12.9345, longitude=77.6113, reporter="Meera K.", ai_summary="Localized waterlogging; assess access and safety.", duplicate_count=0),
    dict(code="RM-26038", title="Medical assistance requested", description="An elderly person has collapsed near the bus stop.", category="Medical Emergency", priority="High", status="Resolved", location="Indiranagar, Bengaluru", latitude=12.9784, longitude=77.6408, reporter="Citizen report", ai_summary="Medical assistance request; operator review required.", duplicate_count=0),
]

def seed(db: Session):
    if db.scalar(select(Incident.id).limit(1)) is None:
        for row in DEMO_INCIDENTS:
            db.add(Incident(**row))
        db.commit()
    if db.scalar(select(Resource.id).limit(1)) is None:
        for row in DEMO_RESOURCES:
            db.add(Resource(**row))
        db.commit()

@app.on_event("startup")
def startup():
    with next(get_db()) as db:
        seed(db)

@app.get("/")
def root():
    return {"name": "RescueMind API", "status": "ok", "mode": "academic-demo", "real_dispatch": False}

@app.get("/health")
def health():
    return {"status": "healthy", "timestamp": datetime.now(timezone.utc).isoformat()}

@app.get("/api/incidents", response_model=list[IncidentOut])
def list_incidents(db: Session = Depends(get_db)):
    return list(db.scalars(select(Incident).order_by(Incident.created_at.desc())).all())

@app.post("/api/incidents", response_model=IncidentOut, status_code=201)
def create_incident(payload: IncidentCreate, db: Session = Depends(get_db)):
    existing = list(db.scalars(select(Incident)).all())
    category, priority, summary, duplicates = analyze_report(payload.title, payload.description, payload.category, existing)
    code = f"RM-{datetime.now(timezone.utc).strftime('%y%m%d%H%M%S')}"
    incident_data = payload.model_dump()
    incident_data["category"] = category
    incident = Incident(**incident_data, code=code, priority=priority, status="New", ai_summary=summary, duplicate_count=len(duplicates))
    db.add(incident)
    db.flush()
    db.add(IncidentEvent(incident_id=incident.id, actor="System (demo)", action="Report submitted", note="AI suggestions generated; operator review required."))
    db.commit()
    db.refresh(incident)
    return incident

@app.patch("/api/incidents/{incident_id}/status", response_model=IncidentOut)
def update_status(incident_id: int, payload: StatusUpdate, db: Session = Depends(get_db)):
    allowed = {"New", "Under Review", "Assigned", "En Route", "Resolved", "Closed"}
    if payload.status not in allowed:
        raise HTTPException(400, "Unsupported status")
    incident = db.get(Incident, incident_id)
    if not incident:
        raise HTTPException(404, "Incident not found")
    previous = incident.status
    incident.status = payload.status
    db.add(IncidentEvent(incident_id=incident.id, actor=payload.actor, action=f"Status changed: {previous} → {payload.status}", note="Demo workflow update; no real team was notified."))
    db.commit()
    db.refresh(incident)
    return incident

@app.get("/api/incidents/{incident_id}/timeline")
def incident_timeline(incident_id: int, db: Session = Depends(get_db)):
    incident = db.get(Incident, incident_id)
    if not incident:
        raise HTTPException(404, "Incident not found")
    return [{"actor":e.actor,"action":e.action,"note":e.note,"created_at":e.created_at} for e in incident.events]

@app.get("/api/resources", response_model=list[ResourceOut])
def list_resources(db: Session = Depends(get_db)):
    return list(db.scalars(select(Resource)).all())

@app.get("/api/resources/nearby")
def nearby_resources(latitude: float, longitude: float, resource_type: str | None = None, db: Session = Depends(get_db)):
    resources = list(db.scalars(select(Resource)).all())
    results = []
    for resource in resources:
        if resource_type and resource.type.lower() != resource_type.lower():
            continue
        item = ResourceOut.model_validate(resource).model_dump()
        item["distance_km"] = haversine_km(latitude, longitude, resource.latitude, resource.longitude)
        results.append(item)
    return sorted(results, key=lambda x: x["distance_km"])

@app.get("/api/metrics")
def metrics(db: Session = Depends(get_db)):
    rows = list(db.scalars(select(Incident)).all())
    return {
        "total": len(rows),
        "active": sum(i.status not in ("Resolved", "Closed") for i in rows),
        "critical": sum(i.priority == "Critical" for i in rows),
        "assigned": sum(i.status in ("Assigned", "En Route") for i in rows),
        "resolved": sum(i.status == "Resolved" for i in rows),
    }
