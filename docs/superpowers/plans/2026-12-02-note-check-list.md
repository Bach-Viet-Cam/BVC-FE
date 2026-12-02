# Danh sách nốt cần chơi — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Thay dải "Cần chơi" một nốt trong thẻ Tuner bằng danh sách dọc 5 nốt (2 trước · hiện tại · 2 sau) tô màu theo độ lệch cent có xét quãng tám, và đặt bản thu mẫu dưới thẻ Nhịp trên desktop.

**Architecture:** Toàn bộ logic chấm (đếm khung theo mức cent, phân màu, chọn cửa sổ 5 nốt) là hàm thuần trong `utils/noteCheck.ts`, có test. `useNoteCheck` chỉ nối luồng cao độ với các hàm đó và trả về 5 dòng. `TunerCard` vẽ danh sách. `RecordPage` đổi lưới desktop.

**Tech Stack:** React 19 + TypeScript, Tailwind v4 (token `--color-bvc-*` trong `src/index.css`), Vitest + Testing Library.

**Spec:** `docs/superpowers/specs/2026-12-02-note-check-list-design.md`

## Global Constraints

- Ngưỡng xanh: |cent| ≤ 10 (`TUNER_TOLERANCE_CENTS`). Ngưỡng vàng: |cent| ≤ 50 (thêm hằng `NOTE_CHECK_NEAR_CENTS = 50`). Cả hai biên tính là đạt (≤).
- Cent = 100 × (midi đo được dạng thực − midi bản mẫu), **có xét quãng tám** (không modulo 12).
- Mỗi mức cần ≥ `NOTE_CHECK_MIN_HIT_FRAMES` (2) khung.
- Cửa sổ khớp thời gian giữ ±150 ms (`NOTE_CHECK_TOLERANCE_S`).
- Màu: xanh `var(--color-bvc-ok)`, vàng `var(--color-bvc-warn)`, đỏ `var(--color-bvc-error)`, xám `var(--color-bvc-bar)`; nốt sắp tới màu trung tính (trắng mờ trên nền `bg-bvc-ink`).
- Luôn 5 dòng, ô trống giữ chiều cao. Dòng hiển thị `vn` (vd. "Rê") + `en` nhỏ bên cạnh (vd. "D4").
- Bỏ hết chữ "Đúng nốt / Lệch nốt / Chưa đánh / Nghỉ".
- Chuyển động trượt ~200 ms, tắt khi `prefers-reduced-motion` (`motion-reduce:transition-none`).
- Theo `docs/RULES.md`; comment tiếng Việt như code hiện có.
- Commit **không** thêm dòng `Co-Authored-By: Claude` hay "Generated with Claude Code".
- Làm trên nhánh `feat/note-check-list` tách từ `uat`.

## Review Focus

- Nốt bị bỏ qua (im lặng suốt nốt) nhưng nốt kế được đánh sớm trong 150 ms trước khi nốt cũ hết → nốt bỏ qua phải **xám**, không đỏ. Test ở Task 1 (`recordFrame` không cộng "có tiếng" cho nốt cũ khi khung đã khớp nốt kế).
- Đánh đúng tên nốt nhưng sai quãng (Rê5 khi mẫu Rê4) → đỏ. Test ở Task 1.
- Lúc nghỉ giữa hai nốt, dòng giữa vẫn là nốt vừa chơi, không nhảy trước. Test ở Task 1 (`currentNoteIndex` trong khoảng nghỉ).
- Đầu bài (chưa tới nốt đầu) và cuối bài: vẫn 5 dòng, đúng vị trí ô trống. Test ở Task 1 (`noteWindow`) và Task 2 (render 5 dòng).
- Trang Hoà tấu (`EnsemblePage`/`EnsemblePreparation`) dùng chung `TunerCard` + `useNoteCheck` nên cũng nhận danh sách mới — phải typecheck và hiển thị bình thường. Kiểm ở Task 2 bằng `npm run typecheck`.

---

### Task 1: Logic chấm và cửa sổ 5 nốt

**Files:**

