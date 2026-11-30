"""Contracts for the internal widget re-calculation endpoint (Plan 07)."""

from __future__ import annotations

from typing import Any

from pydantic import BaseModel, ConfigDict

from app.schemas.chart import ChartSpec
from app.schemas.profile import DatasetRef
from app.schemas.result import ResultEnvelope


class RecalculateRequest(BaseModel):
    model_config = ConfigDict(extra="ignore")

    dataset_ref: DatasetRef
    # The widget's stored query. It also carries dataset_id, which the engine
    # ignores: the caller already resolved the authoritative dataset reference.
    query_spec: dict[str, Any]


class RecalculateResponse(BaseModel):
    result: ResultEnvelope
    chart_spec: ChartSpec