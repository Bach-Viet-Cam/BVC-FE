import { describe, expect, it } from "vitest";
import {
  currentNoteIndex,
  gradeNote,
  isSameNoteName,
  type NoteHits,
  noteCheckStatus,
  notesNear,
  noteWindow,
  recordFrame,
  soundingNoteIndex,
} from "@/features/practice/utils/noteCheck";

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
  it("nốt hiện tại: giữ nốt vừa chơi lúc nghỉ, -1 trước nốt đầu", () => {
    expect(currentNoteIndex(notes, 0.5)).toBe(-1);
    expect(currentNoteIndex(notes, 1.2)).toBe(0);
    expect(currentNoteIndex(notes, 2.5)).toBe(1); // đang nghỉ sau A4
    expect(currentNoteIndex(notes, 3)).toBe(2);
    expect(currentNoteIndex(notes, 9)).toBe(2);
  });

  it("cửa sổ luôn 5 ô, trống ở đầu và cuối", () => {
    expect(noteWindow(-1, 3)).toEqual([null, null, null, 0, 1]);
    expect(noteWindow(0, 3)).toEqual([null, null, 0, 1, 2]);
    expect(noteWindow(2, 3)).toEqual([0, 1, 2, null, null]);
    expect(noteWindow(5, 10)).toEqual([3, 4, 5, 6, 7]);
  });

  it("phân màu theo cent, có xét quãng tám, biên tính là đạt", () => {
    const hits = new Map<number, NoteHits>();
    recordFrame(hits, notes, 1.1, 67.1, 0.15); // +10 cent
    recordFrame(hits, notes, 1.2, 67.1, 0.15);
    expect(gradeNote(hits.get(0), 2)).toBe("correct");

    const near = new Map<number, NoteHits>();
    recordFrame(near, notes, 1.1, 67.5, 0.15); // +50 cent
    recordFrame(near, notes, 1.2, 66.6, 0.15); // -40 cent
    expect(gradeNote(near.get(0), 2)).toBe("near");

    const octave = new Map<number, NoteHits>();
    recordFrame(octave, notes, 1.1, 79, 0.15); // G5 khi mẫu G4
    recordFrame(octave, notes, 1.2, 79, 0.15);
    expect(gradeNote(octave.get(0), 2)).toBe("wrong");

    expect(gradeNote(undefined, 2)).toBe("waiting");
    const once = new Map<number, NoteHits>();
    recordFrame(once, notes, 1.1, 67, 0.15); // 1 khung chưa đủ
    expect(gradeNote(once.get(0), 2)).toBe("waiting");
  });

  it("nốt bị bỏ qua vẫn xám khi nốt sau được đánh sớm trong vùng ±150 ms", () => {
    const hits = new Map<number, NoteHits>();
    recordFrame(hits, notes, 1.4, 69, 0.15); // đánh A4 sớm, lúc G4 còn vang
    recordFrame(hits, notes, 1.45, 69, 0.15);
    expect(gradeNote(hits.get(0), 2)).toBe("waiting");
    expect(gradeNote(hits.get(1), 2)).toBe("correct");
  });
});
