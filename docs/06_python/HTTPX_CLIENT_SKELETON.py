from __future__ import annotations

from dataclasses import dataclass
from typing import Any

import httpx


@dataclass
class AuthState:
    jwt: str | None = None
    api_token: str | None = None


class TxLineClient:
    def __init__(self, origin: str, timeout: float = 30.0) -> None:
        self.origin = origin.rstrip("/")
        self.api_base = f"{self.origin}/api"
        self.auth = AuthState()
        self.http = httpx.AsyncClient(timeout=timeout)

    async def close(self) -> None:
        await self.http.aclose()

    async def start_guest(self) -> str:
        response = await self.http.post(f"{self.origin}/auth/guest/start")
        response.raise_for_status()
        payload = response.json()
        self.auth.jwt = payload["token"]
        return self.auth.jwt

    def protected_headers(self) -> dict[str, str]:
        if not self.auth.jwt or not self.auth.api_token:
            raise RuntimeError("JWT e API token são obrigatórios")
        return {
            "Authorization": f"Bearer {self.auth.jwt}",
            "X-Api-Token": self.auth.api_token,
            "Accept": "application/json",
        }

    async def request(self, method: str, path: str, **kwargs: Any) -> httpx.Response:
        url = path if path.startswith("http") else f"{self.origin}{path}"
        headers = dict(kwargs.pop("headers", {}))
        if path.startswith("/api/") and path != "/api/guest/purchase/quote":
            headers.update(self.protected_headers())
        response = await self.http.request(method, url, headers=headers, **kwargs)
        if response.status_code in (401, 403) and self.auth.api_token:
            await self.start_guest()
            headers.update(self.protected_headers())
            response = await self.http.request(method, url, headers=headers, **kwargs)
        return response
