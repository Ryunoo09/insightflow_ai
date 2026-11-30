package dashboards

import (
	"net/http"

	"github.com/gin-gonic/gin"
	"github.com/google/uuid"

	"insightflow/api/internal/middleware"
	"insightflow/api/internal/platform/httpx"
)

// RerunWidget handles POST /dashboards/:id/widgets/:widget_id/rerun. The stored
// query is re-executed against the dataset's active version; the client never
// supplies a query string.
func (h *Handler) RerunWidget(c *gin.Context) {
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
	result, err := h.svc.RerunWidget(c.Request.Context(), httpx.RequestID(c), dashboardID, widgetID, principal.ID)
	if err != nil {
		writeDashboardError(c, err)
		return
	}
	body := gin.H{"widget": widgetBody(result.Widget)}
	if result.Warning != "" {
		body["warning"] = gin.H{
			"code":    result.Warning,
			"message": "Kolom yang dibutuhkan widget tidak ada pada versi dataset aktif.",
		}
	}
	if len(result.Result) > 0 {
		body["result"] = result.Result
	}
	c.JSON(http.StatusOK, body)
}
