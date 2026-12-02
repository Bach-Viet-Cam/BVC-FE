import { useEffect, useMemo, useRef, useState } from "react";
import {
  NOTE_CHECK_MIN_HIT_FRAMES,
  NOTE_CHECK_TICK_MS,
  NOTE_CHECK_TOLERANCE_S,
} from "@/features/practice/constants/practiceConstants";
import type { PitchStream } from "@/features/practice/hooks/usePitchStream";
import type { ExpectedNote } from "@/features/practice/types/practiceAudioTypes";
import type { NoteInfo } from "@/features/practice/types/practiceTypes";
import { hzToMidiFloat, midiToNoteInfo } from "@/features/practice/utils/noteMath";
import {
  currentNoteIndex,
  gradeNote,
  type NoteGrade,
  type NoteHits,
  noteWindow,
  recordFrame,
} from "@/features/practice/utils/noteCheck";

export interface NoteCheckRow {
  index: number; // vị trí nốt trong bản mẫu
  note: NoteInfo;
  grade: NoteGrade;
}

// Luôn 5 ô: 2 nốt trước, nốt hiện tại (rows[2]), 2 nốt sau; null khi ngoài bài
export interface NoteCheckReading {
  rows: (NoteCheckRow | null)[];
}

interface UseNoteCheckOptions {
  subscribe: PitchStream["subscribe"];
  active: boolean;
  notes: ExpectedNote[] | null;
  // Giây hiện tại trên dòng thời gian bản mẫu; null khi chưa vào phần thu
  clock: () => number | null;
  // Giây trên dòng thời gian bản mẫu nơi phần thu sẽ bắt đầu. Có giá trị thì lúc chưa thu (hoặc đang đếm nhịp) vẫn hiện
  // danh sách với các nốt sắp chơi, để thẻ không đổi chiều cao khi bắt đầu ghi
  previewFrom?: number | null;
}

// Nốt bắt đầu đúng lúc vào phần thu là nốt sắp chơi, chưa phải nốt hiện tại
const PREVIEW_EPSILON_S = 1e-6;

function buildRows(notes: ExpectedNote[], currentIndex: number, hits: Map<number, NoteHits>): (NoteCheckRow | null)[] {
  return noteWindow(currentIndex, notes.length).map((index) =>
    index === null
      ? null
      : {
          index,
          note: midiToNoteInfo(notes[index].midi),
          grade: gradeNote(hits.get(index), NOTE_CHECK_MIN_HIT_FRAMES),
        }
  );
}

function sameRows(prev: NoteCheckReading, rows: (NoteCheckRow | null)[]): boolean {
  return prev.rows.every((row, i) => row?.index === rows[i]?.index && row?.grade === rows[i]?.grade);
}

// So cao độ micro nghe được với các nốt bản mẫu quanh thời điểm hiện tại (lệch ±150 ms), chấm từng nốt theo cent
// có xét quãng tám. Chỉ để hiển thị, không lưu kết quả
export function useNoteCheck({ subscribe, active, notes, clock, previewFrom = null }: UseNoteCheckOptions): NoteCheckReading | null {
  const [reading, setReading] = useState<NoteCheckReading | null>(null);
  const clockRef = useRef(clock);
  useEffect(() => {
    clockRef.current = clock;
  }, [clock]);
  const isRunning = active && notes !== null && notes.length > 0;

  useEffect(() => {
    if (!isRunning || !notes) return;
    const hits = new Map<number, NoteHits>();

    const unsubscribe = subscribe((frame) => {
      const t = clockRef.current();
      if (t === null || frame.hz === null) return;
      recordFrame(hits, notes, t, hzToMidiFloat(frame.hz), NOTE_CHECK_TOLERANCE_S);
    });

    const timer = window.setInterval(() => {
      const t = clockRef.current();
      if (t === null) {
        setReading((prev) => (prev === null ? prev : null));
        return;
      }
      const rows = buildRows(notes, currentNoteIndex(notes, t), hits);
      setReading((prev) => (prev && sameRows(prev, rows) ? prev : { rows }));
    }, NOTE_CHECK_TICK_MS);

    return () => {
      unsubscribe();
      window.clearInterval(timer);
      setReading(null);
    };
  }, [subscribe, isRunning, notes]);

  const previewReading = useMemo<NoteCheckReading | null>(
    () =>
      previewFrom !== null && notes && notes.length > 0
        ? { rows: buildRows(notes, currentNoteIndex(notes, previewFrom - PREVIEW_EPSILON_S), new Map()) }
        : null,
    [previewFrom, notes]
  );

  return (isRunning ? reading : null) ?? previewReading;
}
