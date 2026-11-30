package dashboards

import (
	"context"
	"encoding/json"
	"errors"
	"regexp"
	"strings"
	"time"
	"unicode/utf8"

	"github.com/google/uuid"

	"insightflow/api/internal/platform/dbgen"
	"insightflow/api/internal/platform/engineclient"
)

const (
	maxTitleLength       = 200
	maxDescriptionLength = 2000
	maxWidgetTypeLength  = 50
	// maxLayoutItems bounds the persisted grid so a client cannot store an
	// unbounded blob.
	maxLayoutItems = 500

	// columnNotFoundCode is returned by the engine when the active dataset
	// version no longer has a column the stored query needs. The widget keeps
	// its last known-good chart payload.
	columnNotFoundCode = "COLUMN_NOT_FOUND_IN_ACTIVE_VERSION"
)

// ErrEngineFailed maps to a 502: the engine rejected or failed the rerun.
var ErrEngineFailed = errors.New("dashboards: engine rerun failed")

// Dashboard is the API projection of a dashboard.
type Dashboard struct {
	ID          uuid.UUID
	WorkspaceID uuid.UUID
	Title       string
	Description string
	LayoutJSON  json.RawMessage
	CreatedBy   uuid.UUID
	CreatedAt   time.Time
	UpdatedAt   time.Time
}

// Widget is one saved visualization on a dashboard.
type Widget struct {
	ID            uuid.UUID
	DashboardID   uuid.UUID
	Title         string
	WidgetType    string
	QuerySpecJSON json.RawMessage
	ChartSpecJSON json.RawMessage
	CreatedAt     time.Time
	UpdatedAt     time.Time
}

// DashboardDetail is a dashboard with its widgets.
type DashboardDetail struct {
	Dashboard Dashboard
	Widgets   []Widget
}

// AddWidgetInput is the client-supplied widget payload.
type AddWidgetInput struct {
	Title         string
	WidgetType    string
	QuerySpecJSON json.RawMessage
	ChartSpecJSON json.RawMessage
}

// RerunResult is the outcome of a widget re-calculation. A non-empty Warning
// means the widget was left untouched (e.g. a column disappeared upstream).
type RerunResult struct {
	Widget  Widget
	Result  json.RawMessage
	Warning string
}

// Recalculator is the engine call used by rerun.
type Recalculator interface {
	Recalculate(ctx context.Context, requestID string, req engineclient.RecalculateRequest) (engineclient.RecalculateResponse, error)
}

// Service implements dashboard use cases.
type Service struct {
	repo   *Repository
	engine Recalculator
}

// NewService builds the dashboard service. engine may be nil when rerun is not
// wired; RerunWidget then fails closed with ErrEngineUnavailable.
func NewService(repo *Repository, engine Recalculator) *Service {
	return &Service{repo: repo, engine: engine}
}

// CreateDashboard creates a dashboard in a workspace the caller belongs to.
func (s *Service) CreateDashboard(ctx context.Context, workspaceID, userID uuid.UUID, title, description string) (Dashboard, error) {
	title, err := sanitizeText(title, maxTitleLength)
	if err != nil || title == "" {
		return Dashboard{}, ErrInvalidTitle
	}
	description, err = sanitizeText(description, maxDescriptionLength)
	if err != nil {
		return Dashboard{}, ErrInvalidDescription
	}
	row, err := s.repo.CreateDashboard(ctx, workspaceID, userID, title, description)
	if err != nil {
		return Dashboard{}, err
	}
	return toDashboard(row), nil
}

// ListDashboards returns the dashboards of a workspace the caller belongs to.
func (s *Service) ListDashboards(ctx context.Context, workspaceID, userID uuid.UUID) ([]Dashboard, error) {
	rows, err := s.repo.ListDashboards(ctx, workspaceID, userID)
	if err != nil {
		return nil, err
	}
	out := make([]Dashboard, 0, len(rows))
	for _, row := range rows {
		out = append(out, toDashboard(row))
	}
	return out, nil
}

// GetDashboard returns a dashboard together with its widgets.
func (s *Service) GetDashboard(ctx context.Context, dashboardID, userID uuid.UUID) (DashboardDetail, error) {
	row, err := s.repo.GetDashboard(ctx, dashboardID, userID)
	if err != nil {
		return DashboardDetail{}, err
	}
	widgets, err := s.repo.ListWidgets(ctx, dashboardID)
	if err != nil {
		return DashboardDetail{}, err
	}
	out := make([]Widget, 0, len(widgets))
	for _, widget := range widgets {
		out = append(out, toWidget(widget))
	}
	return DashboardDetail{Dashboard: toDashboard(row), Widgets: out}, nil
}

