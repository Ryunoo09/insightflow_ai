-- Dashboards and widgets (Plan 07, TASK-702 / TASK-704).
-- Membership is resolved inside each query: dashboards live in a workspace, and
-- a non-member must see the same uniform 404 as a missing row. Routes that carry
-- no workspace_id in the path rely on these joins instead of middleware.

-- name: CreateDashboard :one
INSERT INTO dashboards (workspace_id, title, description, created_by)
SELECT $1, $2, $3, $4
WHERE EXISTS (
    SELECT 1
    FROM workspace_members
    WHERE workspace_members.workspace_id = $1
      AND workspace_members.user_id = $4
)
RETURNING *;

-- name: ListDashboards :many
SELECT d.*
FROM dashboards d
JOIN workspace_members m ON m.workspace_id = d.workspace_id
WHERE d.workspace_id = $1 AND m.user_id = $2
ORDER BY d.updated_at DESC, d.id;

-- name: GetDashboard :one
SELECT d.*
FROM dashboards d
JOIN workspace_members m ON m.workspace_id = d.workspace_id
WHERE d.id = $1 AND m.user_id = $2;

-- name: UpdateDashboardLayout :one
UPDATE dashboards d
SET layout_json = $3, updated_at = now()
FROM workspace_members m
WHERE d.id = $1
  AND m.workspace_id = d.workspace_id
  AND m.user_id = $2
RETURNING d.*;

-- name: CreateDashboardWidget :one
INSERT INTO dashboard_widgets (dashboard_id, title, widget_type, query_spec_json, chart_spec_json)
SELECT $1, $2, $3, $4, $5
WHERE EXISTS (
    SELECT 1
    FROM dashboards d
    JOIN workspace_members m ON m.workspace_id = d.workspace_id
    WHERE d.id = $1 AND m.user_id = $6
)
RETURNING *;

-- name: ListDashboardWidgets :many
SELECT * FROM dashboard_widgets
WHERE dashboard_id = $1
ORDER BY created_at, id;

-- name: GetDashboardWidgetForMember :one
-- Returns the widget plus its dashboard's workspace so rerun can verify the
-- referenced dataset lives in the same tenant and the caller is a member.
SELECT w.*, d.workspace_id
FROM dashboard_widgets w
JOIN dashboards d ON d.id = w.dashboard_id
JOIN workspace_members m ON m.workspace_id = d.workspace_id
WHERE w.id = $1 AND w.dashboard_id = $2 AND m.user_id = $3;

-- name: UpdateDashboardWidgetChart :one
UPDATE dashboard_widgets w
SET chart_spec_json = $3, updated_at = now()
FROM dashboards d
JOIN workspace_members m ON m.workspace_id = d.workspace_id
WHERE w.id = $1
  AND w.dashboard_id = $2
  AND w.dashboard_id = d.id
  AND m.user_id = $4
RETURNING w.*;

-- name: DeleteDashboardWidget :one
DELETE FROM dashboard_widgets w
USING dashboards d, workspace_members m
WHERE w.dashboard_id = d.id
  AND m.workspace_id = d.workspace_id
  AND w.id = $1
  AND w.dashboard_id = $2
  AND m.user_id = $3
RETURNING w.id;