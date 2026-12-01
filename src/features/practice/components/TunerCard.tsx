import { ChevronRight } from "lucide-react";
import { CentsMeter } from "@/features/practice/components/CentsMeter";
import { centsColor } from "@/features/practice/utils/tunerColor";
import { CollapsibleCard } from "@/features/practice/components/CollapsibleCard";
import { NoticeBanner } from "@/features/practice/components/NoticeBanner";
import { MSG, TUNER_TOLERANCE_CENTS } from "@/features/practice/constants/practiceConstants";
import { signed } from "@/features/practice/utils/practiceFormat";
import type { NoteCheckReading } from "@/features/practice/hooks/useNoteCheck";
import type { NoteInfo } from "@/features/practice/types/practiceTypes";
import type { NoteCheckStatus } from "@/features/practice/utils/noteCheck";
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
        <NoteCheckStrip reading={noteCheck} compact={compact} />
      ) : (
        noteCheckHint && <p className="text-[11.5px] text-bvc-muted">{noteCheckHint}</p>
      )}

      <CentsMeter cents={cents} live={live} />

      {micDenied && <NoticeBanner message={MSG.mic} />}
    </CollapsibleCard>
  );
}

const STATUS_TEXT: Record<NoteCheckStatus, string> = {
  correct: "Đúng nốt",
  wrong: "Lệch nốt",
  waiting: "Chưa đánh",
  rest: "Nghỉ",
};

const STATUS_COLOR: Record<NoteCheckStatus, string> = {
  correct: "var(--color-bvc-ok)",
  wrong: "var(--color-bvc-error)",
  waiting: "var(--color-bvc-bar)",
  rest: "var(--color-bvc-bar)",
};

// Dải "Cần chơi" dưới nốt đang đo: nốt bản mẫu tới lượt và trạng thái khớp
function NoteCheckStrip({ reading, compact }: { reading: NoteCheckReading; compact?: boolean }) {
  const { expected, status } = reading;
  return (
    <div
      role="status"
      aria-live="polite"
      className={cn(
        "flex items-center gap-3 rounded-bvc-lg bg-bvc-ink px-3.5 py-2 text-white md:px-5 md:py-3",
        compact && "max-md:flex-col max-md:items-start max-md:gap-0.5 max-md:px-2.5"
      )}
    >
      <span className="text-[10.5px] font-semibold text-bvc-bar">Cần chơi</span>
      <span className="flex items-baseline gap-1.5">
        <span className="text-xl leading-none font-semibold md:text-2xl">{expected ? expected.vn : "--"}</span>
        {expected && <span className="text-[11.5px] text-bvc-bar">{expected.en}</span>}
      </span>
      <span className="ml-auto text-[12.5px] font-semibold max-md:ml-0" style={{ color: STATUS_COLOR[status] }}>
        {STATUS_TEXT[status]}
      </span>
    </div>
  );
}