// UpdateLayout validates and stores a dashboard grid layout.
func (s *Service) UpdateLayout(ctx context.Context, dashboardID, userID uuid.UUID, raw json.RawMessage) (Dashboard, error) {
	layout, err := normalizeLayout(raw)
	if err != nil {
		return Dashboard{}, err
	}
	row, err := s.repo.UpdateLayout(ctx, dashboardID, userID, layout)
	if err != nil {
		return Dashboard{}, err
	}
	return toDashboard(row), nil
}

// AddWidget stores a validated widget on a dashboard.
func (s *Service) AddWidget(ctx context.Context, dashboardID, userID uuid.UUID, in AddWidgetInput) (Widget, error) {
	title, err := sanitizeText(in.Title, maxTitleLength)
	if err != nil {
		return Widget{}, ErrInvalidTitle
	}
	if title == "" {
		title = "Widget"
	}
	widgetType, err := sanitizeText(in.WidgetType, maxWidgetTypeLength)
	if err != nil || widgetType == "" {
		return Widget{}, ErrInvalidWidget
	}
	querySpec, err := normalizeObject(in.QuerySpecJSON)
	if err != nil {
		return Widget{}, ErrInvalidWidget
	}
	// The stored query must carry its dataset so rerun can resolve the active
	// version server-side instead of trusting a client-supplied reference.
	if _, err := datasetIDFromQuerySpec(querySpec); err != nil {
		return Widget{}, ErrInvalidWidget
	}
	chartSpec, err := normalizeObject(in.ChartSpecJSON)
	if err != nil {
		return Widget{}, ErrInvalidWidget
	}
	row, err := s.repo.CreateWidget(ctx, dashboardID, userID, title, widgetType, querySpec, chartSpec)
	if err != nil {
		return Widget{}, err
	}
	return toWidget(row), nil
}

// DeleteWidget removes a widget from a dashboard.
func (s *Service) DeleteWidget(ctx context.Context, dashboardID, widgetID, userID uuid.UUID) error {
	return s.repo.DeleteWidget(ctx, dashboardID, widgetID, userID)
}

// RerunWidget recomputes a widget against its dataset's current active version.
// The query comes from storage; the client never supplies a query string.
func (s *Service) RerunWidget(ctx context.Context, requestID string, dashboardID, widgetID, userID uuid.UUID) (RerunResult, error) {
	widget, err := s.repo.WidgetForMember(ctx, dashboardID, widgetID, userID)
	if err != nil {
		return RerunResult{}, err
	}
	workspaceID := uuid.UUID(widget.WorkspaceID.Bytes)

	datasetID, err := datasetIDFromQuerySpec(widget.QuerySpecJson)
	if err != nil {
		return RerunResult{}, ErrInvalidWidget
	}
	version, err := s.repo.AnalyzableVersion(ctx, datasetID, workspaceID, userID)
	if err != nil {
		return RerunResult{}, err
	}
	if version.Status != "ready" {
		return RerunResult{}, ErrDatasetNotReady
	}
	if s.engine == nil {
		return RerunResult{}, ErrEngineUnavailable
	}

	resp, err := s.engine.Recalculate(ctx, requestID, engineclient.RecalculateRequest{
		DatasetRef: engineclient.DatasetRef{
			WorkspaceID: workspaceID.String(),
			DatasetID:   datasetID.String(),
			VersionNo:   version.VersionNo,
		},
		QuerySpec: widget.QuerySpecJson,
	})
	if err != nil {
		var engineErr *engineclient.Error
		if errors.As(err, &engineErr) && engineErr.Code == columnNotFoundCode {
			// Keep the last known-good widget payload: a schema change upstream
			// must not erase what the user already saw.
			return RerunResult{Widget: toWidgetRow(widget), Warning: columnNotFoundCode}, nil
		}
		if engineclient.Retryable(err) {
			return RerunResult{}, ErrEngineUnavailable
		}
		return RerunResult{}, ErrEngineFailed
	}

	stored, err := json.Marshal(widgetChartDocument{ChartSpec: resp.ChartSpec, Result: resp.Result})
	if err != nil {
		return RerunResult{}, ErrEngineFailed
	}
	updated, err := s.repo.UpdateWidgetChart(ctx, dashboardID, widgetID, userID, stored)
	if err != nil {
		return RerunResult{}, err
	}
	return RerunResult{Widget: toWidget(updated), Result: resp.Result}, nil
}

// widgetChartDocument is what rerun persists in chart_spec_json. A widget has
// no result column, so the fresh chart and its data are stored together.
type widgetChartDocument struct {
	ChartSpec json.RawMessage `json:"chart_spec"`
	Result    json.RawMessage `json:"result"`
}

