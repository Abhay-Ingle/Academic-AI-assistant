"""Private HTTP adapter for the existing Python academic agent."""
import hmac
import os
from typing import Literal

from fastapi import Depends, FastAPI, Header, HTTPException
from pydantic import BaseModel, Field

from agent.factory import create_agent

app = FastAPI(title="Scholar AI service", docs_url=None, redoc_url=None)

PROFILE_FIELDS = {"fullName", "university", "program", "yearOfStudy", "interests"}


class Turn(BaseModel):
    role: Literal["student", "assistant"]
    content: str = Field(min_length=1, max_length=4000)


class ChatRequest(BaseModel):
    user_id: str = Field(min_length=24, max_length=24)
    message: str = Field(min_length=1, max_length=4000)
    history: list[Turn] = Field(default_factory=list, max_length=24)
    profile: dict[str, str] = Field(default_factory=dict)

    class Config:
        extra = "forbid"


def verify_service_token(x_ai_service_token: str | None = Header(default=None)) -> None:
    expected = os.getenv("AI_SERVICE_TOKEN", "")
    if not expected:
        raise HTTPException(status_code=503, detail="AI service authentication is not configured.")
    if not x_ai_service_token or not hmac.compare_digest(x_ai_service_token, expected):
        raise HTTPException(status_code=401, detail="Unauthorized.")


@app.get("/health")
def health() -> dict[str, str]:
    return {"status": "ok"}


@app.post("/chat", dependencies=[Depends(verify_service_token)])
def chat(request: ChatRequest) -> dict:
    if not all(char in "0123456789abcdefABCDEF" for char in request.user_id):
        raise HTTPException(status_code=422, detail="user_id must be a MongoDB ObjectId.")
    try:
        agent = create_agent(user_id=request.user_id)
        agent.memory.set_profile(
            replace=True,
            **{
                key: value.strip()[:200]
                for key, value in request.profile.items()
                if key in PROFILE_FIELDS and value.strip()
            },
        )
        agent.history = [turn.dict() for turn in request.history[-12:]]
        result = agent.run(request.message)
    except ValueError as exc:
        raise HTTPException(status_code=422, detail=str(exc)) from exc
    return {
        "answer": result.answer,
        "blocked": result.blocked,
        "tools_used": result.tools_used,
        "sources": result.sources,
        "files": [os.path.basename(path) for path in result.files],
    }
