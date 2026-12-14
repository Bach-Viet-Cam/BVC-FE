import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router-dom";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { classesApi } from "@/features/classes/api/classesApi";
import { StudentReviewPage } from "@/features/platform/pages/StudentReviewPage";

vi.mock("@/features/classes/api/classesApi", () => ({
  classesApi: { listClasses: vi.fn(), listMembers: vi.fn() },
}));

const klass = (id: string, name: string, status: "ACTIVE" | "ENDED") => ({
  id,
  name,
  cohort: "Fall2026_H2",
  status,
  instrument: { id: "i1", name: "Đàn bầu" },
  startDate: "2026-11-09",
  endDate: "2026-12-27",
  memberCount: 2,
  isPrimaryLecturer: true,
});

const member = (studentId: string, fullName: string, studentCode: string) => ({
  studentId,
  fullName,
  studentCode,
  email: `${studentCode.toLowerCase()}@fpt.edu.vn`,
  accountStatus: "ACTIVE",
  joinedAt: "2026-11-09T00:00:00.000Z",
});

function renderPage() {
  return render(
    <MemoryRouter>
      <StudentReviewPage />
    </MemoryRouter>
  );
}

describe("StudentReviewPage", () => {
  beforeEach(() => {
    vi.mocked(classesApi.listClasses).mockResolvedValue({
      data: {
        success: true,
        data: {
          items: [klass("old", "DBA103.ENDED", "ENDED"), klass("c1", "DBA103.M2.H1", "ACTIVE")],
          pagination: {},
          activeCount: 1,
          cohorts: [],
        },
      },
    } as never);
    vi.mocked(classesApi.listMembers).mockResolvedValue({
      data: {
        success: true,
        data: {
          items: [member("s1", "Nguyễn An", "HE190001"), member("s2", "Trần Bình", "HE190002")],
          pagination: {},
          totalMembers: 2,
        },
      },
    } as never);
  });

  it("mở lớp đang hoạt động đầu tiên và dẫn tới màn thống kê sinh viên", async () => {
    renderPage();
    expect(await screen.findByText("Nguyễn An")).toBeTruthy();
    expect(classesApi.listMembers).toHaveBeenCalledWith("c1", { accountStatus: "ALL", limit: 200 });
    const links = screen.getAllByRole("link", { name: "Đánh giá" });
    expect(links[0].getAttribute("href")).toBe("/teacher/classes/c1/students/s1");
  });

  it("lọc theo tên hoặc mã sinh viên", async () => {
    renderPage();
    await screen.findByText("Nguyễn An");
    await userEvent.type(screen.getByLabelText("Tìm sinh viên"), "he190002");
    expect(screen.queryByText("Nguyễn An")).toBeNull();
    expect(screen.getByText("Trần Bình")).toBeTruthy();
  });

  it("báo khi giảng viên chưa có lớp", async () => {
    vi.mocked(classesApi.listClasses).mockResolvedValue({
      data: { success: true, data: { items: [], pagination: {}, activeCount: 0, cohorts: [] } },
    } as never);
    renderPage();
    expect(await screen.findByText("Bạn chưa có lớp học nào")).toBeTruthy();
  });
});
