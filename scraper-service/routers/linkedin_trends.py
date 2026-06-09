import asyncio
import logging
import os
from datetime import datetime, timezone
from functools import partial
from typing import Any

import requests
from fastapi import APIRouter

router = APIRouter()
log = logging.getLogger("anta.linkedin_trends")

HEADERS = {
    "User-Agent": "Mozilla/5.0 (compatible; ANTA-InstaOS/1.0; content research bot)",
    "Accept": "application/json",
}

# ── Medium trending tech stories ─────────────────────────────────────────────
MEDIUM_RSS_TAGS = ["artificial-intelligence", "software-engineering", "technology", "programming"]


def _fetch_medium() -> list[dict[str, Any]]:
    results: list[dict[str, Any]] = []
    seen: set[str] = set()

    for tag in MEDIUM_RSS_TAGS:
        try:
            # Medium's unofficial tag feed via RSS2JSON proxy (public, no auth)
            resp = requests.get(
                f"https://api.rss2json.com/v1/api.json?rss_url=https://medium.com/feed/tag/{tag}",
                headers=HEADERS,
                timeout=10,
            )
            resp.raise_for_status()
            data = resp.json()
            items = data.get("items", [])
            for item in items[:5]:
                title = (item.get("title") or "").strip()
                if not title or title.lower() in seen:
                    continue
                seen.add(title.lower())
                results.append({
                    "title": title,
                    "url": item.get("link", ""),
                    "source": "medium",
                    "relevanceScore": 7,
                })
        except Exception as exc:
            log.warning("medium tag=%s failed: %s", tag, exc)

    return results[:12]


# ── GitHub trending repos (public API) ───────────────────────────────────────
def _fetch_github_trending() -> list[dict[str, Any]]:
    results: list[dict[str, Any]] = []
    try:
        # GitHub search for trending AI/ML repos updated in last 7 days
        resp = requests.get(
            "https://api.github.com/search/repositories"
            "?q=topic:artificial-intelligence+topic:machine-learning+pushed:>2026-06-01"
            "&sort=stars&order=desc&per_page=10",
            headers={**HEADERS, "Accept": "application/vnd.github+json"},
            timeout=10,
        )
        resp.raise_for_status()
        for repo in resp.json().get("items", []):
            name = repo.get("full_name", "")
            description = (repo.get("description") or "").strip()
            stars = repo.get("stargazers_count", 0)
            if not description:
                continue
            results.append({
                "title": f"{name}: {description[:80]}",
                "url": repo.get("html_url", ""),
                "source": "github_trending",
                "relevanceScore": min(10, stars // 500 + 5),
            })
    except Exception as exc:
        log.warning("github trending fetch failed: %s", exc)

    return results[:8]


# ── Product Hunt daily top posts ─────────────────────────────────────────────
def _fetch_producthunt() -> list[dict[str, Any]]:
    results: list[dict[str, Any]] = []
    try:
        resp = requests.get(
            "https://api.producthunt.com/v2/api/graphql",
            headers={
                **HEADERS,
                "Content-Type": "application/json",
                "Authorization": f"Bearer {os.getenv('PRODUCT_HUNT_TOKEN', '')}",
            },
            json={
                "query": """
                  query {
                    posts(first: 10, order: VOTES) {
                      edges {
                        node {
                          name
                          tagline
                          votesCount
                          website
                        }
                      }
                    }
                  }
                """
            },
            timeout=10,
        )
        if resp.status_code == 200:
            edges = resp.json().get("data", {}).get("posts", {}).get("edges", [])
            for edge in edges:
                node = edge.get("node", {})
                tagline = (node.get("tagline") or "").strip()
                name = (node.get("name") or "").strip()
                votes = node.get("votesCount", 0)
                if not tagline:
                    continue
                results.append({
                    "title": f"{name} — {tagline}",
                    "url": node.get("website", ""),
                    "source": "producthunt",
                    "relevanceScore": min(10, votes // 100 + 5),
                })
    except Exception as exc:
        log.warning("producthunt fetch failed: %s", exc)

    return results[:6]


# ── Dev.to professional articles ──────────────────────────────────────────────
LINKEDIN_DEVTO_TAGS = ["career", "productivity", "leadership", "webdev", "ai"]


def _fetch_devto_professional() -> list[dict[str, Any]]:
    results: list[dict[str, Any]] = []
    seen: set[str] = set()

    for tag in LINKEDIN_DEVTO_TAGS:
        try:
            resp = requests.get(
                f"https://dev.to/api/articles?tag={tag}&top=7&per_page=5",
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
                    "relevanceScore": min(10, reactions // 15 + 1),
                })
        except Exception as exc:
            log.warning("devto professional tag=%s failed: %s", tag, exc)

    return results[:10]


# ── deduplication (shared logic) ──────────────────────────────────────────────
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


# ── endpoints ─────────────────────────────────────────────────────────────────
@router.get("/medium")
def get_medium_trends() -> list[dict[str, Any]]:
    try:
        return _fetch_medium()
    except Exception as exc:
        log.error("medium trends error: %s", exc)
        return []


@router.get("/github")
def get_github_trends() -> list[dict[str, Any]]:
    try:
        return _fetch_github_trending()
    except Exception as exc:
        log.error("github trends error: %s", exc)
        return []


@router.get("/all")
async def get_all_linkedin_trends() -> dict[str, Any]:
    loop = asyncio.get_event_loop()

    medium_task = loop.run_in_executor(None, partial(_fetch_medium))
    github_task = loop.run_in_executor(None, partial(_fetch_github_trending))
    devto_task = loop.run_in_executor(None, partial(_fetch_devto_professional))
    ph_task = loop.run_in_executor(None, partial(_fetch_producthunt))

    results = await asyncio.gather(medium_task, github_task, devto_task, ph_task, return_exceptions=True)

    medium_items: list[dict[str, Any]] = results[0] if not isinstance(results[0], Exception) else []
    github_items: list[dict[str, Any]] = results[1] if not isinstance(results[1], Exception) else []
    devto_items: list[dict[str, Any]] = results[2] if not isinstance(results[2], Exception) else []
    ph_items: list[dict[str, Any]] = results[3] if not isinstance(results[3], Exception) else []

    for r, label in zip(results, ["medium", "github", "devto", "producthunt"]):
        if isinstance(r, Exception):
            log.error("%s source failed in linkedin /all: %s", label, r)

    merged = medium_items + github_items + devto_items + ph_items
    deduped = _deduplicate(merged)
    deduped.sort(key=lambda x: x["relevanceScore"], reverse=True)
    top20 = deduped[:20]

    if top20:
        from supabase import create_client
        try:
            supabase = create_client(
                os.getenv("SUPABASE_URL", ""),
                os.getenv("SUPABASE_SERVICE_KEY", ""),
            )
            fetched_at = datetime.now(timezone.utc).isoformat()
            rows = [
                {
                    "title": item.get("title", ""),
                    "source": f"linkedin_{item.get('source', '')}",
                    "url": item.get("url"),
                    "relevance_score": item.get("relevanceScore", 5),
                    "fetched_at": fetched_at,
                }
                for item in top20
            ]
            supabase.table("trends").insert(rows).execute()
        except Exception as exc:
            log.error("supabase linkedin trends insert failed: %s", exc)

    return {
        "success": True,
        "count": len(top20),
        "trends": top20,
    }
