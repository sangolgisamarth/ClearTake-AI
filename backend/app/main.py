from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.api.routes import audio

app = FastAPI(title="ClearTake AI", version="1.0.0")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173"],
    allow_methods=["*"],
    allow_headers=["*"],
)
app.include_router(audio.router)


@app.get("/api/health")
def health():
    return {"status": "healthy", "application": "ClearTake AI", "version": "1.0.0"}