- Modify: `src/features/practice/utils/noteCheck.ts`
- Modify: `src/features/practice/constants/practiceConstants.ts` (thêm `NOTE_CHECK_NEAR_CENTS = 50` cạnh các hằng `NOTE_CHECK_*`)
- Test: `src/features/practice/__tests__/noteCheck.test.ts`
- Cũng commit: `docs/superpowers/specs/2026-12-02-note-check-list-design.md`, file plan này

**Interfaces:**

- Produces (trong `utils/noteCheck.ts`):
  - `export type NoteGrade = "correct" | "near" | "wrong" | "waiting";`
  - `export interface NoteHits { tight: number; near: number; heard: number }` — số khung ≤10 cent, ≤50 cent (gồm cả tight), có cao độ.
  - `export function currentNoteIndex(notes: ExpectedNote[], t: number): number` — nốt đã bắt đầu gần nhất (`start <= t`), -1 trước nốt đầu. (Đổi tên và export `lastStartedIndex`.)
  - `export function noteWindow(currentIndex: number, total: number): (number | null)[]` — luôn dài 5: chỉ số `currentIndex-2 … currentIndex+2`, `null` nếu ngoài `[0, total)`.
  - `export function recordFrame(hits: Map<number, NoteHits>, notes: ExpectedNote[], t: number, midiFloat: number, toleranceSec: number): void` — với mỗi nốt trong `notesNear(notes, t, toleranceSec)`: cộng `tight`/`near` theo |cent|; cộng `heard` **chỉ khi** `note.start <= t < note.start + note.dur` **và** khung không lệch ≤50 cent so với một nốt khác trong `notesNear` (khung đã thuộc về nốt khác thì không tính là đánh sai nốt này).
  - `export function gradeNote(hits: NoteHits | undefined, minFrames: number): NoteGrade` — tight≥min → `correct`; near≥min → `near`; heard≥min → `wrong`; còn lại `waiting`.
  - Giữ `notesNear`. Giữ tạm `soundingNoteIndex`, `isSameNoteName`, `noteCheckStatus`, `NoteCheckStatus` (Task 2 xoá).

- [ ] **Step 1: Tạo nhánh**

```bash
git checkout uat && git pull && git checkout -b feat/note-check-list
```

- [ ] **Step 2: Viết test thất bại** — thêm vào `noteCheck.test.ts` (dùng lại mảng `notes` có sẵn: G4@1–1.5, A4@1.5–2, B4@3–4)

```ts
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
```

- [ ] **Step 3: Chạy test, xác nhận thất bại**

Run: `npx vitest run src/features/practice/__tests__/noteCheck.test.ts`
Expected: FAIL — `currentNoteIndex`/`noteWindow`/`recordFrame`/`gradeNote` không được export.

- [ ] **Step 4: Cài đặt các hàm trong Interfaces** vào `noteCheck.ts`, thêm hằng `NOTE_CHECK_NEAR_CENTS`. `recordFrame` đọc `TUNER_TOLERANCE_CENTS` và `NOTE_CHECK_NEAR_CENTS` từ `practiceConstants`.

- [ ] **Step 5: Chạy test, xác nhận qua**

Run: `npx vitest run src/features/practice/__tests__/noteCheck.test.ts`
Expected: PASS toàn bộ (cả test cũ).

- [ ] **Step 6: Commit**

```bash
git add docs/superpowers/specs/2026-12-02-note-check-list-design.md docs/superpowers/plans/2026-12-02-note-check-list.md src/features/practice/utils/noteCheck.ts src/features/practice/constants/practiceConstants.ts src/features/practice/__tests__/noteCheck.test.ts
git commit -m "feat(practice): chấm nốt theo cent có xét quãng tám và cửa sổ 5 nốt"
```

---

### Task 2: Hook trả về 5 dòng và danh sách trong thẻ Tuner

**Files:**

