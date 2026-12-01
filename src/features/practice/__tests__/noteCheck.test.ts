import { describe, expect, it } from "vitest";
import { isSameNoteName, noteCheckStatus, notesNear, soundingNoteIndex } from "@/features/practice/utils/noteCheck";

const notes = [
  { midi: 67, start: 1, dur: 0.5 },
  { midi: 69, start: 1.5, dur: 0.5 },
  { midi: 71, start: 3, dur: 1 },
];

describe("noteCheck", () => {
  it("tìm nốt đang vang, trả -1 khi nghỉ", () => {
    expect(soundingNoteIndex(notes, 0.5)).toBe(-1);
    expect(soundingNoteIndex(notes, 1.2)).toBe(0);
    expect(soundingNoteIndex(notes, 1.5)).toBe(1);
    expect(soundingNoteIndex(notes, 2.5)).toBe(-1);
    expect(soundingNoteIndex(notes, 3.9)).toBe(2);
  });

  it("chấp nhận lệch ±150 ms quanh nốt", () => {
    expect(notesNear(notes, 0.86, 0.15)).toEqual([0]);
    expect(notesNear(notes, 0.84, 0.15)).toEqual([]);
    expect(notesNear(notes, 1.55, 0.15)).toEqual([1, 0]);
    expect(notesNear(notes, 2.14, 0.15)).toEqual([1]);
    expect(notesNear(notes, 2.16, 0.15)).toEqual([]);
    expect(notesNear(notes, 2.9, 0.15)).toEqual([2]);
  });

  it("đúng tên nốt, không xét quãng tám", () => {
    expect(isSameNoteName(67, 79)).toBe(true);
    expect(isSameNoteName(67, 55)).toBe(true);
    expect(isSameNoteName(67, 68)).toBe(false);
  });

  it("trạng thái: nghỉ, đúng, lệch, chưa đánh", () => {
    const base = { minHitFrames: 2 };
    expect(noteCheckStatus({ ...base, expectedMidi: null, hitFrames: 0, recentMidi: 60 })).toBe("rest");
    expect(noteCheckStatus({ ...base, expectedMidi: 67, hitFrames: 2, recentMidi: 60 })).toBe("correct");
    expect(noteCheckStatus({ ...base, expectedMidi: 67, hitFrames: 0, recentMidi: 60 })).toBe("wrong");
    expect(noteCheckStatus({ ...base, expectedMidi: 67, hitFrames: 0, recentMidi: null })).toBe("waiting");
    expect(noteCheckStatus({ ...base, expectedMidi: 67, hitFrames: 1, recentMidi: 79 })).toBe("waiting");
  });
});
