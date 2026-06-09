import os
import textwrap
from io import BytesIO
from typing import Any

from fastapi import APIRouter
from fastapi.responses import JSONResponse
from pydantic import BaseModel
from PIL import Image, ImageDraw, ImageFont
from supabase import create_client, Client

router = APIRouter()

# ── colours ──────────────────────────────────────────────────────────────────
BG         = "#06080C"
ACCENT     = "#00FFB2"
TEXT_MAIN  = "#E0EAF5"
TEXT_MUTED = "#3E5570"

# ── font resolution ───────────────────────────────────────────────────────────
_SERVICE_DIR = os.path.dirname(os.path.dirname(__file__))

_FONT_CANDIDATES = [
    # brand fonts dropped into scraper-service/fonts/
    os.path.join(_SERVICE_DIR, "fonts", "Syne-Bold.ttf"),
    os.path.join(_SERVICE_DIR, "fonts", "SpaceMono-Regular.ttf"),
    # common macOS system fallbacks
    "/System/Library/Fonts/Supplemental/Arial Bold.ttf",
    "/System/Library/Fonts/Supplemental/Arial.ttf",
    "/Library/Fonts/Arial Unicode.ttf",
    # Linux fallback
    "/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf",
    "/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf",
]


def _load_font(size: int) -> ImageFont.FreeTypeFont | ImageFont.ImageFont:
    for path in _FONT_CANDIDATES:
        if os.path.exists(path):
            try:
                return ImageFont.truetype(path, size)
            except Exception:
                continue
    # last resort — PIL bitmap default (no size control)
    return ImageFont.load_default()


# ── Supabase client (lazy singleton) ─────────────────────────────────────────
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


# ── request schema ────────────────────────────────────────────────────────────
class Slide(BaseModel):
    slideNumber: int
    title: str
    body: str


class GenerateRequest(BaseModel):
    slides: list[Slide]
    postId: str


# ── image builder ─────────────────────────────────────────────────────────────
def _render_slide(slide: Slide, total: int) -> BytesIO:
    W, H = 1080, 1080
    img = Image.new("RGB", (W, H), BG)
    draw = ImageDraw.Draw(img, "RGBA")

    # dot grid — 4px circles every 36px at ~4% accent opacity
    dot_color = (0, 255, 178, 10)  # rgba(0,255,178,0.04) → alpha ~10/255
    for gx in range(0, W, 36):
        for gy in range(0, H, 36):
            draw.ellipse([gx - 2, gy - 2, gx + 2, gy + 2], fill=dot_color)

    # slide counter — top-left
    font_counter = _load_font(18)
    counter_text = f"{slide.slideNumber:02d} / {total:02d}"
    draw.text((48, 44), counter_text, font=font_counter, fill=TEXT_MUTED)

    # ANTA watermark — bottom-right
    font_wm = _load_font(16)
    draw.text((1080 - 80, 1080 - 44), "ANTA", font=font_wm, fill=ACCENT)

    # accent line — 3px tall rectangle
    draw.rectangle([48, 200, 168, 203], fill=ACCENT)

    # title — centered, wrapped at 22 chars
    font_title = _load_font(56)
    title_lines = textwrap.wrap(slide.title, width=22)
    y = 240
    for line in title_lines:
        bbox = draw.textbbox((0, 0), line, font=font_title)
        line_w = bbox[2] - bbox[0]
        draw.text(((W - line_w) // 2, y), line, font=font_title, fill=TEXT_MAIN)
        y += (bbox[3] - bbox[1]) + 12  # line height + gap

    # body — centered, wrapped at 36 chars, 40px line spacing
    font_body = _load_font(28)
    body_lines = textwrap.wrap(slide.body, width=36)
    y = 460
    for line in body_lines:
        bbox = draw.textbbox((0, 0), line, font=font_body)
        line_w = bbox[2] - bbox[0]
        draw.text(((W - line_w) // 2, y), line, font=font_body, fill=TEXT_MUTED)
        y += 40

    buf = BytesIO()
    img.save(buf, format="PNG")
    buf.seek(0)
    return buf


# ── endpoint ──────────────────────────────────────────────────────────────────
@router.post("/generate")
def generate_carousel(req: GenerateRequest) -> dict[str, Any]:
    supabase = _get_supabase()
    total = len(req.slides)
    image_urls: list[str] = []
    errors: list[dict[str, Any]] = []

    for slide in req.slides:
        path = f"posts/{req.postId}/slide-{slide.slideNumber}.png"
        try:
            buf = _render_slide(slide, total)

            supabase.storage.from_("carousel-images").upload(
                path,
                buf.read(),
                {"content-type": "image/png", "upsert": "true"},
            )

            public = supabase.storage.from_("carousel-images").get_public_url(path)
            image_urls.append(public)
        except Exception as exc:
            errors.append({"slideNumber": slide.slideNumber, "error": str(exc)})

    if errors:
        return JSONResponse(
            status_code=500,
            content={
                "success": False,
                "imageUrls": image_urls,
                "errors": errors,
            },
        )

    return {"success": True, "imageUrls": image_urls}