- Modify: `src/features/practice/hooks/useNoteCheck.ts`
- Modify: `src/features/practice/components/TunerCard.tsx` (thay `NoteCheckStrip`, xoá `STATUS_TEXT`/`STATUS_COLOR`)
- Modify: `src/features/practice/utils/noteCheck.ts` (xoá `soundingNoteIndex`, `isSameNoteName`, `noteCheckStatus`, `NoteCheckStatus`, `NoteStatusInput`)
- Modify: `src/features/practice/__tests__/noteCheck.test.ts` (xoá 3 test cũ của các hàm bị xoá)
- Create: `src/features/practice/__tests__/NoteCheckList.test.tsx`

**Interfaces:**

- Consumes: Task 1 (`currentNoteIndex`, `noteWindow`, `recordFrame`, `gradeNote`, `NoteGrade`, `NoteHits`).
- Produces (trong `hooks/useNoteCheck.ts`, thay `NoteCheckReading` cũ):
  ```ts
  export interface NoteCheckRow {
    index: number;
    note: NoteInfo;
    grade: NoteGrade;
  }
  export interface NoteCheckReading {
    rows: (NoteCheckRow | null)[];
  } // luôn 5 phần tử, rows[2] là nốt hiện tại
  ```
- Produces (trong `components/TunerCard.tsx`): `export function NoteCheckList({ reading }: { reading: NoteCheckReading })`, được `TunerCard` render ở chỗ `NoteCheckStrip` cũ.

- [ ] **Step 1: Viết test thất bại** `NoteCheckList.test.tsx`

```tsx
const row = (index: number, vn: string, en: string, grade: NoteGrade) => ({ index, note: { vn, en, f: 0 }, grade });

it("luôn 5 dòng, dòng trống vẫn có mặt", () => {
  render(
    <NoteCheckList
      reading={{ rows: [null, null, row(0, "Sol", "G4", "waiting"), row(1, "La", "A4", "waiting"), null] }}
    />
  );
  expect(screen.getAllByTestId("note-check-row")).toHaveLength(5);
  expect(screen.getByText("Sol")).toBeInTheDocument();
  expect(screen.getByText("G4")).toBeInTheDocument();
});

it("không còn chữ trạng thái; trạng thái nằm ở aria-label có quãng tám", () => {
  render(
    <NoteCheckList
      reading={{
        rows: [row(0, "Sol", "G4", "correct"), row(1, "La", "A4", "wrong"), row(2, "Si", "B4", "near"), null, null],
      }}
    />
  );
  expect(screen.queryByText(/Đúng nốt|Lệch nốt|Chưa đánh|Nghỉ/)).toBeNull();
  expect(screen.getByLabelText("Si 4, lệch ít")).toBeInTheDocument();
});

it("chỉ đọc nốt hiện tại cho trình đọc màn hình", () => {
  render(
    <NoteCheckList
      reading={{ rows: [null, null, row(0, "Sol", "G4", "correct"), row(1, "La", "A4", "waiting"), null] }}
    />
  );
  expect(screen.getByRole("status")).toHaveTextContent("Sol 4, đúng nốt");
});
```

Nhãn aria theo grade: `correct` → "đúng nốt", `near` → "lệch ít", `wrong` → "lệch nốt", `waiting` → "chưa đánh". Số quãng tám lấy từ `en` (phần số ở cuối). Vùng `role="status"` `aria-live="polite"` là một phần tử `sr-only` chỉ chứa nhãn của `rows[2]` (rỗng khi null); các dòng tự thân không nằm trong live region.

- [ ] **Step 2: Chạy test, xác nhận thất bại**

Run: `npx vitest run src/features/practice/__tests__/NoteCheckList.test.tsx`
Expected: FAIL — `NoteCheckList` không được export.

- [ ] **Step 3: Viết lại `useNoteCheck`**: subscribe gọi `recordFrame(hits, notes, t, hzToMidiFloat(frame.hz), NOTE_CHECK_TOLERANCE_S)` (bỏ `recent`, `NOTE_CHECK_RECENT_S` nếu không còn dùng thì xoá hằng). Timer mỗi `NOTE_CHECK_TICK_MS`: `noteWindow(currentNoteIndex(notes, t), notes.length)` → map sang `NoteCheckRow` với `midiToNoteInfo(notes[i].midi)` và `gradeNote(hits.get(i), NOTE_CHECK_MIN_HIT_FRAMES)`. Chỉ `setReading` khi nốt hiện tại hoặc grade của một dòng thay đổi.

