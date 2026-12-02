import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { NoteCheckList } from "@/features/practice/components/TunerCard";
import type { NoteGrade } from "@/features/practice/utils/noteCheck";

const row = (index: number, vn: string, en: string, grade: NoteGrade) => ({ index, note: { vn, en, f: 0 }, grade });

describe("NoteCheckList", () => {
  it("luôn 5 dòng, dòng trống vẫn có mặt", () => {
    render(
      <NoteCheckList
        reading={{ rows: [null, null, row(0, "Sol", "G4", "waiting"), row(1, "La", "A4", "waiting"), null] }}
      />
    );
    expect(screen.getAllByTestId("note-check-row")).toHaveLength(5);
    expect(screen.getByText("Sol")).toBeInTheDocument();
    expect(screen.getByText("G4")).toBeInTheDocument();
  });

  it("không còn chữ trạng thái; trạng thái nằm ở aria-label có quãng tám", () => {
    render(
      <NoteCheckList
        reading={{
          rows: [row(0, "Sol", "G4", "correct"), row(1, "La", "A4", "wrong"), row(2, "Si", "B4", "near"), null, null],
        }}
      />
    );
    expect(screen.queryByText(/Đúng nốt|Lệch nốt|Chưa đánh|Nghỉ/)).toBeNull();
    expect(screen.getByLabelText("Si 4, lệch ít")).toBeInTheDocument();
  });

  it("chỉ đọc nốt hiện tại cho trình đọc màn hình", () => {
    render(
      <NoteCheckList
        reading={{ rows: [null, null, row(0, "Sol", "G4", "correct"), row(1, "La", "A4", "waiting"), null] }}
      />
    );
    expect(screen.getByRole("status")).toHaveTextContent("Sol 4, đúng nốt");
  });
});

describe("NoteCheckList màu", () => {
  it("đúng nốt dùng màu xanh sáng cho nền tối, nốt đã qua không bị làm mờ", () => {
    render(
      <NoteCheckList
        reading={{ rows: [row(0, "Sol", "G4", "correct"), null, row(1, "La", "A4", "waiting"), null, null] }}
      />
    );
    expect(screen.getByText("Sol").style.color).toBe("var(--color-bvc-ok-on-ink)");
    expect(screen.getAllByTestId("note-check-row")[0].className).not.toMatch(/opacity/);
  });
});

describe("NoteCheckList nốt bỏ lỡ", () => {
  it("nốt đã qua chưa đánh dùng xám đậm để khác nốt sắp tới", () => {
    render(
      <NoteCheckList
        reading={{ rows: [null, row(0, "Sol", "G4", "waiting"), row(1, "La", "A4", "waiting"), null, null] }}
      />
    );
    expect(screen.getByText("Sol").style.color).toBe("var(--color-bvc-bar-strong)");
  });
});
