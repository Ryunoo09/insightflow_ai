// Package dashboards owns dashboards, their widgets, and widget re-calculation
// (Plan 07, TASK-702 / TASK-704).
package dashboards

import (
	"context"
	"errors"

	"github.com/google/uuid"
	"github.com/jackc/pgx/v5"

	"insightflow/api/internal/platform/dbgen"
	"insightflow/api/internal/platform/pgconv"
)

// ErrNotFound covers a missing dashboard, widget, dataset, or membership alike
// so callers answer with a uniform 404 and cannot probe other tenants.
var ErrNotFound = errors.New("dashboards: not found")

// ErrInvalidTitle maps to a 422 validation failure.
var ErrInvalidTitle = errors.New("dashboards: invalid title")

// ErrInvalidDescription maps to a 422 validation failure.
var ErrInvalidDescription = errors.New("dashboards: invalid description")

// ErrInvalidLayout maps to a 422 when the layout array is malformed.
var ErrInvalidLayout = errors.New("dashboards: invalid layout")

// ErrInvalidWidget maps to a 422 when a widget payload is malformed.
var ErrInvalidWidget = errors.New("dashboards: invalid widget")

// ErrDatasetNotReady maps to a 409 DASHBOARD_DATASET_NOT_READY: the connected
// dataset version cannot be queried yet.
var ErrDatasetNotReady = errors.New("dashboards: dataset version is not ready")

// ErrEngineUnavailable maps to a 503 when the engine is not wired or down.
var ErrEngineUnavailable = errors.New("dashboards: engine unavailable")

// Repository is the dashboard data-access layer.
type Repository struct {
	db dbgen.DBTX
	q  *dbgen.Queries
}

// NewRepository wraps sqlc queries over any DB handle (pool or transaction).
func NewRepository(db dbgen.DBTX) *Repository { return &Repository{db: db, q: dbgen.New(db)} }

// CreateDashboard inserts a dashboard when the caller belongs to the workspace.
func (r *Repository) CreateDashboard(ctx context.Context, workspaceID, userID uuid.UUID, title, description string) (dbgen.Dashboard, error) {
	row, err := r.q.CreateDashboard(ctx, dbgen.CreateDashboardParams{
		WorkspaceID: pgconv.UUID(workspaceID),
		Title:       title,
		Description: description,
		CreatedBy:   pgconv.UUID(userID),
	})
	if err != nil {
		return dbgen.Dashboard{}, mapNotFound(err)
	}
	return row, nil
}

// ListDashboards returns the dashboards of a workspace the caller belongs to.
func (r *Repository) ListDashboards(ctx context.Context, workspaceID, userID uuid.UUID) ([]dbgen.Dashboard, error) {
	return r.q.ListDashboards(ctx, dbgen.ListDashboardsParams{
		WorkspaceID: pgconv.UUID(workspaceID),
		UserID:      pgconv.UUID(userID),
	})
}

// GetDashboard loads a dashboard the caller is a member of.
func (r *Repository) GetDashboard(ctx context.Context, dashboardID, userID uuid.UUID) (dbgen.Dashboard, error) {
	row, err := r.q.GetDashboard(ctx, dbgen.GetDashboardParams{
		ID:     pgconv.UUID(dashboardID),
		UserID: pgconv.UUID(userID),
	})
	if err != nil {
		return dbgen.Dashboard{}, mapNotFound(err)
	}
	return row, nil
}

// UpdateLayout stores a validated layout array for a dashboard.
func (r *Repository) UpdateLayout(ctx context.Context, dashboardID, userID uuid.UUID, layout []byte) (dbgen.Dashboard, error) {
	row, err := r.q.UpdateDashboardLayout(ctx, dbgen.UpdateDashboardLayoutParams{
		ID:         pgconv.UUID(dashboardID),
		UserID:     pgconv.UUID(userID),
		LayoutJson: layout,
	})
	if err != nil {
		return dbgen.Dashboard{}, mapNotFound(err)
	}
	return row, nil
}

