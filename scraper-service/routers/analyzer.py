import json
import logging
import os
import re
from datetime import datetime, timedelta, timezone
from typing import Any

from fastapi import APIRouter, HTTPException
from groq import AsyncGroq
from pydantic import BaseModel
from supabase import create_client, Client

from routers.trends import get_all_trends
from routers.linkedin_trends import get_all_linkedin_trends

router = APIRouter()
log = logging.getLogger("anta.analyzer")

# ── Supabase lazy singleton ───────────────────────────────────────────────────
_supabase: Client | None = None


def _get_supabase() -> Client:
    global _supabase
    if _supabase is None:
        url = os.getenv("SUPABASE_URL", "")
        key = os.getenv("SUPABASE_SERVICE_KEY", "")
        if not url or not key:
            raise RuntimeError("SUPABASE_URL and SUPABASE_SERVICE_KEY must be set")
        _supabase = create_client(url, key)
    return _supabase


# ── schemas ───────────────────────────────────────────────────────────────────
class TrendItem(BaseModel):
    title: str
    source: str
    relevanceScore: int


class SuggestRequest(BaseModel):
    trends: list[TrendItem]


# ── Groq suggestion logic ─────────────────────────────────────────────────────
_SYSTEM_PROMPT_INSTAGRAM = (
    "You are a content strategist for ANTA — an AI and automation Instagram brand "
    "at anta.build. Audience: developers, architects, tech professionals. "
    "Tone: smart, sharp, forward-thinking. Never corporate or generic."
)

_SYSTEM_PROMPT_LINKEDIN = (
    "You are a LinkedIn content strategist for ANTA — an AI and automation brand "
    "at anta.build. Audience: tech leaders, senior engineers, CTOs, founders. "
    "Tone: authoritative, insightful, thought-provoking. Never corporate or clickbait. "
    "Suggest content angles that establish genuine professional authority."
)

_SYSTEM_PROMPT = _SYSTEM_PROMPT_INSTAGRAM

_STRIP_FENCES = re.compile(r"```(?:json)?\s*(.*?)\s*```", re.DOTALL)


async def _run_suggest(trends: list[TrendItem], platform: str = "instagram") -> list[dict[str, Any]]:
    titles = "\n".join(t.title for t in trends)

    if platform == "linkedin":
        system_prompt = _SYSTEM_PROMPT_LINKEDIN
        user_msg = (
            f"Analyze these trending topics and return 5 LinkedIn content angle suggestions.\n"
            f"Topics:\n{titles}\n\n"
            "Return ONLY valid JSON array of 5 objects with keys: "
            "angle, whyTrending, recommendedPostType (text_post|carousel|article|single), "
            "hookSentence, relevanceScore (1-10)."
        )
    else:
        system_prompt = _SYSTEM_PROMPT_INSTAGRAM
        user_msg = (
            f"Analyze these trending topics and return 5 Instagram content angle suggestions.\n"
            f"Topics:\n{titles}\n\n"
            "Return ONLY valid JSON array of 5 objects with keys: "
            "angle, whyTrending, recommendedPostType (carousel|reel|single), "
            "hookSentence, relevanceScore (1-10)."
        )

    client = AsyncGroq(api_key=os.getenv("GROQ_API_KEY", ""))
    response = await client.chat.completions.create(
        model="llama-3.1-8b-instant",
        messages=[
            {"role": "system", "content": system_prompt},
            {"role": "user", "content": user_msg},
        ],
        temperature=0.7,
        max_tokens=1024,
    )

    raw = response.choices[0].message.content or ""

    # strip markdown fences if present
    match = _STRIP_FENCES.search(raw)
    clean = match.group(1) if match else raw.strip()

    suggestions: list[dict[str, Any]] = json.loads(clean)
    if not isinstance(suggestions, list):
        raise ValueError(f"Expected JSON array, got: {type(suggestions)}")

    return suggestions


# ── endpoints ─────────────────────────────────────────────────────────────────
@router.post("/suggest")
async def suggest(req: SuggestRequest) -> list[dict[str, Any]]:
    if not req.trends:
        raise HTTPException(status_code=422, detail="trends list must not be empty")
    try:
        return await _run_suggest(req.trends)
    except json.JSONDecodeError as exc:
        log.error("groq returned unparseable JSON: %s", exc)
        raise HTTPException(status_code=502, detail="AI response was not valid JSON")
    except Exception as exc:
        log.error("suggest failed: %s", exc)
        raise HTTPException(status_code=502, detail=str(exc))


