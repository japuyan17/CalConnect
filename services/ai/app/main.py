import hmac
import os

from fastapi import FastAPI, Header, HTTPException

from .schemas import RankRequest, RankResponse
from .scoring import rank

app = FastAPI(title="CalConnect matching service", docs_url=None, redoc_url=None)


def _key() -> str:
    key = os.environ.get("AI_SERVICE_KEY", "")
    if len(key) < 16:
        raise HTTPException(status_code=503, detail="Service key not configured")
    return key


@app.get("/health")
def health() -> dict[str, bool]:
    return {"ok": True}


@app.post("/v1/rank", response_model=RankResponse)
def rank_candidates(
    req: RankRequest, x_service_key: str = Header(default="")
) -> RankResponse:
    if not hmac.compare_digest(x_service_key.encode(), _key().encode()):
        raise HTTPException(status_code=401, detail="Unauthorized")
    return RankResponse(results=rank(req.student, req.candidates, req.limit))
