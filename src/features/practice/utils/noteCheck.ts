import type { ExpectedNote } from "@/features/practice/types/practiceAudioTypes";

export type NoteCheckStatus = "correct" | "wrong" | "waiting" | "rest";

// Vị trí nốt cuối cùng có start <= t (notes sắp theo start); -1 khi t trước nốt đầu
function lastStartedIndex(notes: ExpectedNote[], t: number): number {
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
  const index = lastStartedIndex(notes, t);
  if (index < 0) return -1;
  const note = notes[index];
  return t < note.start + note.dur ? index : -1;
}

// Các nốt mà tiếng chơi tại t có thể thuộc về: khoảng [start - tol, start + dur + tol] chứa t.
// Nốt không chồng nhau nên điểm kết thúc tăng dần, đi lùi tới nốt đầu tiên đã kết thúc là đủ
export function notesNear(notes: ExpectedNote[], t: number, toleranceSec: number): number[] {
  const indexes: number[] = [];
  for (let index = lastStartedIndex(notes, t + toleranceSec); index >= 0; index -= 1) {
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
