package dashboards

import (
	"context"
	"encoding/json"
	"errors"
	"net/http"
	"net/http/httptest"
	"os"
	"strings"
	"testing"

	"github.com/gin-gonic/gin"
	"github.com/google/uuid"
	"github.com/jackc/pgx/v5/pgtype"

	"insightflow/api/internal/modules/users"
	"insightflow/api/internal/platform/database"
	"insightflow/api/internal/platform/dbgen"
	"insightflow/api/internal/platform/engineclient"
	"insightflow/api/internal/platform/pgconv"
)

type testEnv struct {
	repo      *Repository
	q         *dbgen.Queries
	wsID      uuid.UUID
	userID    uuid.UUID
	datasetID uuid.UUID
}

func testDeps(t *testing.T) testEnv {
	t.Helper()
	dbURL := os.Getenv("TEST_DATABASE_URL")
	if dbURL == "" {
		t.Skip("TEST_DATABASE_URL not set")
	}
	ctx := context.Background()
	pool, err := database.NewPool(ctx, dbURL)
	if err != nil {
		t.Fatalf("database.NewPool: %v", err)
	}
	t.Cleanup(pool.Close)
	q := dbgen.New(pool)

	user, err := q.CreateUser(ctx, dbgen.CreateUserParams{
		Email:    uuid.NewString() + "@example.com",
		FullName: "Dashboard Tester",
		Status:   "active",
	})
	if err != nil {
		t.Fatalf("create user: %v", err)
	}
	ws, err := q.CreateWorkspace(ctx, dbgen.CreateWorkspaceParams{
		Name:      "Dashboard WS",
		Slug:      "ws-" + uuid.NewString()[:8],
		CreatedBy: user.ID,
	})
	if err != nil {
		t.Fatalf("create workspace: %v", err)
	}
	if _, err := q.AddWorkspaceMember(ctx, dbgen.AddWorkspaceMemberParams{
		WorkspaceID: ws.ID,
		UserID:      user.ID,
		Role:        "owner",
	}); err != nil {
		t.Fatalf("add member: %v", err)
	}

	datasetID := uuid.New()
	if _, err := q.CreateDataset(ctx, dbgen.CreateDatasetParams{
		ID:          pgconv.UUID(datasetID),
		WorkspaceID: ws.ID,
		Name:        "Penjualan",
		Description: "",
		CreatedBy:   user.ID,
	}); err != nil {
		t.Fatalf("create dataset: %v", err)
	}
	version, err := q.CreateDatasetVersion(ctx, dbgen.CreateDatasetVersionParams{
		DatasetID:      pgconv.UUID(datasetID),
		VersionNo:      1,
		FileFormat:     "csv",
		OriginalName:   "penjualan.csv",
		ByteSize:       pgtype.Int8{Int64: 10, Valid: true},
		ChecksumSha256: pgtype.Text{String: "deadbeef", Valid: true},
		SourcePath:     "sources/x/y/1/source.csv",
	})
	if err != nil {
		t.Fatalf("create version: %v", err)
	}
	if _, err := q.MarkDatasetVersionReady(ctx, dbgen.MarkDatasetVersionReadyParams{
		ID:          version.ID,
		RowCount:    pgtype.Int8{Int64: 20, Valid: true},
		ColumnCount: pgtype.Int4{Int32: 1, Valid: true},
		ParquetPath: pgtype.Text{String: "parquet/x/y/1/data.parquet", Valid: true},
	}); err != nil {
		t.Fatalf("mark ready: %v", err)
	}

	return testEnv{
		repo:      NewRepository(pool),
		q:         q,
		wsID:      uuid.UUID(ws.ID.Bytes),
		userID:    uuid.UUID(user.ID.Bytes),
		datasetID: datasetID,
	}
}

