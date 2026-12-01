import { practiceContextApi } from "@/features/practice/api/practiceContextApi";
import type { PracticeExpectedNotes } from "@/features/practice/types/practiceContextTypes";
import { useAsyncData } from "@/shared/hooks/useAsyncData";

// Nốt bản mẫu của bản nhạc cho phần kiểm tra nốt khi thu. Bản nhạc chưa có phân tích (BE trả lỗi) hoặc
// không có nốt nào thì trả null, màn ghi âm chỉ ẩn phần kiểm tra nốt
export function useExpectedNotes(sheetMusicId: string | null) {
  const { data } = useAsyncData<PracticeExpectedNotes | null>(
    () => (sheetMusicId ? practiceContextApi.getExpectedNotes(sheetMusicId) : Promise.resolve(null)),
    `practice-expected-notes:${sheetMusicId ?? ""}`,
    undefined,
    { cache: true }
  );
  return data && data.notes.length > 0 ? data : null;
}
