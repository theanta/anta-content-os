import asyncio
import logging
import os
from datetime import datetime, timezone
from functools import partial
from typing import Any

import requests
from fastapi import APIRouter
from pytrends.request import TrendReq
from supabase import create_client, Client

router = APIRouter()
log = logging.getLogger("anta.trends")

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


# ── helpers ───────────────────────────────────────────────────────────────────
HEADERS = {"User-Agent": "ANTA-InstaOS/1.0 (content research bot)"}

GOOGLE_KEYWORDS = [
    "AI automation",
    "LLM agents",
    "software architecture",
    "API design",
    "machine learning",
]

DEV_TO_TAGS = ["ai", "machinelearning", "architecture", "api"]


def _first_n_words(text: str, n: int) -> list[str]:
    return text.lower().split()[:n]


def _is_duplicate(a: str, b: str, threshold: int = 4, words: int = 6) -> bool:
    wa = set(_first_n_words(a, words))
    wb = set(_first_n_words(b, words))
    return len(wa & wb) >= threshold


def _deduplicate(items: list[dict[str, Any]]) -> list[dict[str, Any]]:
    kept: list[dict[str, Any]] = []
    for candidate in items:
        duplicate = False
        for i, existing in enumerate(kept):
            if _is_duplicate(candidate["title"], existing["title"]):
                if candidate["relevanceScore"] > existing["relevanceScore"]:
                    kept[i] = candidate
                duplicate = True
                break
        if not duplicate:
            kept.append(candidate)
    return kept


# ── scrapers (sync) ───────────────────────────────────────────────────────────
def _fetch_google() -> list[dict[str, Any]]:
    pytrends = TrendReq(hl="en-US", tz=360)
    pytrends.build_payload(GOOGLE_KEYWORDS, timeframe="now 7-d")

    rising: list[dict[str, Any]] = []

    try:
        related = pytrends.related_queries()
        for kw in GOOGLE_KEYWORDS:
            kw_data = related.get(kw, {})
            rising_df = kw_data.get("rising")
            if rising_df is None or rising_df.empty:
                continue
            for _, row in rising_df.iterrows():
                title = str(row.get("query", "")).strip()
                if title:
                    rising.append({
                        "title": title,
                        "source": "google_trends",
                        "relevanceScore": 8,
                    })
    except Exception as exc:
        log.warning("google related_queries failed: %s", exc)

    try:
        iot = pytrends.interest_over_time()
        if not iot.empty and "isPartial" in iot.columns:
            iot = iot.drop(columns=["isPartial"])
        for kw in GOOGLE_KEYWORDS:
            if kw in iot.columns and iot[kw].sum() > 0:
                rising.append({
                    "title": kw,
                    "source": "google_trends",
                    "relevanceScore": 8,
                })
    except Exception as exc:
        log.warning("google interest_over_time failed: %s", exc)

    seen: set[str] = set()
    unique: list[dict[str, Any]] = []
    for item in rising:
        key = item["title"].lower()
        if key not in seen:
            seen.add(key)
            unique.append(item)

    return unique[:15]


def _fetch_hackernews() -> list[dict[str, Any]]:
    results: list[dict[str, Any]] = []
    import time as _time
    week_ago = int(_time.time()) - 7 * 24 * 3600
    try:
        resp = requests.get(
            "https://hn.algolia.com/api/v1/search_by_date?"
            f"tags=story&hitsPerPage=50"
            f"&numericFilters=points%3E50,created_at_i%3E{week_ago}",
            headers=HEADERS,
            timeout=10,
        )
        resp.raise_for_status()
        hits = resp.json().get("hits", [])
        for hit in hits:
            title = (hit.get("title") or "").strip()
            if not title:
                continue
            points = hit.get("points") or 0
            story_id = hit.get("objectID", "")
            results.append({
                "title": title,
                "url": hit.get("url") or f"https://news.ycombinator.com/item?id={story_id}",
                "source": "hackernews",
                "relevanceScore": min(10, points // 100 + 1),
            })
    except Exception as exc:
        log.warning("hackernews algolia fetch failed: %s", exc)

    return results[:15]


def _fetch_devto() -> list[dict[str, Any]]:
    results: list[dict[str, Any]] = []
    seen: set[str] = set()

    for tag in DEV_TO_TAGS:
        try:
            resp = requests.get(
                f"https://dev.to/api/articles?tag={tag}&top=7&per_page=7",
                headers=HEADERS,
                timeout=10,
            )
            resp.raise_for_status()
            for article in resp.json():
                title = article.get("title", "").strip()
                if not title or title.lower() in seen:
                    continue
                seen.add(title.lower())
                reactions = article.get("positive_reactions_count", 0)
                results.append({
                    "title": title,
                    "url": article.get("url", ""),
                    "source": f"devto_{tag}",
                    "relevanceScore": min(10, reactions // 20 + 1),
                })
        except Exception as exc:
            log.warning("dev.to tag=%s failed: %s", tag, exc)

    return results[:15]


# ── endpoints ─────────────────────────────────────────────────────────────────
@router.get("/google")
def get_google_trends() -> list[dict[str, Any]]:
    try:
        return _fetch_google()
    except Exception as exc:
        log.error("google trends error: %s", exc)
        return []


@router.get("/hackernews")
def get_hackernews_trends() -> list[dict[str, Any]]:
    try:
        return _fetch_hackernews()
    except Exception as exc:
        log.error("hackernews trends error: %s", exc)
        return []


@router.get("/devto")
def get_devto_trends() -> list[dict[str, Any]]:
    try:
        return _fetch_devto()
    except Exception as exc:
        log.error("devto trends error: %s", exc)
        return []


@router.get("/all")
async def get_all_trends() -> dict[str, Any]:
    loop = asyncio.get_event_loop()

    google_task = loop.run_in_executor(None, partial(_fetch_google))
    hn_task = loop.run_in_executor(None, partial(_fetch_hackernews))
    devto_task = loop.run_in_executor(None, partial(_fetch_devto))

    results = await asyncio.gather(google_task, hn_task, devto_task, return_exceptions=True)

    google_items: list[dict[str, Any]] = results[0] if not isinstance(results[0], Exception) else []
    hn_items: list[dict[str, Any]] = results[1] if not isinstance(results[1], Exception) else []
    devto_items: list[dict[str, Any]] = results[2] if not isinstance(results[2], Exception) else []

    if isinstance(results[0], Exception):
        log.error("google source failed in /all: %s", results[0])
    if isinstance(results[1], Exception):
        log.error("hackernews source failed in /all: %s", results[1])
    if isinstance(results[2], Exception):
        log.error("devto source failed in /all: %s", results[2])

    merged = google_items + hn_items + devto_items
    deduped = _deduplicate(merged)
    deduped.sort(key=lambda x: x["relevanceScore"], reverse=True)
    top20 = deduped[:20]

    if top20:
        try:
            supabase = _get_supabase()
            fetched_at = datetime.now(timezone.utc).isoformat()
            rows = [
                {
                    "title": item.get("title", ""),
                    "source": item.get("source", ""),
                    "url": item.get("url"),
                    "relevance_score": item.get("relevanceScore", 5),
                    "fetched_at": fetched_at,
                }
                for item in top20
            ]
            supabase.table("trends").insert(rows).execute()
        except Exception as exc:
            log.error("supabase trends insert failed: %s", exc)

    return {
        "success": True,
        "count": len(top20),
        "trends": top20,
    }
