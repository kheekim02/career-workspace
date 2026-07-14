"""Socrata SODA API client with pagination and 429 backoff."""

from __future__ import annotations

import logging
import time
from typing import Any, Iterator
from urllib.parse import urlencode

import requests

logger = logging.getLogger(__name__)

DEFAULT_BASE_URL = "https://data.sfgov.org/resource"
MAX_RETRIES = 8
INITIAL_BACKOFF_SEC = 1.0
MAX_BACKOFF_SEC = 60.0


class SocrataClient:
    def __init__(
        self,
        base_url: str = DEFAULT_BASE_URL,
        app_token: str | None = None,
        session: requests.Session | None = None,
    ) -> None:
        self.base_url = base_url.rstrip("/")
        self.session = session or requests.Session()
        self.session.headers.update({"Accept": "application/json"})
        if app_token:
            self.session.headers["X-App-Token"] = app_token

    def fetch_page(
        self,
        dataset_id: str,
        *,
        limit: int = 1000,
        offset: int = 0,
        where: str | None = None,
        order: str | None = None,
        select: str | None = None,
    ) -> list[dict[str, Any]]:
        params: dict[str, Any] = {"$limit": limit, "$offset": offset}
        if where:
            params["$where"] = where
        if order:
            params["$order"] = order
        if select:
            params["$select"] = select

        url = f"{self.base_url}/{dataset_id}.json"
        return self._get_json(url, params)

    def iter_pages(
        self,
        dataset_id: str,
        *,
        page_size: int = 1000,
        where: str | None = None,
        order: str | None = None,
        max_rows: int | None = None,
    ) -> Iterator[list[dict[str, Any]]]:
        offset = 0
        rows_yielded = 0
        while True:
            if max_rows is not None:
                remaining = max_rows - rows_yielded
                if remaining <= 0:
                    return
                limit = min(page_size, remaining)
            else:
                limit = page_size

            page = self.fetch_page(
                dataset_id,
                limit=limit,
                offset=offset,
                where=where,
                order=order,
            )
            if not page:
                return

            yield page
            rows_yielded += len(page)
            offset += len(page)

            if len(page) < limit:
                return

    def _get_json(self, url: str, params: dict[str, Any]) -> list[dict[str, Any]]:
        backoff = INITIAL_BACKOFF_SEC
        last_error: Exception | None = None

        for attempt in range(1, MAX_RETRIES + 1):
            try:
                resp = self.session.get(url, params=params, timeout=60)
                if resp.status_code == 429:
                    retry_after = resp.headers.get("Retry-After")
                    wait = float(retry_after) if retry_after else backoff
                    wait = min(wait, MAX_BACKOFF_SEC)
                    logger.warning(
                        "Socrata 429 on %s (attempt %s/%s); sleeping %.1fs",
                        urlencode(params),
                        attempt,
                        MAX_RETRIES,
                        wait,
                    )
                    time.sleep(wait)
                    backoff = min(backoff * 2, MAX_BACKOFF_SEC)
                    continue

                resp.raise_for_status()
                data = resp.json()
                if not isinstance(data, list):
                    raise ValueError(f"Expected list from SODA, got {type(data)}")
                return data

            except (requests.RequestException, ValueError) as exc:
                last_error = exc
                if attempt == MAX_RETRIES:
                    break
                logger.warning(
                    "Socrata request failed (attempt %s/%s): %s; retry in %.1fs",
                    attempt,
                    MAX_RETRIES,
                    exc,
                    backoff,
                )
                time.sleep(backoff)
                backoff = min(backoff * 2, MAX_BACKOFF_SEC)

        raise RuntimeError(f"Socrata request failed after {MAX_RETRIES} attempts: {last_error}")
