import { renderHook } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { useNoteCheck } from "@/features/practice/hooks/useNoteCheck";

const notes = [
  { midi: 67, start: 1, dur: 0.5 },
  { midi: 69, start: 1.5, dur: 0.5 },
  { midi: 71, start: 3, dur: 1 },
];
const subscribe = () => () => {};

describe("useNoteCheck", () => {
  it("chưa thu: xem trước 2 nốt đầu bài để thẻ giữ chiều cao", () => {
    const { result } = renderHook(() =>
      useNoteCheck({ subscribe, active: false, notes, clock: () => null, previewFrom: 1 })
    );
    const rows = result.current?.rows ?? [];
    expect(rows.map((row) => row?.index ?? null)).toEqual([null, null, null, 0, 1]);
    expect(rows[3]?.grade).toBe("waiting");
  });

  it("luyện đoạn: xem trước từ đầu đoạn", () => {
    const { result } = renderHook(() =>
      useNoteCheck({ subscribe, active: false, notes, clock: () => null, previewFrom: 1.5 })
    );
    expect(result.current?.rows.map((row) => row?.index ?? null)).toEqual([null, null, 0, 1, 2]);
  });

  it("không bật xem trước thì vẫn null khi chưa thu", () => {
    const { result } = renderHook(() => useNoteCheck({ subscribe, active: false, notes, clock: () => null }));
    expect(result.current).toBeNull();
  });
});