func createOtherUser(t *testing.T, q *dbgen.Queries) uuid.UUID {
	t.Helper()
	other, err := q.CreateUser(context.Background(), dbgen.CreateUserParams{
		Email:    uuid.NewString() + "@example.com",
		FullName: "Outsider",
		Status:   "active",
	})
	if err != nil {
		t.Fatalf("create other user: %v", err)
	}
	return uuid.UUID(other.ID.Bytes)
}

func querySpec(datasetID uuid.UUID) json.RawMessage {
	return json.RawMessage(`{"tool":"aggregate_metric","column":"amount","aggregation":"sum","dataset_id":"` + datasetID.String() + `"}`)
}

func TestDashboardCreateListGetAuthorization(t *testing.T) {
	env := testDeps(t)
	svc := NewService(env.repo, nil)
	ctx := context.Background()

	dashboard, err := svc.CreateDashboard(ctx, env.wsID, env.userID, "  Laporan <b>Q1</b>  ", "Deskripsi <script>alert(1)</script>")
	if err != nil {
		t.Fatalf("CreateDashboard: %v", err)
	}
	if dashboard.Title != "Laporan Q1" {
		t.Fatalf("title = %q, want HTML stripped", dashboard.Title)
	}
	if strings.ContainsAny(dashboard.Description, "<>") {
		t.Fatalf("description still has markup: %q", dashboard.Description)
	}

	items, err := svc.ListDashboards(ctx, env.wsID, env.userID)
	if err != nil || len(items) != 1 {
		t.Fatalf("ListDashboards = %d, err %v", len(items), err)
	}

	detail, err := svc.GetDashboard(ctx, dashboard.ID, env.userID)
	if err != nil {
		t.Fatalf("GetDashboard: %v", err)
	}
	if len(detail.Widgets) != 0 {
		t.Fatalf("widgets = %d, want 0", len(detail.Widgets))
	}

	// A non-member cannot create in the workspace, read the dashboard, or list.
	other := createOtherUser(t, env.q)
	if _, err := svc.CreateDashboard(ctx, env.wsID, other, "Palsu", ""); !errors.Is(err, ErrNotFound) {
		t.Fatalf("foreign create err = %v, want ErrNotFound", err)
	}
	if _, err := svc.GetDashboard(ctx, dashboard.ID, other); !errors.Is(err, ErrNotFound) {
		t.Fatalf("foreign get err = %v, want ErrNotFound", err)
	}
	if items, err := svc.ListDashboards(ctx, env.wsID, other); err != nil || len(items) != 0 {
		t.Fatalf("foreign list = %d, err %v, want empty", len(items), err)
	}
	if _, err := svc.AddWidget(ctx, dashboard.ID, other, AddWidgetInput{
		WidgetType:    "chart",
		QuerySpecJSON: querySpec(env.datasetID),
		ChartSpecJSON: json.RawMessage(`{"kind":"bar"}`),
	}); !errors.Is(err, ErrNotFound) {
		t.Fatalf("foreign add widget err = %v, want ErrNotFound", err)
	}
}

