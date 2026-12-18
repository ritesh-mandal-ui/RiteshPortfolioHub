from datetime import datetime, timezone
from threading import Lock
from time import monotonic

import httpx
from fastapi import APIRouter, HTTPException

router = APIRouter(prefix="/currency", tags=["Currency"])

CACHE_SECONDS = 3600
FALLBACK_RATE = 1 / 90
_cache_lock = Lock()

_cached_rate: dict | None = None
_cache_time = 0.0


@router.get("/rate")
def get_inr_usd_rate():
    global _cached_rate, _cache_time

    now = monotonic()

    with _cache_lock:
        if _cached_rate and now - _cache_time < CACHE_SECONDS:
            return {**_cached_rate, "cached": True}

        try:
            response = httpx.get(
                "https://api.frankfurter.dev/v2/rate/INR/USD",
                timeout=8.0,
            )
            response.raise_for_status()
            data = response.json()

            rate = float(data["rate"])
            if rate <= 0:
                raise ValueError("Invalid exchange rate")

            result = {
                "base": "INR",
                "quote": "USD",
                "rate": rate,
                "date": data.get("date"),
                "source": "Frankfurter",
                "is_fallback": False,
                "fetched_at": datetime.now(timezone.utc).isoformat(),
            }

            _cached_rate = result
            _cache_time = now

            return {**result, "cached": False}

        except (httpx.HTTPError, ValueError, KeyError, TypeError):
            if _cached_rate:
                return {
                    **_cached_rate,
                    "cached": True,
                    "stale": True,
                }

            return {
                "base": "INR",
                "quote": "USD",
                "rate": FALLBACK_RATE,
                "date": None,
                "source": "Temporary fallback",
                "is_fallback": True,
                "fetched_at": None,
                "cached": False,
            }
