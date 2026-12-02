# Danh sách nốt cần chơi trong thẻ Tuner (trang thu âm)

Ngày: 2026-12-02 · Kích thước: thay đổi nhỏ

## Mục đích

Trang `/practice/sheets/:sheetId/record` hiện chỉ hiện một nốt "Cần chơi" kèm chữ "Đúng nốt / Lệch nốt / Chưa đánh / Nghỉ".
Người học cần thấy trước nốt sắp tới và nhìn lại vài nốt vừa chơi, đánh giá bằng màu cho tối giản thay vì đọc chữ.

## Mục tiêu

- Thay `NoteCheckStrip` bằng danh sách dọc 5 dòng: 2 nốt trước, nốt hiện tại (dòng giữa), 2 nốt sau.
- Trạng thái thể hiện bằng màu của nốt, bỏ chữ chú thích.
- Desktop: bản thu mẫu co lại rộng bằng thẻ Nhịp; thẻ Tuner kéo dài xuống ngang hàng để chứa 5 dòng.

## Không làm

- Không lưu kết quả kiểm tra nốt (vẫn chỉ để hiển thị).
- Không đổi bố cục điện thoại ngoài phần thẻ Tuner.
- Không đổi khung timeline của chế độ luyện đoạn (vẫn rộng hết cỡ).

## Cách làm đã chọn

Đã cân nhắc dãy ngang (trôi sang trái) và dãy dọc (trôi lên). Chọn **dọc** vì hợp với điện thoại hơn.

## Hành vi

### Danh sách 5 dòng

```
   Si    ← nốt đã qua, giữ màu đã chốt
   Đô    ← nốt đã qua
 ● Rê    ← nốt hiện tại: to nhất, màu cập nhật trực tiếp
   Mi    ← sắp tới, màu trung tính
   Pha
```

- Luôn đủ 5 dòng. Đầu bài và cuối bài, dòng không có nốt để trống nhưng giữ chỗ, thẻ không co lại.
- Dòng giữa là nốt đã bắt đầu gần nhất (`start <= t`). Khi nốt tiếp theo bắt đầu, dãy trượt lên một dòng (chuyển động ~200 ms, tôn trọng `prefers-reduced-motion`).
- Lúc nghỉ giữa hai nốt: dòng giữa vẫn là nốt vừa chơi, với màu đã chốt; chỉ khi nốt tiếp theo bắt đầu mới trượt lên.
- Trước nốt đầu tiên: dòng giữa và 2 dòng trên trống, 2 dòng dưới là 2 nốt đầu bài.
- Mỗi dòng hiển thị như dải hiện tại: tên nốt Việt (`vn`, vd. "Rê") kèm tên quốc tế có quãng tám (`en`, vd. "D4") chữ nhỏ bên cạnh. Số quãng tám trong `en` giúp phân biệt Rê4 với Rê5.

### Màu

So theo cent so với **đúng nốt bản mẫu, có xét quãng tám**: độ lệch = 100 × (midi đo được dạng thực − midi bản mẫu), không quy về cùng quãng. Đánh Rê5 khi bản mẫu là Rê4 (lệch 1200 cent) là đỏ. Đây là thay đổi so với hiện tại (đang gộp quãng tám qua `isSameNoteName`).

| Màu                      | Điều kiện (trong khoảng ±150 ms quanh nốt, như hiện tại) |
| ------------------------ | -------------------------------------------------------- |
| Xanh (`--color-bvc-ok`)  | ≥ 2 khung lệch trong ±10 cent (`TUNER_TOLERANCE_CENTS`)  |
| Vàng (cảnh báo)          | không đạt xanh, ≥ 2 khung lệch trong ±50 cent            |
| Đỏ (`--color-bvc-error`) | không đạt vàng, có nghe tiếng (≥ 2 khung có cao độ)      |
| Xám                      | chưa đánh / nốt đã qua mà không nghe thấy                |

- Nốt hiện tại đổi màu trực tiếp theo mức tốt nhất đạt được tới lúc đó; khi nó không còn là nốt hiện tại, màu chốt lại.
- Nốt sắp tới: màu trung tính (không phải trạng thái).
- Số khung tối thiểu dùng chung `NOTE_CHECK_MIN_HIT_FRAMES` (2) cho cả ba mức, để một khung nhiễu không đổi màu.
- Mỗi dòng có `aria-label` (vd. "Rê 4, đúng nốt"); khung danh sách giữ `role="status"`/`aria-live="polite"` nhưng chỉ đọc nốt hiện tại để không ồn.

### Bố cục desktop (từ `md`)

```
┌──────────────┬────────┐
│ Nhịp         │ Tuner  │
├──────────────┤ (kéo   │
│ Bản thu mẫu  │  dài)  │
└──────────────┴────────┘
│ Ghi âm                │
```

- Bản thu mẫu chuyển vào cột trái dưới thẻ Nhịp; thẻ Tuner chiếm cột phải, trải 2 hàng.
- Khi đếm nhịp / đang ghi bản thu mẫu vẫn bị ẩn như hiện tại; lúc đó thẻ Nhịp giãn cao bằng thẻ Tuner (đã có `h-full`).
- Khi không có bản thu mẫu (hoặc ở chế độ đoạn, hoặc chế độ tải file) bố cục về như cũ: Nhịp | Tuner một hàng.
- Điện thoại: giữ thứ tự hiện tại.

## Phần code bị ảnh hưởng

- `src/features/practice/utils/noteCheck.ts`: thêm hàm thuần tính độ lệch cent có xét quãng tám (bỏ dùng `isSameNoteName` cho phần chấm), phân mức (xanh/vàng/đỏ/xám) từ bộ đếm khung, và chọn cửa sổ 5 nốt quanh nốt đã bắt đầu gần nhất (có ô trống).
- `src/features/practice/hooks/useNoteCheck.ts`: đếm khung theo từng nốt cho 3 mức (≤10, ≤50, có tiếng) thay cho đếm khớp tên nốt; trả về cửa sổ 5 dòng thay cho một nốt.
- `src/features/practice/components/TunerCard.tsx`: thay `NoteCheckStrip` bằng danh sách dọc; bỏ `STATUS_TEXT`.
- `src/features/practice/pages/RecordPage.tsx`: lưới desktop đặt bản thu mẫu dưới thẻ Nhịp, Tuner trải 2 hàng.
- `src/features/practice/__tests__/noteCheck.test.ts`: test cho cửa sổ 5 nốt (đầu bài, giữa, nghỉ, cuối bài) và phân màu (gồm sai quãng tám → đỏ, biên 10/50 cent).

## Rủi ro đã chấp nhận

- Máy đo cao độ có thể nhận nhầm âm bồi (quãng tám trên) với đàn bầu, làm một số nốt đánh đúng bị đỏ. Người dùng chọn chấm đúng quãng dù vậy.

## Để người làm tự quyết

- Mã màu vàng cụ thể (ưu tiên token cảnh báo có sẵn trong theme, nếu không có thì thêm token mới).
- Kích chữ từng dòng và độ mờ của các dòng ngoài, miễn dòng giữa nổi bật nhất và thẻ không cao quá mức cần thiết.
- Cách hiện thực chuyển động trượt.
