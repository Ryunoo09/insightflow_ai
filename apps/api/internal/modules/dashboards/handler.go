package dashboards

import (
	"encoding/json"
	"errors"
	"net/http"
	"time"

	"github.com/gin-gonic/gin"
	"github.com/google/uuid"

	"insightflow/api/internal/middleware"
	"insightflow/api/internal/platform/httpx"
)

// Handler exposes the dashboard HTTP endpoints.
type Handler struct {
	svc *Service
}

// NewHandler builds the dashboard handler.
func NewHandler(svc *Service) *Handler { return &Handler{svc: svc} }

type createDashboardRequest struct {
	WorkspaceID string `json:"workspace_id" binding:"required,uuid"`
	Title       string `json:"title" binding:"required,max=200"`
	Description string `json:"description" binding:"max=2000"`
}

type updateLayoutRequest struct {
	LayoutJSON json.RawMessage `json:"layout_json" binding:"required"`
}

type addWidgetRequest struct {
	Title         string          `json:"title" binding:"max=200"`
	WidgetType    string          `json:"widget_type" binding:"required,max=50"`
	QuerySpecJSON json.RawMessage `json:"query_spec_json" binding:"required"`
	ChartSpecJSON json.RawMessage `json:"chart_spec_json" binding:"required"`
}

// Create handles POST /dashboards. The workspace comes from the body, so
// membership is enforced by the insert query itself.
func (h *Handler) Create(c *gin.Context) {
	principal, ok := middleware.PrincipalFrom(c)
	if !ok {
		writeUnauthorized(c)
		return
	}
	var req createDashboardRequest
	if err := c.ShouldBindJSON(&req); err != nil {
		httpx.WriteBindError(c, err)
		return
	}
	workspaceID, err := uuid.Parse(req.WorkspaceID)
	if err != nil {
		httpx.ValidationFailed(c, httpx.ValidationDetails{Field: "workspace_id", Issue: "uuid"})
		return
	}
	dashboard, err := h.svc.CreateDashboard(c.Request.Context(), workspaceID, principal.ID, req.Title, req.Description)
	if err != nil {
		writeDashboardError(c, err)
		return
	}
	c.JSON(http.StatusCreated, dashboardBody(dashboard))
}

// List handles GET /dashboards?workspace_id=...
func (h *Handler) List(c *gin.Context) {
	principal, ok := middleware.PrincipalFrom(c)
	if !ok {
		writeUnauthorized(c)
		return
	}
	workspaceID, err := uuid.Parse(c.Query("workspace_id"))
	if err != nil {
		httpx.ValidationFailed(c, httpx.ValidationDetails{Field: "workspace_id", Issue: "uuid"})
		return
	}
	items, err := h.svc.ListDashboards(c.Request.Context(), workspaceID, principal.ID)
	if err != nil {
		writeDashboardError(c, err)
		return
	}
	data := make([]gin.H, 0, len(items))
	for _, item := range items {
		data = append(data, dashboardBody(item))
	}
	c.JSON(http.StatusOK, gin.H{"data": data, "meta": gin.H{"total": len(data)}})
}

// Get handles GET /dashboards/:id with the widgets included.
func (h *Handler) Get(c *gin.Context) {
	principal, ok := middleware.PrincipalFrom(c)
	if !ok {
		writeUnauthorized(c)
		return
	}
	dashboardID, err := uuid.Parse(c.Param("id"))
	if err != nil {
		writeNotFound(c)
		return
	}
	detail, err := h.svc.GetDashboard(c.Request.Context(), dashboardID, principal.ID)
	if err != nil {
		writeDashboardError(c, err)
		return
	}
	widgets := make([]gin.H, 0, len(detail.Widgets))
	for _, widget := range detail.Widgets {
		widgets = append(widgets, widgetBody(widget))
	}
	body := dashboardBody(detail.Dashboard)
	body["widgets"] = widgets
	c.JSON(http.StatusOK, body)
}

// UpdateLayout handles PUT /dashboards/:id/layout.
func (h *Handler) UpdateLayout(c *gin.Context) {
	principal, ok := middleware.PrincipalFrom(c)
	if !ok {
		writeUnauthorized(c)
		return
	}
	dashboardID, err := uuid.Parse(c.Param("id"))
	if err != nil {
		writeNotFound(c)
		return
	}
	var req updateLayoutRequest
	if err := c.ShouldBindJSON(&req); err != nil {
		httpx.WriteBindError(c, err)
		return
	}
	dashboard, err := h.svc.UpdateLayout(c.Request.Context(), dashboardID, principal.ID, req.LayoutJSON)
	if err != nil {
		writeDashboardError(c, err)
		return
	}
	c.JSON(http.StatusOK, dashboardBody(dashboard))
}

