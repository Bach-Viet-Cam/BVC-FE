import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { UserCheck } from "lucide-react";
import { DesktopPageHeader } from "@/shared/components/bvc";
import { EmptyState } from "@/shared/components/bvc/EmptyState";
import { SearchField } from "@/shared/components/bvc/SearchField";
import { TeacherScreen } from "@/shared/components/bvc/TeacherScreen";
import { TABLE_STYLES } from "@/shared/components/bvc/tableStyles";
import { actionButtonClass } from "@/shared/components/bvc/actionButtonStyles";
import { FilterSelect } from "@/features/classes/components/FilterSelect";
import { classesApi } from "@/features/classes/api/classesApi";
import { useLecturerClasses } from "@/features/classes/hooks/useLecturerClasses";
import { CLASS_STATUS_LABELS } from "@/features/classes/utils/classFormat";
import { useApiQuery } from "@/shared/hooks/useApiQuery";

const NO_CLASS = "";

// UC-08.6 Đánh giá sinh viên: chọn lớp và sinh viên, rồi mở màn Thống kê sinh viên (#21),
// nơi giảng viên xem điểm và viết "Đánh giá chung".
export function StudentReviewPage() {
  const { classes, isLoading: isClassesLoading } = useLecturerClasses();
  const [pickedClassId, setPickedClassId] = useState<string>(NO_CLASS);
  const [search, setSearch] = useState("");

  // Mặc định là lớp đang hoạt động đầu tiên, không có thì lớp đầu tiên
  const classId = pickedClassId || (classes.find((item) => item.status === "ACTIVE") ?? classes[0])?.id || NO_CLASS;

  const {
    data: members,
    error,
    isLoading: isMembersLoading,
  } = useApiQuery(
    classId ? `student-review-members:${classId}` : null,
    async () => (await classesApi.listMembers(classId, { accountStatus: "ALL", limit: 200 })).data.data
  );

  const rows = useMemo(() => {
    const keyword = search.trim().toLowerCase();
    const items = members?.items ?? [];
    if (!keyword) return items;
    return items.filter((member) =>
      [member.fullName, member.studentCode ?? "", member.email].some((value) => value.toLowerCase().includes(keyword))
    );
  }, [members, search]);

  const classOptions = classes.map((item) => ({
    value: item.id,
    label: `${item.name} (${item.cohort}) · ${CLASS_STATUS_LABELS[item.status]}`,
  }));

  return (
    <TeacherScreen>
      <DesktopPageHeader breadcrumb="Lớp học" title="Đánh giá sinh viên" />
      <div className="flex flex-col gap-4 px-[18px] py-[20px] md:px-[32px]">
        {!isClassesLoading && classes.length === 0 ? (
          <EmptyState
            icon={<UserCheck className="size-8" strokeWidth={1.5} />}
            title="Bạn chưa có lớp học nào"
            actions={
              <Link to="/teacher/classes" className={actionButtonClass("primary", "md", "hover:text-white")}>
                Đến danh sách lớp
              </Link>
            }
          />
        ) : (
          <>
            <div className="flex flex-wrap items-center gap-3">
              <FilterSelect
                label="Lớp"
                value={classId}
                allValue={NO_CLASS}
                options={classOptions}
                onChange={(value) => {
                  setPickedClassId(value);
                  setSearch("");
                }}
              />
              <SearchField
                value={search}
                onChange={setSearch}
                label="Tìm sinh viên"
                placeholder="Tìm theo tên, mã sinh viên hoặc email"
                className="min-h-[44px] w-full max-w-[360px]"
              />
            </div>

            {error ? (
              <EmptyState title="Tải danh sách sinh viên thất bại. Vui lòng thử lại." />
            ) : isClassesLoading || (classId && isMembersLoading && !members) ? (
              <p className="text-sm text-bvc-muted">Đang tải danh sách sinh viên…</p>
            ) : rows.length === 0 ? (
              <EmptyState
                icon={<UserCheck className="size-8" strokeWidth={1.5} />}
                title={search ? "Không tìm thấy sinh viên phù hợp." : "Lớp này chưa có sinh viên."}
              />
            ) : (
              <div className={TABLE_STYLES.frame}>
                <table className={TABLE_STYLES.table}>
                  <thead>
                    <tr className={TABLE_STYLES.headRow}>
                      <th className={TABLE_STYLES.headCell}>Họ tên</th>
                      <th className={TABLE_STYLES.headCell}>Mã sinh viên</th>
                      <th className={TABLE_STYLES.headCell}>Email</th>
                      <th className={TABLE_STYLES.headCell}>
                        <span className="sr-only">Thao tác</span>
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    {rows.map((member) => (
                      <tr key={member.studentId} className={TABLE_STYLES.row}>
                        <td className={TABLE_STYLES.cell}>{member.fullName}</td>
                        <td className={TABLE_STYLES.cell}>{member.studentCode ?? "—"}</td>
                        <td className={TABLE_STYLES.cell}>{member.email}</td>
                        <td className={`${TABLE_STYLES.cell} text-right`}>
                          <Link
                            to={`/teacher/classes/${encodeURIComponent(classId)}/students/${encodeURIComponent(member.studentId)}`}
                            className={actionButtonClass("secondary", "md")}
                          >
                            Đánh giá
                          </Link>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </>
        )}
      </div>
    </TeacherScreen>
  );
}