// CreateWidget inserts a widget when the caller belongs to the dashboard.
func (r *Repository) CreateWidget(ctx context.Context, dashboardID, userID uuid.UUID, title, widgetType string, querySpec, chartSpec []byte) (dbgen.DashboardWidget, error) {
	row, err := r.q.CreateDashboardWidget(ctx, dbgen.CreateDashboardWidgetParams{
		DashboardID:   pgconv.UUID(dashboardID),
		Title:         title,
		WidgetType:    widgetType,
		QuerySpecJson: querySpec,
		ChartSpecJson: chartSpec,
		UserID:        pgconv.UUID(userID),
	})
	if err != nil {
		return dbgen.DashboardWidget{}, mapNotFound(err)
	}
	return row, nil
}

// ListWidgets returns every widget of a dashboard (membership checked first).
func (r *Repository) ListWidgets(ctx context.Context, dashboardID uuid.UUID) ([]dbgen.DashboardWidget, error) {
	return r.q.ListDashboardWidgets(ctx, pgconv.UUID(dashboardID))
}

// WidgetForMember loads a widget plus its dashboard's workspace.
func (r *Repository) WidgetForMember(ctx context.Context, dashboardID, widgetID, userID uuid.UUID) (dbgen.GetDashboardWidgetForMemberRow, error) {
	row, err := r.q.GetDashboardWidgetForMember(ctx, dbgen.GetDashboardWidgetForMemberParams{
		ID:          pgconv.UUID(widgetID),
		DashboardID: pgconv.UUID(dashboardID),
		UserID:      pgconv.UUID(userID),
	})
	if err != nil {
		return dbgen.GetDashboardWidgetForMemberRow{}, mapNotFound(err)
	}
	return row, nil
}

// UpdateWidgetChart replaces a widget's chart payload after a rerun.
func (r *Repository) UpdateWidgetChart(ctx context.Context, dashboardID, widgetID, userID uuid.UUID, chartSpec []byte) (dbgen.DashboardWidget, error) {
	row, err := r.q.UpdateDashboardWidgetChart(ctx, dbgen.UpdateDashboardWidgetChartParams{
		ID:            pgconv.UUID(widgetID),
		DashboardID:   pgconv.UUID(dashboardID),
		ChartSpecJson: chartSpec,
		UserID:        pgconv.UUID(userID),
	})
	if err != nil {
		return dbgen.DashboardWidget{}, mapNotFound(err)
	}
	return row, nil
}

// DeleteWidget removes a widget when the caller belongs to the dashboard.
func (r *Repository) DeleteWidget(ctx context.Context, dashboardID, widgetID, userID uuid.UUID) error {
	_, err := r.q.DeleteDashboardWidget(ctx, dbgen.DeleteDashboardWidgetParams{
		ID:          pgconv.UUID(widgetID),
		DashboardID: pgconv.UUID(dashboardID),
		UserID:      pgconv.UUID(userID),
	})
	return mapNotFound(err)
}

// AnalyzableVersion resolves a dataset's current version for a workspace member.
func (r *Repository) AnalyzableVersion(ctx context.Context, datasetID, workspaceID, userID uuid.UUID) (dbgen.GetAnalyzableDatasetVersionRow, error) {
	row, err := r.q.GetAnalyzableDatasetVersion(ctx, dbgen.GetAnalyzableDatasetVersionParams{
		ID:          pgconv.UUID(datasetID),
		UserID:      pgconv.UUID(userID),
		WorkspaceID: pgconv.UUID(workspaceID),
	})
	if err != nil {
		return dbgen.GetAnalyzableDatasetVersionRow{}, mapNotFound(err)
	}
	return row, nil
}

func mapNotFound(err error) error {
	if errors.Is(err, pgx.ErrNoRows) {
		return ErrNotFound
	}
	return err
}