var htmlTag = regexp.MustCompile(`<[^>]*>`)

// sanitizeText strips HTML tags and angle brackets so stored text cannot carry
// markup, then bounds its length.
func sanitizeText(s string, max int) (string, error) {
	s = htmlTag.ReplaceAllString(s, "")
	s = strings.ReplaceAll(s, "<", "")
	s = strings.ReplaceAll(s, ">", "")
	s = strings.ReplaceAll(s, "\x00", "")
	s = strings.TrimSpace(s)
	if utf8.RuneCountInString(s) > max {
		return "", errors.New("dashboards: text too long")
	}
	return s, nil
}

func normalizeObject(raw json.RawMessage) (json.RawMessage, error) {
	var obj map[string]json.RawMessage
	if err := json.Unmarshal(raw, &obj); err != nil || obj == nil {
		return nil, ErrInvalidWidget
	}
	return json.Marshal(obj)
}

// datasetIDFromQuerySpec reads dataset_id from the stored query spec.
func datasetIDFromQuerySpec(raw json.RawMessage) (uuid.UUID, error) {
	var obj map[string]json.RawMessage
	if err := json.Unmarshal(raw, &obj); err != nil {
		return uuid.Nil, ErrInvalidWidget
	}
	value, ok := obj["dataset_id"]
	if !ok {
		return uuid.Nil, ErrInvalidWidget
	}
	var s string
	if err := json.Unmarshal(value, &s); err != nil {
		return uuid.Nil, ErrInvalidWidget
	}
	id, err := uuid.Parse(s)
	if err != nil {
		return uuid.Nil, ErrInvalidWidget
	}
	return id, nil
}

type layoutItem struct {
	WidgetID string `json:"widget_id"`
	X        int    `json:"x"`
	Y        int    `json:"y"`
	W        int    `json:"w"`
	H        int    `json:"h"`
}

// normalizeLayout enforces the persisted {widget_id,x,y,w,h} array shape.
func normalizeLayout(raw json.RawMessage) ([]byte, error) {
	trimmed := strings.TrimSpace(string(raw))
	if trimmed == "" || trimmed[0] != '[' {
		return nil, ErrInvalidLayout
	}
	var items []layoutItem
	if err := json.Unmarshal(raw, &items); err != nil {
		return nil, ErrInvalidLayout
	}
	if len(items) > maxLayoutItems {
		return nil, ErrInvalidLayout
	}
	for _, item := range items {
		if _, err := uuid.Parse(item.WidgetID); err != nil {
			return nil, ErrInvalidLayout
		}
		if item.X < 0 || item.Y < 0 || item.W <= 0 || item.H <= 0 {
			return nil, ErrInvalidLayout
		}
	}
	// Re-marshal the known fields only, so arbitrary keys are dropped.
	return json.Marshal(items)
}

func toDashboard(row dbgen.Dashboard) Dashboard {
	layout := json.RawMessage(row.LayoutJson)
	if len(layout) == 0 {
		layout = json.RawMessage("[]")
	}
	return Dashboard{
		ID:          uuid.UUID(row.ID.Bytes),
		WorkspaceID: uuid.UUID(row.WorkspaceID.Bytes),
		Title:       row.Title,
		Description: row.Description,
		LayoutJSON:  layout,
		CreatedBy:   uuid.UUID(row.CreatedBy.Bytes),
		CreatedAt:   row.CreatedAt.Time,
		UpdatedAt:   row.UpdatedAt.Time,
	}
}

func toWidget(row dbgen.DashboardWidget) Widget {
	return Widget{
		ID:            uuid.UUID(row.ID.Bytes),
		DashboardID:   uuid.UUID(row.DashboardID.Bytes),
		Title:         row.Title,
		WidgetType:    row.WidgetType,
		QuerySpecJSON: json.RawMessage(row.QuerySpecJson),
		ChartSpecJSON: json.RawMessage(row.ChartSpecJson),
		CreatedAt:     row.CreatedAt.Time,
		UpdatedAt:     row.UpdatedAt.Time,
	}
}

func toWidgetRow(row dbgen.GetDashboardWidgetForMemberRow) Widget {
	return Widget{
		ID:            uuid.UUID(row.ID.Bytes),
		DashboardID:   uuid.UUID(row.DashboardID.Bytes),
		Title:         row.Title,
		WidgetType:    row.WidgetType,
		QuerySpecJSON: json.RawMessage(row.QuerySpecJson),
		ChartSpecJSON: json.RawMessage(row.ChartSpecJson),
		CreatedAt:     row.CreatedAt.Time,
		UpdatedAt:     row.UpdatedAt.Time,
	}
}
