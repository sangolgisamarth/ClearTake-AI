from pathlib import Path
from uuid import uuid4

import soundfile as sf
from fastapi import APIRouter, HTTPException, UploadFile
from fastapi.responses import FileResponse

from app.services.noise_service import clean

router = APIRouter(prefix="/api/audio", tags=["audio"])

UPLOAD_DIR = Path(__file__).resolve().parents[3] / "storage" / "uploads"
ALLOWED = {".wav", ".mp3", ".flac", ".ogg"}
MAX_BYTES = 50 * 1024 * 1024


@router.post("/upload")
def upload(file: UploadFile):
    ext = Path(file.filename or "").suffix.lower()
    if ext not in ALLOWED:
        raise HTTPException(415, "Use a WAV, MP3, FLAC or OGG file.")

    UPLOAD_DIR.mkdir(parents=True, exist_ok=True)
    file_id = uuid4().hex
    path = UPLOAD_DIR / f"{file_id}{ext}"  # never trust the client's filename
    saved = False
    try:
        size = 0
        with path.open("wb") as out:
            while chunk := file.file.read(1024 * 1024):
                size += len(chunk)
                if size > MAX_BYTES:
                    raise HTTPException(413, "File is larger than 50 MB.")
                out.write(chunk)
        try:
            info = sf.info(str(path))
        except RuntimeError:
            raise HTTPException(400, "This file isn't readable audio.")
        if info.frames == 0:
            raise HTTPException(400, "This file contains no audio.")
        saved = True
    finally:
        if not saved:
            path.unlink(missing_ok=True)

    return {
        "id": file_id,
        "name": file.filename,
        "size": size,
        "duration": round(info.duration, 2),
        "sample_rate": info.samplerate,
        "channels": info.channels,
    }


@router.post("/{file_id}/clean")
def clean_audio(file_id: str, limit_db: float | None = None):
    if len(file_id) != 32 or any(c not in "0123456789abcdef" for c in file_id):
        raise HTTPException(404, "File not found.")
    src = next(UPLOAD_DIR.glob(f"{file_id}.*"), None)
    if src is None:
        raise HTTPException(404, "File not found.")
    if sf.info(str(src)).duration > 600:
        raise HTTPException(413, "Noise removal is limited to 10 minutes for now.")
    out_dir = UPLOAD_DIR.parent / "results"
    out_dir.mkdir(parents=True, exist_ok=True)
    dst = out_dir / f"{file_id}.wav"
    clean(src, dst, limit_db)
    return FileResponse(dst, media_type="audio/wav", filename="cleaned.wav")
