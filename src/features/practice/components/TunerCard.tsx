import { ChevronRight } from "lucide-react";
import { CentsMeter } from "@/features/practice/components/CentsMeter";
import { centsColor } from "@/features/practice/utils/tunerColor";
import { CollapsibleCard } from "@/features/practice/components/CollapsibleCard";
import { NoticeBanner } from "@/features/practice/components/NoticeBanner";
import { MSG, TUNER_TOLERANCE_CENTS } from "@/features/practice/constants/practiceConstants";
import { signed } from "@/features/practice/utils/practiceFormat";
import type { NoteCheckReading, NoteCheckRow } from "@/features/practice/hooks/useNoteCheck";
import type { NoteInfo } from "@/features/practice/types/practiceTypes";
import type { NoteGrade } from "@/features/practice/utils/noteCheck";
import { cn } from "@/shared/utils/cn";

interface TunerCardProps {
  open: boolean;
  onToggle: () => void;
  live: boolean;
  cents: number;
  detectedNote: NoteInfo | null;
  detectedHz: number | null;
  // Kiểm tra nốt khi đang thu: nốt bản mẫu cần chơi và đã đúng chưa. noteCheckHint thay chỗ khi không kiểm tra được
  noteCheck?: NoteCheckReading | null;
  noteCheckHint?: string;
  canOpenDetail: boolean;
  onOpenTuner: () => void;
  micDenied: boolean;
  // Thu nhỏ theo điện thoại để đứng cạnh thẻ Nhịp trên một dòng
  compact?: boolean;
}

export function TunerCard({
  open,
  onToggle,
  live,
  cents,
  detectedNote,
  detectedHz,
  canOpenDetail,
  onOpenTuner,
  micDenied,
  compact,
  noteCheck,
  noteCheckHint,
}: TunerCardProps) {
  const color = centsColor(cents, live);
  const centsWord = !live
    ? ""
    : Math.abs(cents) <= TUNER_TOLERANCE_CENTS
      ? "Chuẩn"
      : cents > 0
        ? "Hơi cao"
        : "Hơi thấp";

  const subText = micDenied
    ? "Chưa có micro"
    : live && detectedNote && detectedHz !== null
      ? `${detectedNote.en} · ${detectedHz.toFixed(1)} Hz`
      : "Đang lắng nghe";

  return (
    <CollapsibleCard
      label="Tuner"
      className="h-full"
      compact={compact}
      open={open}
      onToggle={onToggle}
      summary={
        open ? (
          <span className={cn("text-xs text-bvc-muted", compact && "max-md:text-[10.5px]")}>
            {live ? `${signed(cents)} cent` : "-- cent"}
          </span>
        ) : null
      }
    >
      <button
        type="button"
        aria-label="Mở tuner lên dây"
        onClick={onOpenTuner}
        disabled={!canOpenDetail}
        className={cn(
          "flex items-center gap-3 p-0 text-left md:flex-1 md:py-2",
          canOpenDetail ? "cursor-pointer" : "cursor-default"
        )}
      >
        {/* Nốt đang đo nằm giữa thẻ. Từ md thẻ cao bằng thẻ Nhịp,
            nên nốt to cỡ số BPM của thẻ Nhịp và chiếm giữa phần trống */}
        <span className="flex min-w-0 flex-1 flex-col items-center gap-0.5 text-center md:gap-2">
          <span className="text-[11px] font-semibold text-bvc-faint">Đang đo</span>
          <span
            className={cn(
              "flex items-baseline justify-center gap-2.5 md:flex-col md:items-center md:gap-2",
              compact && "max-md:flex-col max-md:items-center max-md:gap-0.5"
            )}
          >
            <span
              className={cn(
                "text-[40px] leading-none font-semibold tracking-[-0.03em] md:text-[72px]",
                compact && "max-md:text-[28px]"
              )}
              style={{ color: live ? color : "var(--color-bvc-faint)" }}
            >
              {live && detectedNote ? detectedNote.vn : "--"}
            </span>
            <span
              className={cn(
                "flex flex-col gap-px text-left md:flex-row md:items-center md:gap-2 md:text-center",
                compact && "max-md:items-center max-md:text-center"
              )}
            >
              <span className={cn("text-[12.5px] text-bvc-muted md:text-sm", compact && "max-md:text-[10.5px]")}>
                {subText}
              </span>
              {/* Luôn chiếm chỗ (nbsp khi chưa đo) để thẻ không đổi chiều cao khi bắt đầu đo được tiếng */}
              <span
                className={cn("text-[12.5px] font-semibold md:text-sm", compact && "max-md:text-[10.5px]")}
                style={{ color }}
              >
                {centsWord || " "}
              </span>
            </span>
          </span>
        </span>

        {canOpenDetail && (
          <ChevronRight
            size={16}
            strokeWidth={2}
            className={cn("shrink-0 text-bvc-muted", compact && "max-md:hidden")}
          />
        )}
      </button>

      {noteCheck ? (
        <NoteCheckList reading={noteCheck} />
      ) : (
        noteCheckHint && <p className="text-[11.5px] text-bvc-muted">{noteCheckHint}</p>
      )}

      <CentsMeter cents={cents} live={live} />

      {micDenied && <NoticeBanner message={MSG.mic} />}
    </CollapsibleCard>
  );
}

