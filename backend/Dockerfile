FROM python:3.11-slim
WORKDIR /app
ENV PIP_DEFAULT_TIMEOUT=1000 PIP_RETRIES=10

# DeepFilterNet calls git when it loads the model
RUN apt-get update && apt-get install -y --no-install-recommends git && rm -rf /var/lib/apt/lists/*

# CPU-only PyTorch: much smaller than the default Linux (GPU) build
RUN pip install --no-cache-dir torch==2.1.2 torchaudio==2.1.2 --index-url https://download.pytorch.org/whl/cpu

COPY requirements-ai.txt .
RUN pip install --no-cache-dir -r requirements-ai.txt fastapi "uvicorn[standard]" python-multipart soundfile

COPY app ./app
EXPOSE 8000
CMD ["uvicorn", "app.main:app", "--host", "0.0.0.0", "--port", "8000"]