@router.get("/full-pipeline")
async def full_pipeline() -> dict[str, Any]:
    supabase = _get_supabase()

    # ── 1. check cache ────────────────────────────────────────────────────────
    try:
        cutoff = (datetime.now(timezone.utc) - timedelta(hours=24)).isoformat()
        cached = (
            supabase.table("trends")
            .select("*")
            .eq("source", "ai_suggestion")
            .gte("fetched_at", cutoff)
            .execute()
        )
        if cached.data:
            log.info("returning %d cached ai_suggestion rows", len(cached.data))
            suggestions = [
                {**json.loads(row.get("raw_data") or "{}"), "id": row["id"]}
                for row in cached.data
            ]
            return {"trends": [], "suggestions": suggestions}
    except Exception as exc:
        log.warning("cache check failed, proceeding fresh: %s", exc)

    # ── 2. fetch raw trends ───────────────────────────────────────────────────
    try:
        trends_result = await get_all_trends()
        raw_trends: list[dict[str, Any]] = trends_result.get("trends", [])
    except Exception as exc:
        log.error("trends fetch failed: %s", exc)
        raw_trends = []

    if not raw_trends:
        return {"trends": [], "suggestions": []}

    trend_items = [
        TrendItem(
            title=t.get("title", ""),
            source=t.get("source", ""),
            relevanceScore=int(t.get("relevanceScore", 5)),
        )
        for t in raw_trends
        if t.get("title")
    ]

    # ── 3. generate AI suggestions ────────────────────────────────────────────
    try:
        suggestions = await _run_suggest(trend_items)
    except Exception as exc:
        log.error("groq suggest failed: %s", exc)
        return {"trends": raw_trends, "suggestions": []}

    # ── 4. persist suggestions ────────────────────────────────────────────────
    try:
        fetched_at = datetime.now(timezone.utc).isoformat()
        rows = [
            {
                "title": s.get("angle", ""),
                "source": "ai_suggestion",
                "relevance_score": int(s.get("relevanceScore", 5)),
                "fetched_at": fetched_at,
                "raw_data": json.dumps(s),
            }
            for s in suggestions
        ]
        supabase.table("trends").insert(rows).execute()
    except Exception as exc:
        log.warning("failed to cache suggestions: %s", exc)

    return {"trends": raw_trends, "suggestions": suggestions}


@router.get("/linkedin-pipeline")
async def linkedin_pipeline() -> dict[str, Any]:
    supabase = _get_supabase()

    # ── 1. check cache ────────────────────────────────────────────────────────
    try:
        cutoff = (datetime.now(timezone.utc) - timedelta(hours=24)).isoformat()
        cached = (
            supabase.table("trends")
            .select("*")
            .eq("source", "linkedin_ai_suggestion")
            .gte("fetched_at", cutoff)
            .execute()
        )
        if cached.data:
            log.info("returning %d cached linkedin_ai_suggestion rows", len(cached.data))
            suggestions = [
                {**json.loads(row.get("raw_data") or "{}"), "id": row["id"]}
                for row in cached.data
            ]
            return {"trends": [], "suggestions": suggestions}
    except Exception as exc:
        log.warning("linkedin cache check failed, proceeding fresh: %s", exc)

    # ── 2. fetch LinkedIn-relevant trends ─────────────────────────────────────
    try:
        trends_result = await get_all_linkedin_trends()
        raw_trends: list[dict[str, Any]] = trends_result.get("trends", [])
    except Exception as exc:
        log.error("linkedin trends fetch failed: %s", exc)
        raw_trends = []

    if not raw_trends:
        return {"trends": [], "suggestions": []}

    trend_items = [
        TrendItem(
            title=t.get("title", ""),
            source=t.get("source", ""),
            relevanceScore=int(t.get("relevanceScore", 5)),
        )
        for t in raw_trends
        if t.get("title")
    ]

    # ── 3. generate LinkedIn AI suggestions ───────────────────────────────────
    try:
        suggestions = await _run_suggest(trend_items, platform="linkedin")
    except Exception as exc:
        log.error("groq linkedin suggest failed: %s", exc)
        return {"trends": raw_trends, "suggestions": []}

    # ── 4. persist suggestions ────────────────────────────────────────────────
    try:
        fetched_at = datetime.now(timezone.utc).isoformat()
        rows = [
            {
                "title": s.get("angle", ""),
                "source": "linkedin_ai_suggestion",
                "relevance_score": int(s.get("relevanceScore", 5)),
                "fetched_at": fetched_at,
                "raw_data": json.dumps(s),
            }
            for s in suggestions
        ]
        supabase.table("trends").insert(rows).execute()
    except Exception as exc:
        log.warning("failed to cache linkedin suggestions: %s", exc)

    return {"trends": raw_trends, "suggestions": suggestions}