// Nhãn đọc màn hình theo màu của nốt
const GRADE_LABEL: Record<NoteGrade, string> = {
  correct: "đúng nốt",
  near: "lệch ít",
  wrong: "lệch nốt",
  waiting: "chưa đánh",
};

const GRADE_COLOR: Record<NoteGrade, string> = {
  correct: "var(--color-bvc-ok-on-ink)",
  near: "var(--color-bvc-warn)",
  wrong: "var(--color-bvc-error)",
  waiting: "var(--color-bvc-bar-strong)", // xám đậm để nốt bỏ lỡ khác nốt sắp tới (trắng)
};

const CURRENT_ROW = 2;

// "Rê 4, đúng nốt": số quãng tám lấy ở cuối tên quốc tế (D4)
function rowLabel(row: NoteCheckRow): string {
  const octave = row.note.en.match(/-?\d+$/)?.[0] ?? "";
  return `${row.note.vn} ${octave}, ${GRADE_LABEL[row.grade]}`;
}

// Danh sách 5 dòng dưới nốt đang đo: 2 nốt đã qua (giữ màu đã chốt), nốt hiện tại (to nhất, màu cập nhật
// trực tiếp), 2 nốt sắp tới (trung tính). Dòng trống vẫn giữ chỗ để thẻ không co lại.
// Sang nốt mới thì khối dòng gắn lại (key) và trượt lên một dòng
export function NoteCheckList({ reading }: { reading: NoteCheckReading }) {
  const { rows } = reading;
  const current = rows[CURRENT_ROW];
  return (
    <div className="overflow-hidden rounded-bvc-lg bg-bvc-ink px-3.5 py-2 text-white [--note-row:1.75rem] md:px-5 md:py-4 md:[--note-row:2.75rem]">
      <span role="status" aria-live="polite" className="sr-only">
        {current ? rowLabel(current) : ""}
      </span>
      <div key={current?.index ?? "none"} className="animate-note-slide motion-reduce:animate-none">
        {rows.map((row, position) => {
          const isCurrent = position === CURRENT_ROW;
          const isUpcoming = position > CURRENT_ROW;
          const far = position === 0 || position === 4;
          return (
            <div
              key={position}
              data-testid="note-check-row"
              aria-label={row ? rowLabel(row) : undefined}
              className={cn(
                "flex h-(--note-row) items-center justify-center gap-1.5",
                isUpcoming && (far ? "opacity-55" : "opacity-80")
              )}
            >
              {row && (
                <>
                  <span
                    className={cn(
                      "leading-none font-semibold",
                      isCurrent ? "text-xl md:text-4xl" : "text-[13px] md:text-xl"
                    )}
                    style={isUpcoming ? undefined : { color: GRADE_COLOR[row.grade] }}
                  >
                    {row.note.vn}
                  </span>
                  <span className={cn("text-bvc-bar", isCurrent ? "text-[11.5px] md:text-sm" : "text-[10.5px] md:text-xs")}>
                    {row.note.en}
                  </span>
                </>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
