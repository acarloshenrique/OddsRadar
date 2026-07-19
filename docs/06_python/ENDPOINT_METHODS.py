from typing import Any


class TxLineEndpointsMixin:
    async def fixtures_snapshot(
        self,
        competition_id: int | None = None,
        start_epoch_day: int | None = None,
    ) -> Any:
        params = {
            k: v for k, v in {
                "competitionId": competition_id,
                "startEpochDay": start_epoch_day,
            }.items() if v is not None
        }
        response = await self.request("GET", "/api/fixtures/snapshot", params=params)
        response.raise_for_status()
        return response.json()

    async def odds_snapshot(self, fixture_id: int, as_of: int | None = None) -> Any:
        params = {"asOf": as_of} if as_of is not None else None
        response = await self.request(
            "GET", f"/api/odds/snapshot/{fixture_id}", params=params
        )
        response.raise_for_status()
        return response.json()

    async def scores_snapshot(self, fixture_id: int, as_of: int | None = None) -> Any:
        params = {"asOf": as_of} if as_of is not None else None
        response = await self.request(
            "GET", f"/api/scores/snapshot/{fixture_id}", params=params
        )
        response.raise_for_status()
        return response.json()

    async def historical_scores(self, fixture_id: int) -> Any:
        response = await self.request(
            "GET", f"/api/scores/historical/{fixture_id}"
        )
        response.raise_for_status()
        return response.json()
