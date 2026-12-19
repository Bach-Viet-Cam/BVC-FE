import { useEffect, useMemo, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { useForm, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { FileText, Video } from "lucide-react";
import { ActionButton } from "@/shared/components/bvc/ActionButton";
import { ChoiceCards } from "@/shared/components/bvc/ChoiceCards";
import { cn } from "@/shared/utils/cn";
import { FileField } from "@/shared/components/bvc/FileField";
import { FormDialog } from "@/shared/components/bvc/FormDialog";
import { FormField } from "@/shared/components/bvc/FormField";
import { FormBody, FormFooter } from "@/shared/components/bvc/FormLayout";
import { ReferenceRecordingField } from "@/features/music-library/components/ReferenceRecordingField";
import { fieldClass } from "@/shared/components/bvc/fieldStyles";
import type { SelectOption } from "@/shared/types/commonTypes";
import {
  EDITABLE_VISIBILITY_OPTIONS,
  FILE_RULES,
  LIBRARY_MESSAGES,
} from "@/features/music-library/constants/musicLibraryConstants";
import type { LecturerPiece, LecturerSheetMusic } from "@/features/music-library/types/lecturerTypes";
import type { CategoryRef } from "@/features/music-library/types/musicLibraryTypes";
import { withCurrentOptions } from "@/features/music-library/utils/categoryOptions";
import type { FormFailure } from "@/features/music-library/utils/formFailure";
import { formatDuration, formatFileSize } from "@/features/music-library/utils/mediaUtils";
import { saveSheetDraft } from "@/features/music-library/utils/sheetDraftStore";
import { createSheetSchema, type SheetFormValues } from "@/features/music-library/utils/validateSheet";

interface SheetFormDialogProps {
  song: LecturerPiece;
  sheets: LecturerSheetMusic[];
  editing?: LecturerSheetMusic;
  presetInstrumentId?: string;
  // Bản thu mang về từ trang ghi âm trực tiếp; null khi mở form bình thường
  initialRecording?: File | null;
  // Các ô đã gõ trước khi sang trang thu âm; giữ lại để không mất tiến trình
  initialDraft?: SheetFormValues | null;
  // Mọi nhạc cụ đang hoạt động + nhạc cụ bài đã dùng; nhạc cụ của bài suy ra từ các bản nhạc
  instrumentOptions: CategoryRef[];
  levelOptions: SelectOption[];
  onCancel: () => void;
  onSubmit: (
    values: SheetFormValues,
    editing?: LecturerSheetMusic
  ) => Promise<FormFailure<keyof SheetFormValues> | null>;
}

type SheetKind = "main" | "variant";

// Quy tắc bản chính: mỗi nhạc cụ chỉ 1 bản chính, được tạo bản theo độ khó trước khi có bản chính
function mainRuleFor(instrumentId: string, sheets: LecturerSheetMusic[], editing?: LecturerSheetMusic) {
  const hasOtherMain = sheets.some(
    (sheet) => sheet.instrument.id === instrumentId && sheet.id !== editing?.id && sheet.isMain
  );
  return { canBeMain: !hasOtherMain };
}

// Ưu tiên nhạc cụ được bấm "Thêm", rồi nhạc cụ đã có bản nhưng chưa có bản chính; còn lại để giảng viên tự chọn
function pickDefaultInstrument(options: CategoryRef[], sheets: LecturerSheetMusic[], preset?: string) {
  if (preset && options.some((instrument) => instrument.id === preset)) return preset;
  const usedIds = new Set(sheets.map((sheet) => sheet.instrument.id));
  const withoutMain = [...usedIds].find((id) => !sheets.some((sheet) => sheet.instrument.id === id && sheet.isMain));
  return withoutMain ?? "";
}

export function SheetFormDialog({
  song,
  sheets,
  editing,
  presetInstrumentId,
  initialRecording,
  initialDraft,
  instrumentOptions: availableInstruments,
  levelOptions,
  onCancel,
  onSubmit,
}: SheetFormDialogProps) {
  const navigate = useNavigate();
  const location = useLocation();
  const [submitError, setSubmitError] = useState<string | null>(null);

  const schema = useMemo(
    () =>
      createSheetSchema({
        siblingNames: sheets.filter((sheet) => sheet.id !== editing?.id).map((sheet) => sheet.name),
        hasExistingSheetFile: Boolean(editing?.files.sheet),
        hasExistingRecording: Boolean(editing?.files.audio),
      }),
    [sheets, editing]
  );

  const initialInstrumentId =
    editing?.instrument.id ?? pickDefaultInstrument(availableInstruments, sheets, presetInstrumentId);

  const {
    register,
    handleSubmit,
    control,
    setValue,
    getValues,
    setError,
    formState: { errors, isSubmitting, isDirty },
  } = useForm<SheetFormValues>({
    resolver: zodResolver(schema),
    defaultValues: {
      name: initialDraft?.name ?? editing?.name ?? "",
      description: initialDraft?.description ?? editing?.description ?? "",
      instrumentId: initialDraft?.instrumentId ?? initialInstrumentId,
      levelId: initialDraft?.levelId ?? editing?.level.id ?? "",
      isMain: initialDraft?.isMain ?? editing?.isMain ?? mainRuleFor(initialInstrumentId, sheets).canBeMain,
      visibility: initialDraft?.visibility ?? editing?.visibility ?? "PUBLIC",
      sheetFile: initialDraft?.sheetFile ?? null,
      referenceRecording: initialRecording ?? null,
      tutorialVideo: initialDraft?.tutorialVideo ?? null,
    },
  });

  const instrumentId = useWatch({ control, name: "instrumentId" });
  const isMain = useWatch({ control, name: "isMain" });
  const visibility = useWatch({ control, name: "visibility" });
  const sheetFile = useWatch({ control, name: "sheetFile" });
  const recordingFile = useWatch({ control, name: "referenceRecording" });
  const videoFile = useWatch({ control, name: "tutorialVideo" });

  const instrumentName =
    availableInstruments.find((instrument) => instrument.id === instrumentId)?.name ?? "Nhạc cụ này";
  const rule = mainRuleFor(instrumentId, sheets, editing);
  const mainName = instrumentId ? `${instrumentName} - Bản chính` : "";
  const isNameLocked = isMain && Boolean(instrumentId);

  useEffect(() => {
    if (isNameLocked) {
      setValue("name", mainName, { shouldValidate: true, shouldDirty: true });
    } else if (getValues("name").endsWith(" - Bản chính")) {
      setValue("name", "", { shouldDirty: true });
    }
  }, [isNameLocked, mainName, setValue, getValues]);

  // Trở về từ trang thu âm: dùng ngay file WAV vừa ghi được làm bản thu mẫu
  useEffect(() => {
    if (initialRecording instanceof File) {
      setValue("referenceRecording", initialRecording, { shouldValidate: true, shouldDirty: true });
    }
  }, [initialRecording, setValue]);

  const kindHint = rule.canBeMain
    ? `${instrumentName} chưa có bản chính, có thể tạo bản theo độ khó trước.`
    : `${instrumentName} đã có bản chính nên chỉ thêm được bản theo độ khó.`;

  const instrumentOptions =
    !editing || availableInstruments.some((instrument) => instrument.id === editing.instrument.id)
      ? availableInstruments
      : [...availableInstruments, editing.instrument];

  const levels = withCurrentOptions(levelOptions, editing ? [editing.level] : []);

  const submit = async (values: SheetFormValues) => {
    setSubmitError(null);
    const failure = await onSubmit(values, editing);
    if (!failure) return;
    if (failure.field) setError(failure.field, { message: failure.message }, { shouldFocus: true });
    else setSubmitError(failure.message);
  };

  const existingFiles = editing?.files;
  const recordingDuration = recordingFile ? undefined : (existingFiles?.audio?.durationSec ?? undefined);

  return (
    // Mở bằng modal; nơi gọi chỉ render khi đang tạo hoặc sửa
    <FormDialog
      open
      onClose={onCancel}
      title={editing ? `Sửa bản nhạc ${editing.name}` : "Thêm bản nhạc"}
      description={song.title}
      size="lg"
      isDirty={isDirty}
    >
      {(requestClose) => (
        <form noValidate onSubmit={handleSubmit(submit)} className="flex flex-col">
          <FormBody className="gap-3.5">
            <div className="grid grid-cols-2 gap-2.5">
              <FormField label="Nhạc cụ" htmlFor="sheet-instrument" required error={errors.instrumentId?.message}>
                <select
                  {...register("instrumentId", {
                    onChange: (event: { target: { value: string } }) => {
                      const next = mainRuleFor(event.target.value, sheets, editing);
                      if (!next.canBeMain) setValue("isMain", false);
                    },
                  })}
                  id="sheet-instrument"
                  className={fieldClass(Boolean(errors.instrumentId), "h-[46px]")}
                >
                  <option value="">Chọn nhạc cụ</option>
                  {instrumentOptions.map((instrument) => (
                    <option key={instrument.id} value={instrument.id}>
                      {instrument.name}
                    </option>
                  ))}
                </select>
              </FormField>
              <FormField label="Trình độ" htmlFor="sheet-level" required error={errors.levelId?.message}>
                <select
                  {...register("levelId")}
                  id="sheet-level"
                  className={fieldClass(Boolean(errors.levelId), "h-[46px]")}
                >
                  {levels.map((option) => (
                    <option key={option.value} value={option.value}>
                      {option.label}
                    </option>
                  ))}
                </select>
              </FormField>
            </div>

            <FormField
              label="Loại bản"
              error={errors.isMain?.message}
              hint={`${kindHint} Mỗi bài, mỗi nhạc cụ chỉ có 1 bản chính.`}
            >
              <ChoiceCards<SheetKind>
                name="sheet-kind"
                label="Loại bản"
                value={isMain ? "main" : "variant"}
                options={[
                  { value: "main", label: "Bản chính", disabled: !rule.canBeMain },
                  { value: "variant", label: "Theo độ khó" },
                ]}
                onChange={(kind) => setValue("isMain", kind === "main", { shouldValidate: true, shouldDirty: true })}
              />
            </FormField>

            <FormField
              label="Tên bản"
              htmlFor="sheet-name"
              required
              hint={isNameLocked ? "Bản chính được đặt tên tự động" : "1–100 ký tự · không trùng trong cùng bài"}
              error={errors.name?.message}
            >
              <input
                {...register("name")}
                id="sheet-name"
                maxLength={100}
                readOnly={isNameLocked}
                placeholder={`${instrumentName} - bản cơ bản`}
                className={fieldClass(
                  Boolean(errors.name),
                  cn("h-[46px]", isNameLocked && "cursor-not-allowed bg-bvc-soft text-bvc-muted")
                )}
              />
            </FormField>

            <FormField
              label="Mô tả"
              htmlFor="sheet-description"
              hint="Tối đa 500 ký tự"
              error={errors.description?.message}
            >
              <textarea
                {...register("description")}
                id="sheet-description"
                rows={2}
                maxLength={500}
                className={fieldClass(Boolean(errors.description), "resize-none py-2.5")}
              />
            </FormField>

            <FormField
              label="File bản nhạc"
              required
              hint="PDF, PNG hoặc JPG · theo cấu hình Admin"
              error={errors.sheetFile?.message}
            >
              <FileField
                ariaLabel="Chọn file bản nhạc"
                accept={FILE_RULES.sheet.accept}
                icon={<FileText className="size-4" strokeWidth={1.8} />}
                emptyLabel="Chọn file PDF, PNG, JPG"
                currentName={sheetFile?.name ?? existingFiles?.sheet?.name}
                currentMeta={formatFileSize(sheetFile?.size ?? existingFiles?.sheet?.sizeBytes)}
                hasError={Boolean(errors.sheetFile)}
                onSelect={(file) => setValue("sheetFile", file, { shouldValidate: true, shouldDirty: true })}
              />
            </FormField>

            <FormField
              label="Bản thu mẫu"
              required={isMain && visibility === "PUBLIC"}
              hint="Bắt buộc với bản chính khi công khai, tùy chọn với bản theo độ khó"
              error={errors.referenceRecording?.message}
            >
              <ReferenceRecordingField
                accept={FILE_RULES.recording.accept}
                fileName={recordingFile?.name ?? existingFiles?.audio?.name}
                fileMeta={recordingDuration !== undefined ? formatDuration(recordingDuration) : undefined}
                hasError={Boolean(errors.referenceRecording)}
                canRecord={!editing}
                onPick={(file) => setValue("referenceRecording", file, { shouldValidate: true, shouldDirty: true })}
                onRecord={() => {
                  saveSheetDraft(getValues());
                  // Đánh dấu mục lịch sử hiện tại để nút Back của trình duyệt cũng khôi phục được form
                  navigate(location.pathname + location.search, { replace: true, state: { resumeDraft: true } });
                  navigate(`/songs/${song.id}/sheets/record?instrumentId=${encodeURIComponent(instrumentId)}`);
                }}
              />
            </FormField>

            <FormField label="Video hướng dẫn" hint="Không bắt buộc · MP4" error={errors.tutorialVideo?.message}>
              <FileField
                ariaLabel="Chọn video hướng dẫn"
                accept={FILE_RULES.video.accept}
                icon={<Video className="size-4" strokeWidth={1.8} />}
                emptyLabel="Chọn file MP4"
                currentName={videoFile?.name ?? existingFiles?.video?.name}
                hasError={Boolean(errors.tutorialVideo)}
                onSelect={(file) => setValue("tutorialVideo", file, { shouldValidate: true, shouldDirty: true })}
              />
            </FormField>

            <div className="flex items-baseline justify-between rounded-[13px] bg-bvc-surface px-3.5 py-2.5">
              <span className="text-[13.5px] font-medium text-bvc-ink">Thời lượng</span>
              <span className="text-right text-[12.5px] text-bvc-muted">
                {recordingFile ? (
                  "Tự tính sau khi lưu"
                ) : recordingDuration !== undefined ? (
                  <span className="font-bvc-mono text-bvc-ink">{formatDuration(recordingDuration)}</span>
                ) : (
                  "Tự tính khi có bản thu mẫu"
                )}
              </span>
            </div>

            <FormField
              label="Hiển thị"
              hint={editing?.canChangeVisibility === false ? LIBRARY_MESSAGES.hiddenByAdmin : undefined}
              error={errors.visibility?.message}
            >
              <ChoiceCards
                name="sheet-visibility"
                label="Hiển thị"
                value={visibility}
                options={EDITABLE_VISIBILITY_OPTIONS}
                disabled={editing?.canChangeVisibility === false}
                onChange={(next) => setValue("visibility", next, { shouldValidate: true, shouldDirty: true })}
              />
            </FormField>

            {submitError && (
              <p
                role="alert"
                className="rounded-[13px] bg-bvc-accent-tint px-3.5 py-3 text-[13px] text-bvc-accent-text"
              >
                {submitError}
              </p>
            )}
          </FormBody>
          <FormFooter>
            <ActionButton variant="secondary" onClick={requestClose}>
              Hủy
            </ActionButton>
            <ActionButton type="submit" isLoading={isSubmitting}>
              Lưu
            </ActionButton>
          </FormFooter>
        </form>
      )}
    </FormDialog>
  );
}
