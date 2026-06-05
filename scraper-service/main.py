import os
from fastapi import FastAPI, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
from dotenv import load_dotenv

load_dotenv()

from routers import carousel, trends, analyzer

SERVICE_SECRET = os.getenv("SERVICE_SECRET", "")
PORT = int(os.getenv("PORT", 8001))

app = FastAPI(title="ANTA Scraper Service")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:3000"],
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
app.include_router(analyzer.router, prefix="/analyzer")


if __name__ == "__main__":
    import uvicorn
    uvicorn.run("main:app", host="0.0.0.0", port=PORT, reload=True)
