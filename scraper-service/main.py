import logging
import json
import os
import signal
import sys
from fastapi import FastAPI, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
from dotenv import load_dotenv

load_dotenv()

from routers import carousel, trends, analyzer, linkedin_trends


# ── JSON structured logging ───────────────────────────────────────────────────
class _JSONFormatter(logging.Formatter):
    def format(self, record: logging.LogRecord) -> str:
        return json.dumps({
            "timestamp": self.formatTime(record, "%Y-%m-%dT%H:%M:%S"),
            "level": record.levelname,
            "message": record.getMessage(),
            "module": record.module,
        })

_handler = logging.StreamHandler(sys.stdout)
_handler.setFormatter(_JSONFormatter())
logging.basicConfig(level=logging.INFO, handlers=[_handler], force=True)
logger = logging.getLogger("anta-scraper")


# ── startup env validation ────────────────────────────────────────────────────
_REQUIRED = ["SUPABASE_URL", "SUPABASE_SERVICE_KEY", "SERVICE_SECRET"]
_missing = [v for v in _REQUIRED if not os.getenv(v)]
if _missing:
    logger.error("Missing required env vars: %s", ", ".join(_missing))
    sys.exit(1)

SERVICE_SECRET = os.environ["SERVICE_SECRET"]
PORT = int(os.getenv("PORT", "8001"))
ALLOWED_ORIGINS = [o.strip() for o in os.getenv("ALLOWED_ORIGINS", "http://localhost:3000").split(",")]

app = FastAPI(title="ANTA Scraper Service")

app.add_middleware(
    CORSMiddleware,
    allow_origins=ALLOWED_ORIGINS,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.middleware("http")
async def verify_service_secret(request: Request, call_next):
    if request.method == "POST":
        secret = request.headers.get("x-service-secret", "")
        if secret != SERVICE_SECRET:
            return JSONResponse(status_code=401, content={"detail": "Unauthorized"})
    return await call_next(request)


@app.get("/health")
def health():
    return {"status": "ok", "service": "anta-scraper"}


app.include_router(carousel.router, prefix="/carousel")
app.include_router(trends.router, prefix="/trends")
app.include_router(linkedin_trends.router, prefix="/linkedin-trends")
app.include_router(analyzer.router, prefix="/analyzer")


# ── graceful shutdown ─────────────────────────────────────────────────────────
def _handle_shutdown(sig: int, _frame) -> None:
    logger.info("Received signal %s, shutting down gracefully", sig)
    sys.exit(0)

signal.signal(signal.SIGTERM, _handle_shutdown)
signal.signal(signal.SIGINT, _handle_shutdown)


if __name__ == "__main__":
    import uvicorn
    logger.info("Starting ANTA scraper service on port %s", PORT)
    uvicorn.run("main:app", host="0.0.0.0", port=PORT, reload=False)
