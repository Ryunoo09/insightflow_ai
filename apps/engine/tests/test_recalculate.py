"""Widget re-calculation endpoint tests (Plan 07 / TASK-704).

A stored query spec is replayed against a real Parquet file, so the assertions
are about the recomputed numbers and the stable error code, not mocks.
"""

from pathlib import Path

import pyarrow as pa
import pyarrow.parquet as pq
from fastapi.testclient import TestClient

from app.config import settings
from app.main import app
from app.storage.resolver import StorageResolver

WS = "11111111-1111-1111-1111-111111111111"
DS = "22222222-2222-2222-2222-222222222222"


def _client(tmp_path: Path, monkeypatch, token: str = "secret") -> TestClient:
    monkeypatch.setattr(settings, "storage_root", str(tmp_path))
    monkeypatch.setattr(settings, "internal_token", token)
    path = StorageResolver(tmp_path).parquet_path(WS, DS, 1)
    path.parent.mkdir(parents=True, exist_ok=True)
    table = pa.table(
        {
            "category": pa.array(["a", "b", "a"], type=pa.string()),
            "amount": pa.array([10.0, 20.0, 30.0], type=pa.float64()),
        }
    )
    pq.write_table(table, path)
    return TestClient(app)


def _body(query_spec: dict) -> dict:
    return {
        "dataset_ref": {"workspace_id": WS, "dataset_id": DS, "version_no": 1},
        "query_spec": query_spec,
    }


def test_recalculate_rejects_missing_token(tmp_path, monkeypatch):
    client = _client(tmp_path, monkeypatch)
    response = client.post(
        "/v1/ai/recalculate",
        json=_body({"tool": "aggregate_metric", "column": "amount", "aggregation": "sum"}),
    )
    assert response.status_code == 401
    assert response.json()["error"]["code"] == "INTERNAL_AUTH_REQUIRED"


def test_recalculate_replays_the_stored_query(tmp_path, monkeypatch):
    client = _client(tmp_path, monkeypatch)
    response = client.post(
        "/v1/ai/recalculate",
        json=_body(
            {
                "tool": "group_by_metric",
                "column": "amount",
                "aggregation": "sum",
                "group_by": "category",
                "dataset_id": DS,
            }
        ),
        headers={"X-Internal-Token": "secret"},
    )

    assert response.status_code == 200, response.text
    body = response.json()
    assert body["result"]["rows"] == [
        {"group": "a", "value": 40.0},
        {"group": "b", "value": 20.0},
    ]
    assert body["chart_spec"]["kind"] == "pie"
    assert body["chart_spec"]["x"] == "group"


def test_recalculate_missing_column_is_structured(tmp_path, monkeypatch):
    client = _client(tmp_path, monkeypatch)
    response = client.post(
        "/v1/ai/recalculate",
        json=_body({"tool": "aggregate_metric", "column": "profit", "aggregation": "sum"}),
        headers={"X-Internal-Token": "secret"},
    )

    assert response.status_code == 409
    assert response.json()["error"]["code"] == "COLUMN_NOT_FOUND_IN_ACTIVE_VERSION"


def test_recalculate_rejects_invalid_query_spec(tmp_path, monkeypatch):
    client = _client(tmp_path, monkeypatch)
    response = client.post(
        "/v1/ai/recalculate",
        json=_body({"tool": "not_a_tool", "column": "amount", "aggregation": "sum"}),
        headers={"X-Internal-Token": "secret"},
    )

    assert response.status_code == 422
    assert response.json()["error"]["code"] == "QUERY_SPEC_INVALID"