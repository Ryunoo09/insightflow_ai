"""Internal widget re-calculation endpoint (Go -> Engine IPC, Plan 07).

A saved dashboard widget stores the deterministic tool call that produced it.
Re-running pipes that same plan back through the allowlisted DuckDB tools against
the dataset's current Parquet, so old widgets stay live without an LLM call.
"""

from __future__ import annotations

from typing import Any

from fastapi import APIRouter, Depends
from pydantic import ValidationError

from app.api.v1.datasets import require_internal_token
from app.config import settings
from app.data_engine.errors import DatasetError
from app.orchestration.plan_validator import ColumnInfo, PlanError, PlanValidator
from app.orchestration.visualization_rules import choose_chart
from app.schemas.plan import AnalysisPlan
from app.schemas.recalculate import RecalculateRequest, RecalculateResponse
from app.storage.resolver import StorageResolver
from app.tools.registry import ToolRegistry, parquet_schema

router = APIRouter()

_PLAN_FIELDS = frozenset(AnalysisPlan.model_fields)
_COLUMN_NOT_FOUND = "COLUMN_NOT_FOUND_IN_ACTIVE_VERSION"


def build_plan(query_spec: dict[str, Any]) -> AnalysisPlan:
    """Project the stored spec onto the plan contract, ignoring dataset_id."""
    payload = {key: value for key, value in query_spec.items() if key in _PLAN_FIELDS}
    try:
        return AnalysisPlan.model_validate(payload)
    except ValidationError as exc:
        errors = [
            {"field": ".".join(str(part) for part in error["loc"]), "issue": error["msg"]}
            for error in exc.errors()
        ]
        raise DatasetError(
            "QUERY_SPEC_INVALID",
            "query_spec widget tidak valid.",
            details={"errors": errors},
        ) from exc


def _column_not_found(message: str) -> DatasetError:
    return DatasetError(
        _COLUMN_NOT_FOUND,
        message,
        http_status=409,
        details={"code": _COLUMN_NOT_FOUND},
    )


@router.post("/ai/recalculate", response_model=RecalculateResponse)
def recalculate(req: RecalculateRequest, _: None = Depends(require_internal_token)) -> RecalculateResponse:
    resolver = StorageResolver(settings.storage_root)
    ref = req.dataset_ref
    parquet_path = resolver.parquet_path(ref.workspace_id, ref.dataset_id, ref.version_no)

    plan = build_plan(req.query_spec)
    schema = parquet_schema(parquet_path)

    validator = PlanValidator([ColumnInfo(name=name, type=kind) for name, kind in schema.items()])
    try:
        validator.validate(plan)
    except PlanError as exc:
        # A column the old widget depended on is gone from the active version:
        # report a stable code so Go can warn without erasing the widget.
        if exc.code == "PLAN_UNKNOWN_COLUMN":
            raise _column_not_found(exc.message) from exc
        raise

    envelope = ToolRegistry().execute(plan, parquet_path)
    return RecalculateResponse(result=envelope, chart_spec=choose_chart(envelope))