func TestLayoutAndWidgetLifecycle(t *testing.T) {
	env := testDeps(t)
	svc := NewService(env.repo, nil)
	ctx := context.Background()

	dashboard, err := svc.CreateDashboard(ctx, env.wsID, env.userID, "Dashboard", "")
	if err != nil {
		t.Fatalf("create: %v", err)
	}
	widget, err := svc.AddWidget(ctx, dashboard.ID, env.userID, AddWidgetInput{
		Title:         "Total penjualan",
		WidgetType:    "chart",
		QuerySpecJSON: querySpec(env.datasetID),
		ChartSpecJSON: json.RawMessage(`{"kind":"bar","x":"group","y":"value"}`),
	})
	if err != nil {
		t.Fatalf("AddWidget: %v", err)
	}

	layout, err := svc.UpdateLayout(ctx, dashboard.ID, env.userID, json.RawMessage(
		`[{"widget_id":"`+widget.ID.String()+`","x":0,"y":0,"w":6,"h":4}]`))
	if err != nil {
		t.Fatalf("UpdateLayout: %v", err)
	}
	if !strings.Contains(string(layout.LayoutJSON), widget.ID.String()) {
		t.Fatalf("layout not stored: %s", layout.LayoutJSON)
	}

	for _, bad := range []string{`{}`, `[{"widget_id":"nope","x":0,"y":0,"w":1,"h":1}]`, `[{"widget_id":"` + widget.ID.String() + `","x":0,"y":0,"w":0,"h":1}]`} {
		if _, err := svc.UpdateLayout(ctx, dashboard.ID, env.userID, json.RawMessage(bad)); !errors.Is(err, ErrInvalidLayout) {
			t.Fatalf("layout %s err = %v, want ErrInvalidLayout", bad, err)
		}
	}

	if err := svc.DeleteWidget(ctx, dashboard.ID, widget.ID, env.userID); err != nil {
		t.Fatalf("DeleteWidget: %v", err)
	}
	detail, err := svc.GetDashboard(ctx, dashboard.ID, env.userID)
	if err != nil || len(detail.Widgets) != 0 {
		t.Fatalf("after delete widgets = %d, err %v", len(detail.Widgets), err)
	}
	if err := svc.DeleteWidget(ctx, dashboard.ID, widget.ID, env.userID); !errors.Is(err, ErrNotFound) {
		t.Fatalf("second delete err = %v, want ErrNotFound", err)
	}
}

func TestAddWidgetRequiresDatasetReference(t *testing.T) {
	env := testDeps(t)
	svc := NewService(env.repo, nil)
	ctx := context.Background()

	dashboard, err := svc.CreateDashboard(ctx, env.wsID, env.userID, "Dashboard", "")
	if err != nil {
		t.Fatalf("create: %v", err)
	}
	if _, err := svc.AddWidget(ctx, dashboard.ID, env.userID, AddWidgetInput{
		WidgetType:    "chart",
		QuerySpecJSON: json.RawMessage(`{"tool":"aggregate_metric"}`),
		ChartSpecJSON: json.RawMessage(`{"kind":"bar"}`),
	}); !errors.Is(err, ErrInvalidWidget) {
		t.Fatalf("missing dataset_id err = %v, want ErrInvalidWidget", err)
	}
}

type fakeEngine struct {
	resp   engineclient.RecalculateResponse
	err    error
	called engineclient.RecalculateRequest
}

func (f *fakeEngine) Recalculate(_ context.Context, _ string, req engineclient.RecalculateRequest) (engineclient.RecalculateResponse, error) {
	f.called = req
	return f.resp, f.err
}

func newWidget(t *testing.T, svc *Service, env testEnv) (uuid.UUID, Widget) {
	t.Helper()
	ctx := context.Background()
	dashboard, err := svc.CreateDashboard(ctx, env.wsID, env.userID, "Rerun", "")
	if err != nil {
		t.Fatalf("create: %v", err)
	}
	widget, err := svc.AddWidget(ctx, dashboard.ID, env.userID, AddWidgetInput{
		Title:         "Total",
		WidgetType:    "chart",
		QuerySpecJSON: querySpec(env.datasetID),
		ChartSpecJSON: json.RawMessage(`{"kind":"bar","x":null,"y":"value","series":["value"]}`),
	})
	if err != nil {
		t.Fatalf("add widget: %v", err)
	}
	return dashboard.ID, widget
}

