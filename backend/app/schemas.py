from datetime import datetime
from pydantic import BaseModel, Field, ConfigDict

class IncidentCreate(BaseModel):
    title: str = Field(min_length=5, max_length=180)
    description: str = Field(min_length=10, max_length=5000)
    category: str
    location: str = Field(min_length=3, max_length=240)
    latitude: float = Field(ge=-90, le=90)
    longitude: float = Field(ge=-180, le=180)
    reporter: str = Field(default="Demo Citizen", max_length=100)

class StatusUpdate(BaseModel):
    status: str
    actor: str = "Operator"

class IncidentOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: int
    code: str
    title: str
    description: str
    category: str
    priority: str
    status: str
    location: str
    latitude: float
    longitude: float
    reporter: str
    ai_summary: str
    duplicate_count: int
    created_at: datetime

class ResourceOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: int
    name: str
    type: str
    location: str
    latitude: float
    longitude: float
    status: str
    capabilities: str
