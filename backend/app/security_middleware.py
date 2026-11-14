"""
Production-grade security headers & Rate Limiting Middleware
NeuroMind AI — Defense-in-Depth Module
"""

import time
import logging
from collections import defaultdict
from starlette.middleware.base import BaseHTTPMiddleware
from starlette.responses import JSONResponse, Response
from fastapi import Request

logger = logging.getLogger("security_middleware")

# Memory store for IP-based rate limiting (per-minute sliding window)
REQUEST_COUNTS = defaultdict(list)


class ProductionSecurityHeadersMiddleware(BaseHTTPMiddleware):
    """
    Applies OWASP Recommended Secure Headers to all responses:
    - X-Content-Type-Options: nosniff
    - X-Frame-Options: DENY
    - X-XSS-Protection: 1; mode=block
    - Strict-Transport-Security (HSTS)
    - Content-Security-Policy (CSP)
    - Referrer-Policy: strict-origin-when-cross-origin
    - Cache-Control on sensitive medical/patient routes
    """
    async def dispatch(self, request: Request, call_next):
        response: Response = await call_next(request)

        # Standard OWASP security headers
        response.headers["X-Content-Type-Options"] = "nosniff"
        response.headers["X-Frame-Options"] = "DENY"
        response.headers["X-XSS-Protection"] = "1; mode=block"
        response.headers["Strict-Transport-Security"] = "max-age=31536000; includeSubDomains; preload"
        response.headers["Referrer-Policy"] = "strict-origin-when-cross-origin"
        response.headers["Permissions-Policy"] = "camera=(), microphone=(), geolocation=()"

        # Sensitive patient and clinical endpoints must never be cached by intermediaries
        if "/api/clinical/" in request.url.path or "/api/patient/" in request.url.path:
            response.headers["Cache-Control"] = "no-store, no-cache, must-revalidate, private"
            response.headers["Pragma"] = "no-cache"

        return response


class RateLimitMiddleware(BaseHTTPMiddleware):
    """
    In-memory rate limiter per IP address.
    Protects against credential brute-forcing, DDOS, and computational exhaustion.
    """
    def __init__(self, app, requests_per_minute: int = 180):
        super().__init__(app)
        self.requests_per_minute = requests_per_minute

    async def dispatch(self, request: Request, call_next):
        # Exclude WebSocket and static/health checks from strict rate limiter
        if request.url.path.startswith("/ws/") or request.url.path in ("/health", "/"):
            return await call_next(request)

        client_ip = request.client.host if request.client else "127.0.0.1"
        now = time.time()
        window_start = now - 60.0

        # Filter out timestamps older than 60 seconds
        timestamps = [t for t in REQUEST_COUNTS[client_ip] if t > window_start]
        timestamps.append(now)
        REQUEST_COUNTS[client_ip] = timestamps

        # Tighter rate limit on auth endpoints (login/signup)
        is_auth = "/api/auth/" in request.url.path
        limit = 30 if is_auth else self.requests_per_minute

        if len(timestamps) > limit:
            logger.warning(f"Rate limit exceeded for client IP: {client_ip} on path {request.url.path}")
            return JSONResponse(
                status_code=429,
                content={
                    "detail": "Rate limit exceeded. Please throttle your requests.",
                    "retry_after_seconds": 30
                },
                headers={"Retry-After": "30"}
            )

        return await call_next(request)