func TestRerunHappyPathUpdatesChart(t *testing.T) {
	env := testDeps(t)
	engine := &fakeEngine{resp: engineclient.RecalculateResponse{
		ChartSpec: json.RawMessage(`{"kind":"bar","x":"group","y":"value","series":["value"],"title":"Total"}`),
		Result:    json.RawMessage(`{"tool":"aggregate_metric","columns":[{"name":"value","type":"number"}],"rows":[{"value":42}],"row_count":1}`),
	}}
	svc := NewService(env.repo, engine)
	dashboardID, widget := newWidget(t, svc, env)

	result, err := svc.RerunWidget(context.Background(), "req-1", dashboardID, widget.ID, env.userID)
	if err != nil {
		t.Fatalf("RerunWidget: %v", err)
	}
	if result.Warning != "" {
		t.Fatalf("unexpected warning %q", result.Warning)
	}
	if engine.called.DatasetRef.VersionNo != 1 || engine.called.DatasetRef.DatasetID != env.datasetID.String() {
		t.Fatalf("engine ref = %+v", engine.called.DatasetRef)
	}
	if !strings.Contains(string(result.Widget.ChartSpecJSON), `"value":42`) {
		t.Fatalf("stored chart missing fresh result: %s", result.Widget.ChartSpecJSON)
	}
	detail, err := svc.GetDashboard(context.Background(), dashboardID, env.userID)
	if err != nil || len(detail.Widgets) != 1 {
		t.Fatalf("reload widgets = %d, err %v", len(detail.Widgets), err)
	}
	if !strings.Contains(string(detail.Widgets[0].ChartSpecJSON), `"kind":"bar"`) {
		t.Fatalf("persisted chart = %s", detail.Widgets[0].ChartSpecJSON)
	}
}

func TestRerunColumnNotFoundKeepsWidget(t *testing.T) {
	env := testDeps(t)
	engine := &fakeEngine{err: &engineclient.Error{StatusCode: 409, Code: columnNotFoundCode, Message: "kolom hilang"}}
	svc := NewService(env.repo, engine)
	dashboardID, widget := newWidget(t, svc, env)
	before := string(widget.ChartSpecJSON)

	result, err := svc.RerunWidget(context.Background(), "req-2", dashboardID, widget.ID, env.userID)
	if err != nil {
		t.Fatalf("RerunWidget: %v", err)
	}
	if result.Warning != columnNotFoundCode {
		t.Fatalf("warning = %q, want %q", result.Warning, columnNotFoundCode)
	}

	detail, err := svc.GetDashboard(context.Background(), dashboardID, env.userID)
	if err != nil || len(detail.Widgets) != 1 {
		t.Fatalf("reload widgets = %d, err %v", len(detail.Widgets), err)
	}
	if string(detail.Widgets[0].ChartSpecJSON) != before {
		t.Fatalf("widget chart changed on warning: %s -> %s", before, detail.Widgets[0].ChartSpecJSON)
	}
}

func TestRerunRejectsNonMember(t *testing.T) {
	env := testDeps(t)
	svc := NewService(env.repo, &fakeEngine{})
	dashboardID, widget := newWidget(t, svc, env)
	other := createOtherUser(t, env.q)

	if _, err := svc.RerunWidget(context.Background(), "req-3", dashboardID, widget.ID, other); !errors.Is(err, ErrNotFound) {
		t.Fatalf("foreign rerun err = %v, want ErrNotFound", err)
	}
}

func TestGetHandlerReturns404ForForeignDashboard(t *testing.T) {
	env := testDeps(t)
	svc := NewService(env.repo, nil)
	ctx := context.Background()
	dashboard, err := svc.CreateDashboard(ctx, env.wsID, env.userID, "Rahasia", "")
	if err != nil {
		t.Fatalf("create: %v", err)
	}
	other := createOtherUser(t, env.q)

	gin.SetMode(gin.TestMode)
	engine := gin.New()
	handler := NewHandler(svc)
	engine.GET("/dashboards/:id", func(c *gin.Context) {
		c.Set("auth_principal", users.Principal{ID: other})
		handler.Get(c)
	})
	req := httptest.NewRequest(http.MethodGet, "/dashboards/"+dashboard.ID.String(), nil)
	rec := httptest.NewRecorder()
	engine.ServeHTTP(rec, req)
	if rec.Code != http.StatusNotFound {
		t.Fatalf("status = %d, want 404 (body %s)", rec.Code, rec.Body.String())
	}
}
