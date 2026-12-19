import { assignmentsApi } from "@/features/classes/api/assignmentsApi";
import { useApiQuery } from "@/shared/hooks/useApiQuery";

// Classes of one semester with their assignments: the single data source of the lecturer assignment page.
// semester null = the current semester (the server picks it).
export function useAssignmentOverview(semester: string | null) {
  const { data, error, isLoading, reload } = useApiQuery(
    `assignment-overview:${semester ?? ""}`,
    async () => (await assignmentsApi.getOverview(semester ?? undefined)).data.data
  );
  return { overview: data, isLoading, error: error ? "Tải dữ liệu thất bại. Vui lòng thử lại." : null, reload };
}
