import { useEffect, useRef, useState } from "react";
import {
  NOTE_CHECK_MIN_HIT_FRAMES,
  NOTE_CHECK_RECENT_S,
  NOTE_CHECK_TICK_MS,
  NOTE_CHECK_TOLERANCE_S,
} from "@/features/practice/constants/practiceConstants";
import type { PitchStream } from "@/features/practice/hooks/usePitchStream";
import type { ExpectedNote } from "@/features/practice/types/practiceAudioTypes";
import type { NoteInfo } from "@/features/practice/types/practiceTypes";
import { hzToMidiFloat, midiToNoteInfo } from "@/features/practice/utils/noteMath";
import {
  isSameNoteName,
  type NoteCheckStatus,
  noteCheckStatus,
  notesNear,
  soundingNoteIndex,
} from "@/features/practice/utils/noteCheck";

export interface NoteCheckReading {
  expected: NoteInfo | null; // null khi đang nghỉ
  status: NoteCheckStatus;
}

interface UseNoteCheckOptions {
  subscribe: PitchStream["subscribe"];
  active: boolean;
  notes: ExpectedNote[] | null;
  // Giây hiện tại trên dòng thời gian bản mẫu; null khi chưa vào phần thu
  clock: () => number | null;
}

// So nốt micro nghe được với nốt bản mẫu đang tới lượt: một nốt là đúng khi trong khoảng ±150 ms quanh nốt
// có vài khung cùng tên nốt. Chỉ để hiển thị, không lưu kết quả
export function useNoteCheck({ subscribe, active, notes, clock }: UseNoteCheckOptions): NoteCheckReading | null {
  const [reading, setReading] = useState<NoteCheckReading | null>(null);
  const clockRef = useRef(clock);
  useEffect(() => {
    clockRef.current = clock;
  }, [clock]);
  const isRunning = active && notes !== null && notes.length > 0;

  useEffect(() => {
    if (!isRunning || !notes) return;
    const hitFrames = new Map<number, number>();
    let recent: { midi: number; at: number } | null = null;

    const unsubscribe = subscribe((frame) => {
      const t = clockRef.current();
      if (t === null || frame.hz === null) return;
      const midi = Math.round(hzToMidiFloat(frame.hz));
      recent = { midi, at: t };
      notesNear(notes, t, NOTE_CHECK_TOLERANCE_S).forEach((index) => {
        if (isSameNoteName(midi, notes[index].midi)) hitFrames.set(index, (hitFrames.get(index) ?? 0) + 1);
      });
    });

    const timer = window.setInterval(() => {
      const t = clockRef.current();
      if (t === null) {
        setReading((prev) => (prev === null ? prev : null));
        return;
      }
      const index = soundingNoteIndex(notes, t);
      const expectedMidi = index < 0 ? null : notes[index].midi;
      const status = noteCheckStatus({
        expectedMidi,
        hitFrames: index < 0 ? 0 : (hitFrames.get(index) ?? 0),
        minHitFrames: NOTE_CHECK_MIN_HIT_FRAMES,
        recentMidi: recent && t - recent.at <= NOTE_CHECK_RECENT_S ? recent.midi : null,
      });
      const expected = expectedMidi === null ? null : midiToNoteInfo(expectedMidi);
      setReading((prev) =>
        prev && prev.status === status && prev.expected?.en === expected?.en ? prev : { expected, status }
      );
    }, NOTE_CHECK_TICK_MS);

    return () => {
      unsubscribe();
      window.clearInterval(timer);
      setReading(null);
    };
  }, [subscribe, isRunning, notes]);

  return isRunning ? reading : null;
}
