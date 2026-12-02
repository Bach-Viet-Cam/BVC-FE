import { NOTE_CHECK_NEAR_CENTS, TUNER_TOLERANCE_CENTS } from "@/features/practice/constants/practiceConstants";
import type { ExpectedNote } from "@/features/practice/types/practiceAudioTypes";

export type NoteCheckStatus = "correct" | "wrong" | "waiting" | "rest";

// Vị trí nốt cuối cùng có start <= t (notes sắp theo start); -1 khi t trước nốt đầu.
// Lúc nghỉ giữa hai nốt vẫn là nốt vừa chơi
export function currentNoteIndex(notes: ExpectedNote[], t: number): number {
  let lo = 0;
  let hi = notes.length - 1;
  let found = -1;
  while (lo <= hi) {
    const mid = (lo + hi) >> 1;
    if (notes[mid].start <= t) {
      found = mid;
      lo = mid + 1;
    } else {
      hi = mid - 1;
    }
  }
  return found;
}

// Nốt đang vang tại t; -1 khi đang nghỉ giữa hai nốt hoặc ngoài bài
export function soundingNoteIndex(notes: ExpectedNote[], t: number): number {
  const index = currentNoteIndex(notes, t);
  if (index < 0) return -1;
  const note = notes[index];
  return t < note.start + note.dur ? index : -1;
}

// Các nốt mà tiếng chơi tại t có thể thuộc về: khoảng [start - tol, start + dur + tol] chứa t.
// Nốt không chồng nhau nên điểm kết thúc tăng dần, đi lùi tới nốt đầu tiên đã kết thúc là đủ
export function notesNear(notes: ExpectedNote[], t: number, toleranceSec: number): number[] {
  const indexes: number[] = [];
  for (let index = currentNoteIndex(notes, t + toleranceSec); index >= 0; index -= 1) {
    const note = notes[index];
    if (note.start + note.dur + toleranceSec < t) break;
    indexes.push(index);
  }
  return indexes;
}

// "Đúng tên nốt": cùng tên nốt, không xét quãng tám
export function isSameNoteName(firstMidi: number, secondMidi: number): boolean {
  return (((firstMidi - secondMidi) % 12) + 12) % 12 === 0;
}

interface NoteStatusInput {
  expectedMidi: number | null; // null = đang nghỉ
  hitFrames: number; // số khung đã khớp tên nốt của nốt đang vang
  minHitFrames: number;
  recentMidi: number | null; // nốt nghe được gần nhất, null khi im lặng
}

export function noteCheckStatus({
  expectedMidi,
  hitFrames,
  minHitFrames,
  recentMidi,
}: NoteStatusInput): NoteCheckStatus {
  if (expectedMidi === null) return "rest";
  if (hitFrames >= minHitFrames) return "correct";
  if (recentMidi === null || isSameNoteName(recentMidi, expectedMidi)) return "waiting";
  return "wrong";
}

// Màu của một nốt: xanh (≤10 cent), vàng (≤50 cent), đỏ (có tiếng nhưng lệch hơn), xám (chưa đánh)
export type NoteGrade = "correct" | "near" | "wrong" | "waiting";

// Số khung đã nghe cho một nốt: tight ≤10 cent, near ≤50 cent (gồm cả tight), heard có tiếng thuộc về nốt
export interface NoteHits {
  tight: number;
  near: number;
  heard: number;
}

const WINDOW_SIDE = 2;

// 5 ô quanh nốt hiện tại: 2 trước, hiện tại, 2 sau; null khi ngoài bài
export function noteWindow(currentIndex: number, total: number): (number | null)[] {
  const indexes: (number | null)[] = [];
  for (let index = currentIndex - WINDOW_SIDE; index <= currentIndex + WINDOW_SIDE; index += 1) {
    indexes.push(index >= 0 && index < total ? index : null);
  }
  return indexes;
}

// Cộng một khung cao độ vào các nốt quanh t. Cent tính có xét quãng tám.
// "Có tiếng" chỉ tính cho nốt đang trong khoảng của nó và khi khung không khớp (≤50 cent) nốt lân cận khác,
// để nốt bị bỏ qua vẫn xám khi nốt sau được đánh sớm
export function recordFrame(
  hits: Map<number, NoteHits>,
  notes: ExpectedNote[],
  t: number,
  midiFloat: number,
  toleranceSec: number
): void {
  const near = notesNear(notes, t, toleranceSec);
  const absCents = (index: number) => Math.abs(100 * (midiFloat - notes[index].midi));
  near.forEach((index) => {
    const note = notes[index];
    const cents = absCents(index);
    const entry = hits.get(index) ?? { tight: 0, near: 0, heard: 0 };
    if (cents <= TUNER_TOLERANCE_CENTS) entry.tight += 1;
    if (cents <= NOTE_CHECK_NEAR_CENTS) entry.near += 1;
    const inSpan = note.start <= t && t < note.start + note.dur;
    const belongsElsewhere = near.some((other) => other !== index && absCents(other) <= NOTE_CHECK_NEAR_CENTS);
    if (inSpan && !belongsElsewhere) entry.heard += 1;
    hits.set(index, entry);
  });
}

export function gradeNote(hits: NoteHits | undefined, minFrames: number): NoteGrade {
  if (!hits) return "waiting";
  if (hits.tight >= minFrames) return "correct";
  if (hits.near >= minFrames) return "near";
  if (hits.heard >= minFrames) return "wrong";
  return "waiting";
}