- [ ] **Step 4: Viết `NoteCheckList`** thay `NoteCheckStrip` trong `TunerCard.tsx`: khối nền `bg-bvc-ink` bo `rounded-bvc-lg` như cũ, 5 dòng chiều cao cố định (`data-testid="note-check-row"`); dòng giữa chữ to nhất (cỡ chữ hiện tại `text-xl md:text-2xl`), các dòng ngoài nhỏ và mờ dần. Dòng 0–2 tô `color` theo grade (bảng màu trong Global Constraints), dòng 3–4 trắng mờ. Trượt: khi `rows[2]?.index` tăng, dịch khối lên một dòng bằng `transition-transform duration-200 motion-reduce:transition-none` (cách hiện thực tuỳ người làm). Bỏ prop `compact` khỏi phần này nếu không còn cần.

- [ ] **Step 5: Xoá hàm cũ** trong `noteCheck.ts` và 3 test của chúng (`soundingNoteIndex`, `isSameNoteName`, `noteCheckStatus`).

- [ ] **Step 6: Chạy test, typecheck, lint**

Run: `npx vitest run src/features/practice && npm run typecheck && npm run lint`
Expected: PASS, không lỗi kiểu (gồm `EnsemblePage.tsx`, `EnsemblePreparation.tsx`), không lỗi lint.

- [ ] **Step 7: Commit**

```bash
git add src/features/practice
git commit -m "feat(practice): danh sách 5 nốt tô màu trong thẻ Tuner"
```

---

### Task 3: Bản thu mẫu dưới thẻ Nhịp trên desktop

**Files:**

- Modify: `src/features/practice/pages/RecordPage.tsx:392-484`
- Test: `src/features/practice/__tests__/RecordPageSegment.test.tsx` (chạy lại, không sửa nếu vẫn qua)

**Interfaces:**

- Consumes: không.
- Produces: không.

- [ ] **Step 1: Đổi lưới** — tách điều kiện hiện có của bản thu mẫu (`!segmentMode && showAdvanced && referenceAudio && mode === "record" && (rec === "idle" || rec === "preview")`) thành `const referenceShown = ...`. Chuyển khối `ReferenceAudioPlayer` vào trong lưới `md:grid` (ngay sau khối `TempoCard`) với `md:order-3 md:col-start-1`. Khi `referenceShown && tunerShown`, khối bọc `TunerCard` thêm `md:row-span-2`. Thứ tự DOM trên điện thoại giữ nguyên: Tuner → nút "Xem nâng cao" → Nhịp → Bản thu mẫu. Khung timeline chế độ đoạn giữ nguyên chỗ cũ.

- [ ] **Step 2: Chạy test và typecheck**

Run: `npx vitest run src/features/practice && npm run typecheck && npm run lint`
Expected: PASS.

- [ ] **Step 3: Kiểm tra trực quan** — `npm run dev`, mở `/practice/sheets/<id>/record`:
  - Desktop ≥768px, chưa ghi: Nhịp trên, Bản thu mẫu dưới cùng cột trái; Tuner cột phải cao ngang cả hai; danh sách 5 dòng.
  - Bấm ghi: bản thu mẫu ẩn, thẻ Nhịp giãn cao bằng Tuner; danh sách trượt lên theo nốt, màu đổi.
  - Điện thoại (375px, "Xem nâng cao"): thứ tự như cũ, danh sách 5 dòng không tràn.
  - Bật "giảm chuyển động" của hệ điều hành: không có hiệu ứng trượt.
  - Trang Hoà tấu: thẻ Tuner vẫn hiển thị đúng.

- [ ] **Step 4: Commit**

```bash
git add src/features/practice/pages/RecordPage.tsx
git commit -m "feat(practice): đặt bản thu mẫu dưới thẻ Nhịp trên desktop"
```