// AddWidget handles POST /dashboards/:id/widgets.
func (h *Handler) AddWidget(c *gin.Context) {
	principal, ok := middleware.PrincipalFrom(c)
	if !ok {
		writeUnauthorized(c)
		return
	}
	dashboardID, err := uuid.Parse(c.Param("id"))
	if err != nil {
		writeNotFound(c)
		return
	}
	var req addWidgetRequest
	if err := c.ShouldBindJSON(&req); err != nil {
		httpx.WriteBindError(c, err)
		return
	}
	widget, err := h.svc.AddWidget(c.Request.Context(), dashboardID, principal.ID, AddWidgetInput{
		Title:         req.Title,
		WidgetType:    req.WidgetType,
		QuerySpecJSON: req.QuerySpecJSON,
		ChartSpecJSON: req.ChartSpecJSON,
	})
	if err != nil {
		writeDashboardError(c, err)
		return
	}
	c.JSON(http.StatusCreated, widgetBody(widget))
}

// DeleteWidget handles DELETE /dashboards/:id/widgets/:widget_id.
func (h *Handler) DeleteWidget(c *gin.Context) {
	principal, ok := middleware.PrincipalFrom(c)
	if !ok {
		writeUnauthorized(c)
		return
	}
	dashboardID, err := uuid.Parse(c.Param("id"))
	if err != nil {
		writeNotFound(c)
		return
	}
	widgetID, err := uuid.Parse(c.Param("widget_id"))
	if err != nil {
		writeNotFound(c)
		return
	}
	if err := h.svc.DeleteWidget(c.Request.Context(), dashboardID, widgetID, principal.ID); err != nil {
		writeDashboardError(c, err)
		return
	}
	c.Status(http.StatusNoContent)
}

func dashboardBody(d Dashboard) gin.H {
	if len(d.LayoutJSON) == 0 {
		d.LayoutJSON = json.RawMessage("[]")
	}
	return gin.H{
		"id":           d.ID.String(),
		"workspace_id": d.WorkspaceID.String(),
		"title":        d.Title,
		"description":  d.Description,
		"layout_json":  d.LayoutJSON,
		"created_by":   d.CreatedBy.String(),
		"created_at":   d.CreatedAt.UTC().Format(time.RFC3339),
		"updated_at":   d.UpdatedAt.UTC().Format(time.RFC3339),
	}
}

func widgetBody(w Widget) gin.H {
	return gin.H{
		"id":              w.ID.String(),
		"dashboard_id":    w.DashboardID.String(),
		"title":           w.Title,
		"widget_type":     w.WidgetType,
		"query_spec_json": w.QuerySpecJSON,
		"chart_spec_json": w.ChartSpecJSON,
		"created_at":      w.CreatedAt.UTC().Format(time.RFC3339),
		"updated_at":      w.UpdatedAt.UTC().Format(time.RFC3339),
	}
}

func writeDashboardError(c *gin.Context, err error) {
	switch {
	case errors.Is(err, ErrNotFound):
		writeNotFound(c)
	case errors.Is(err, ErrInvalidTitle):
		httpx.ValidationFailed(c, httpx.ValidationDetails{Field: "title", Issue: "invalid"})
	case errors.Is(err, ErrInvalidDescription):
		httpx.ValidationFailed(c, httpx.ValidationDetails{Field: "description", Issue: "invalid"})
	case errors.Is(err, ErrInvalidLayout):
		httpx.ValidationFailed(c, httpx.ValidationDetails{Field: "layout_json", Issue: "invalid"})
	case errors.Is(err, ErrInvalidWidget):
		httpx.ValidationFailed(c, httpx.ValidationDetails{Field: "widget", Issue: "invalid"})
	case errors.Is(err, ErrDatasetNotReady):
		httpx.WriteError(c, httpx.Err(http.StatusConflict, "DASHBOARD_DATASET_NOT_READY", "Dataset versi aktif belum siap dikalkulasi ulang."))
	case errors.Is(err, ErrEngineUnavailable):
		httpx.WriteError(c, httpx.Err(http.StatusServiceUnavailable, "DASHBOARD_ENGINE_UNAVAILABLE", "Mesin kalkulasi tidak dapat dihubungi."))
	case errors.Is(err, ErrEngineFailed):
		httpx.WriteError(c, httpx.Err(http.StatusBadGateway, "DASHBOARD_RERUN_FAILED", "Kalkulasi ulang widget gagal."))
	default:
		httpx.WriteError(c, err)
	}
}

func writeNotFound(c *gin.Context) {
	httpx.WriteError(c, httpx.Err(http.StatusNotFound, "NOT_FOUND", "Resource tidak ditemukan."))
}

func writeUnauthorized(c *gin.Context) {
	httpx.WriteError(c, httpx.Err(http.StatusUnauthorized, "AUTH_REQUIRED", "Autentikasi diperlukan."))
}
