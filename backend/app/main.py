import json
import os
from contextlib import asynccontextmanager

from dotenv import load_dotenv
from fastapi import Depends, FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field
from sqlalchemy.orm import Session

from .auth import get_current_user
from .db import NoteSet, get_db, init_db
from .llm import generate_study_set

load_dotenv()


@asynccontextmanager
async def lifespan(app: FastAPI):
    init_db()          # runs once, before the first request
    yield
    # anything after yield runs on shutdown


app = FastAPI(title="Notes to Quiz API", lifespan=lifespan)

origins = [
    o.strip()
    for o in os.getenv("ALLOWED_ORIGINS", "http://localhost:5173").split(",")
    if o.strip()
]

app.add_middleware(
    CORSMiddleware,
    allow_origins=origins,
    allow_credentials=False,
    allow_methods=["*"],
    allow_headers=["*"],   # includes Authorization
)


class GenerateRequest(BaseModel):
    text: str = Field(min_length=100, max_length=8000)


@app.get("/api/health")
def health():
    return {"status": "ok"}


@app.post("/api/generate")
def generate(
    payload: GenerateRequest,
    db: Session = Depends(get_db),
    user_id: str = Depends(get_current_user),
):
    try:
        study_set = generate_study_set(payload.text)
    except Exception as exc:
        raise HTTPException(
            status_code=502,
            detail=f"The model could not produce a usable quiz. {exc}",
        )

    questions = [q.model_dump() for q in study_set.questions]

    row = NoteSet(
        user_id=user_id,
        source_text=payload.text,
        summary=study_set.summary,
        questions_json=json.dumps(questions),
    )
    db.add(row)
    db.commit()
    db.refresh(row)

    return {
        "id": row.id,
        "summary": row.summary,
        "questions": questions,
        "created_at": row.created_at,
    }


@app.get("/api/history")
def history(
    db: Session = Depends(get_db),
    user_id: str = Depends(get_current_user),
):
    rows = (
        db.query(NoteSet)
        .filter(NoteSet.user_id == user_id)
        .order_by(NoteSet.created_at.desc())
        .limit(20)
        .all()
    )

    return {
        "items": [
            {
                "id": r.id,
                "summary": r.summary,
                "questions": json.loads(r.questions_json),
                "created_at": r.created_at,
            }
            for r in rows
        ]
    }