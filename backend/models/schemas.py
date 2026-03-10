"""Pydantic models for API request/response schemas."""

from pydantic import BaseModel


class SessionCreate(BaseModel):
    user_id: str = "demo_user"


class SessionResponse(BaseModel):
    session_id: str
    user_id: str
    status: str


class ClaimResponse(BaseModel):
    claim_id: str
    policyholder_name: str
    policy_number: str
    loss_type: str
    status: str


class HealthResponse(BaseModel):
    status: str
    version: str
