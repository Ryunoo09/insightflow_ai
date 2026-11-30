import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";

import { ApiError } from "../../../lib/api";
import { dashboardsApi } from "../api";

/**
 * Re-runs one widget against its dataset's active version. A warning means the
 * server kept the previous payload (e.g. the column disappeared upstream).
 */
export function useWidgetRerun(dashboardId: string) {
  const queryClient = useQueryClient();
  const [warning, setWarning] = useState<string | null>(null);

  const mutation = useMutation({
    mutationFn: (widgetId: string) => dashboardsApi.rerunWidget(dashboardId, widgetId),
    onSuccess: (result) => {
      setWarning(result.warning?.message ?? null);
      void queryClient.invalidateQueries({ queryKey: ["dashboard", dashboardId] });
    },
    onError: (error) => {
      setWarning(error instanceof ApiError ? error.message : "Gagal menghitung ulang widget.");
    },
  });

  return {
    rerun: (widgetId: string) => mutation.mutate(widgetId),
    isPending: mutation.isPending,
    warning,
    clearWarning: () => setWarning(null),
  };
}