import React, { useState } from 'react';
import {
  AlertTriangle,
  Award,
  BookOpen,
  Briefcase,
  CheckCircle2,
  Compass,
  Database,
  FileWarning,
  GraduationCap,
  Link2,
  Lock,
  Radio,
  Send,
  ShieldCheck,
} from 'lucide-react';
import type {
  AppealTicket,
  Student360Dto,
  StudentXref,
  UserRole,
} from '../types/sss';

interface Student360ViewProps {
  student: Student360Dto;
  allStudents: Student360Dto[];
  xrefs: StudentXref[];
  role: UserRole;
  onSelectStudent: (studentId: string) => void;
  onSimulateLmsEvent: (studentId: string) => void;
  onSubmitAppeal: (appeal: Omit<AppealTicket, 'id' | 'submittedAt' | 'status'>) => void;
  onFetchLive360?: (studentId: string) => Promise<void>;
  isLiveMode: boolean;
}

const riskConfig = {
  LOW: {
    label: 'An toàn (LOW)',
    rule: 'Đạt chuẩn học vụ',
    tagClass: 'tag-safe',
  },
  MEDIUM: {
    label: 'Nhắc nhở sớm (MEDIUM)',
    rule: 'Rule BR-01 — Cảnh báo sớm qua App',
    tagClass: 'tag-warn',
  },
  HIGH: {
    label: 'Nguy cơ cao (HIGH)',
    rule: 'Rule BR-02/03 — Chờ thẩm định CVHT',
    tagClass: 'tag-danger',
  },
};

function isAbsenceEvent(eventType: string): boolean {
  return eventType === 'ABSENCE' || eventType === 'ABSENCE_WARNING';
}

export const Student360View: React.FC<Student360ViewProps> = ({
  student,
  allStudents,
  xrefs,
  role,
  onSelectStudent,
  onSimulateLmsEvent,
  onSubmitAppeal,
  onFetchLive360,
  isLiveMode,
}) => {
  const [showAppealForm, setShowAppealForm] = useState(false);
  const [appealReason, setAppealReason] = useState('');
  const [appealDays, setAppealDays] = useState<number>(2);
  const [appealNotice, setAppealNotice] = useState<string>('');
  const [loadingLive, setLoadingLive] = useState(false);

  const studentXrefs = xrefs.filter((x) => x.studentId === student.studentId);
  const risk = riskConfig[student.academicRiskLevel] || riskConfig.LOW;
  const displayName = student.name || `Sinh viên ${student.studentId}`;
  const monogram = displayName.trim().split(/\s+/).slice(-1)[0]?.[0]?.toUpperCase() || 'S';

  const handleAppealSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!appealReason.trim()) return;
    onSubmitAppeal({
      studentId: student.studentId,
      studentName: displayName,
      warningId: `WARN-20261-${student.studentId.slice(-3)}`,
      reason: appealReason.trim(),
      evidenceFile: 'minh_chung_khieu_nai.pdf',
      daysSinceNotice: appealDays,
    });
    if (appealDays <= 7) {
      setAppealNotice(
        `Đã tiếp nhận đơn khiếu nại (${appealDays} ngày ≤ 7 ngày, hợp lệ theo BR-04). Hệ thống đã gắn cờ tạm hoãn cảnh báo và chuyển Ban Đào tạo thẩm tra tại GW-2.3.`
      );
    } else {
      setAppealNotice(
        `GW-2.2 (BR-04): Đơn khiếu nại nộp sau ${appealDays} ngày (> 7 ngày). Hệ thống tự động từ chối do quá hạn và giữ nguyên trạng thái cảnh báo.`
      );
    }
    setAppealReason('');
    setShowAppealForm(false);
  };

  const handleRefreshLive = async () => {
    if (!onFetchLive360) return;
    setLoadingLive(true);
    try {
      await onFetchLive360(student.studentId);
    } finally {
      setLoadingLive(false);
    }
  };

  return (
    <div className="stack">
      {/* Page Header + Controls */}
      <div className="page-header">
        <div>
          <h2 className="page-title">Hồ sơ Sinh viên 360° (Golden Record)</h2>
          <p className="page-subtitle">
            Endpoint <span className="mono">GET /api/students/{student.studentId}/360</span> — Hợp
            nhất 4 nguồn dữ liệu: SIS, Tuyển sinh, LMS và Doanh nghiệp
          </p>
        </div>

        <div className="flex-row">
          {role !== 'STUDENT' && (
            <>
              <label htmlFor="student-360-selector" className="sr-only">
                Chọn sinh viên cần tra cứu
              </label>
              <select
                id="student-360-selector"
                className="select"
                style={{ width: 256 }}
                value={student.studentId}
                onChange={(e) => onSelectStudent(e.target.value)}
              >
                {allStudents.map((s) => (
                  <option key={s.studentId} value={s.studentId}>
                    {s.studentId} — {s.name || s.studentId} ({s.academicRiskLevel})
                  </option>
                ))}
              </select>
            </>
          )}

          <button
            type="button"
            className="btn btn-secondary btn-sm"
            onClick={() => onSimulateLmsEvent(student.studentId)}
            title="Mô phỏng sự kiện LMS đẩy qua Message Queue (ADR 02)"
          >
            <Radio size={14} />
            <span>Bắn Event LMS (ADR 02)</span>
          </button>

          {isLiveMode && onFetchLive360 && (
            <button
              type="button"
              className="btn btn-outline btn-sm"
              onClick={handleRefreshLive}
              disabled={loadingLive}
            >
              {loadingLive ? 'Đang tải API...' : 'Tải lại từ Backend'}
            </button>
          )}
        </div>
      </div>

      {/* Golden Record Summary Panel */}
      <section className="panel" aria-label="Thông tin định danh sinh viên">
        <div className="panel-body">
          <div className="profile-header">
            <div className="profile-identity">
              <div className="profile-monogram" aria-hidden="true">
                {monogram}
              </div>
              <div>
                <div className="flex-row">
                  <h3 style={{ fontSize: 19, fontWeight: 700 }}>{displayName}</h3>
                  <span className="tag tag-neutral mono">MSSV {student.studentId}</span>
                  <span className={`tag ${risk.tagClass}`}>
                    {student.academicRiskLevel === 'LOW' ? (
                      <CheckCircle2 size={13} />
                    ) : (
                      <AlertTriangle size={13} />
                    )}
                    <span>{risk.label}</span>
                  </span>
                </div>

                <div className="profile-meta-list">
                  <span className="profile-meta-item">
                    Ngành: <strong>{student.major}</strong>
                  </span>
                  <span className="profile-meta-item">
                    Lớp: <strong>{student.className}</strong>
                  </span>
                  <span className="profile-meta-item">
                    Khóa: <strong className="tabular">{student.admissionYear}</strong>
                  </span>
                  <span className="profile-meta-item mono">{student.email}</span>
                </div>

                <div className="flex-row" style={{ marginTop: 10 }}>
                  <span
                    className="tag tag-neutral mono"
                    title="SRM Reference Model: Trường national_id (CCCD) được gắn @JsonIgnore tại Student360Dto để chống rò rỉ dữ liệu nhạy cảm (RR-04)"
                  >
                    <Lock size={12} />
                    <span>CCCD đã che: {student.maskedNationalId || '000******000'}</span>
                  </span>
                  <span style={{ fontSize: 12.5, color: 'var(--text-secondary)' }}>{risk.rule}</span>
                </div>
              </div>
            </div>

            {role === 'STUDENT' && (
              <button
                type="button"
                className="btn btn-outline btn-sm"
                onClick={() => setShowAppealForm((v) => !v)}
              >
                <FileWarning size={14} />
                <span>Gửi đơn khiếu nại (BR-04)</span>
              </button>
            )}
          </div>

          {appealNotice && (
            <div
              className={`banner ${
                appealNotice.includes('từ chối') ? 'banner-danger' : 'banner-safe'
              }`}
              style={{ marginTop: 16 }}
              role="status"
            >
              <ShieldCheck size={16} style={{ marginTop: 2 }} />
              <span>{appealNotice}</span>
            </div>
          )}

          {showAppealForm && (
            <form
              onSubmit={handleAppealSubmit}
              style={{
                marginTop: 16,
                padding: 16,
                borderRadius: 6,
                background: 'var(--bg-page)',
                border: '1px solid var(--border)',
              }}
              className="stack-sm"
            >
              <div className="flex-between">
                <strong style={{ fontSize: 13.5 }}>
                  Phiếu khiếu nại điểm / cảnh báo học vụ (BPMN 2 — Kiểm tra GW-2.2)
                </strong>
                <span className="tag tag-warn">Quy định BR-04: Hợp lệ trong vòng ≤ 7 ngày</span>
              </div>

              <div className="grid-2">
                <div>
                  <label htmlFor="appeal-days-input" className="field-label">
                    Số ngày kể từ khi nhận thông báo cảnh báo (test GW-2.2)
                  </label>
                  <input
                    id="appeal-days-input"
                    type="number"
                    min={0}
                    max={30}
                    className="input tabular"
                    value={appealDays}
                    onChange={(e) => setAppealDays(Number(e.target.value))}
                  />
                </div>
                <div>
                  <label htmlFor="appeal-evidence-input" className="field-label">
                    Minh chứng đính kèm
                  </label>
                  <input
                    id="appeal-evidence-input"
                    type="text"
                    className="input mono"
                    value="minh_chung_khieu_nai.pdf"
                    readOnly
                  />
                </div>
              </div>

              <div>
                <label htmlFor="appeal-reason-textarea" className="field-label">
                  Nội dung khiếu nại
                </label>
                <textarea
                  id="appeal-reason-textarea"
                  className="textarea"
                  rows={2}
                  placeholder="Ví dụ: Điểm giữa kỳ đã phúc khảo nhưng chưa đồng bộ từ SIS, hoặc có giấy xác nhận bệnh viện..."
                  value={appealReason}
                  onChange={(e) => setAppealReason(e.target.value)}
                  required
                />
              </div>

              <div className="flex-row" style={{ justifyContent: 'flex-end' }}>
                <button
                  type="button"
                  className="btn btn-outline btn-sm"
                  onClick={() => setShowAppealForm(false)}
                >
                  Hủy
                </button>
                <button type="submit" className="btn btn-primary btn-sm">
                  <Send size={13} />
                  <span>Nộp đơn khiếu nại</span>
                </button>
              </div>
            </form>
          )}
        </div>
      </section>

      {/* 4 Unified Data Blocks */}
      <div className="grid-2">
        {/* Khối 1: Học vụ SIS */}
        <section className="panel">
          <div className="panel-header">
            <div>
              <div className="panel-title">
                <GraduationCap size={16} />
                <span>Khối 1: Học vụ SIS (Source of Truth)</span>
              </div>
              <div className="panel-subtitle">
                Đồng bộ Read-only từ Hệ thống Quản lý Đào tạo
              </div>
            </div>
            <span className="tag tag-neutral mono">SIS</span>
          </div>
          <div className="panel-body">
            <div className="kv-list">
              <div className="kv-row">
                <div className="kv-label">Điểm CPA tích lũy</div>
                <div
                  className="kv-value kv-value-lg"
                  style={{
                    color:
                      (student.cpa ?? 0) < 2.0
                        ? 'var(--danger)'
                        : (student.cpa ?? 0) < 2.5
                          ? 'var(--warn)'
                          : 'var(--safe)',
                  }}
                >
                  {student.cpa !== null ? student.cpa.toFixed(2) : 'Chưa có'} / 4.00
                </div>
              </div>
              <div className="kv-row">
                <div className="kv-label">Trạng thái học vụ</div>
                <div className="kv-value mono">{student.status || 'ACTIVE'}</div>
              </div>
              <div className="kv-row">
                <div className="kv-label">Tín chỉ tích lũy</div>
                <div className="kv-value">{student.creditsEarned ?? 76} TC</div>
              </div>
              <div className="kv-row">
                <div className="kv-label">Tín chỉ nợ đọng</div>
                <div
                  className="kv-value"
                  style={{
                    color: (student.creditsDebt ?? 0) > 12 ? 'var(--danger)' : 'var(--text-primary)',
                  }}
                >
                  {student.creditsDebt ?? 0} TC
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Khối 2: Đầu vào Tuyển sinh */}
        <section className="panel">
          <div className="panel-header">
            <div>
              <div className="panel-title">
                <Award size={16} />
                <span>Khối 2: Đầu vào Tuyển sinh (Admission)</span>
              </div>
              <div className="panel-subtitle">
                Đối soát định danh qua CCCD (ADR 01 — Deterministic Linkage)
              </div>
            </div>
            <span className="tag tag-neutral mono">ADMISSION</span>
          </div>
          <div className="panel-body">
            {student.admission ? (
              <div className="kv-list">
                <div className="kv-row">
                  <div className="kv-label">Điểm trúng tuyển</div>
                  <div className="kv-value kv-value-lg">{student.admission.admissionScore}</div>
                </div>
                <div className="kv-row">
                  <div className="kv-label">Phương thức và tổ hợp</div>
                  <div className="kv-value">
                    {student.admission.admissionMethod} ({student.admission.subjectCombination})
                  </div>
                </div>
                <div className="kv-row">
                  <div className="kv-label">Trường THPT</div>
                  <div className="kv-value" style={{ fontSize: 13.5 }}>
                    {student.admission.highSchoolName}
                  </div>
                </div>
                <div className="kv-row">
                  <div className="kv-label">Khu vực ưu tiên</div>
                  <div className="kv-value">{student.admission.priorityArea}</div>
                </div>
              </div>
            ) : (
              <div className="banner banner-warn">
                <AlertTriangle size={16} />
                <span>
                  Chưa có bản ghi tuyển sinh khớp nối (có thể đang ở trạng thái UNMATCHED trong
                  student_xref).
                </span>
              </div>
            )}
          </div>
        </section>

        {/* Khối 3: Chuyên cần & Cảnh báo LMS */}
        <section className="panel">
          <div className="panel-header">
            <div>
              <div className="panel-title">
                <BookOpen size={16} />
                <span>Khối 3: Chuyên cần & Cảnh báo LMS</span>
              </div>
              <div className="panel-subtitle">
                Cập nhật gần thời gian thực (ADR 02) — Tổng:{' '}
                <strong className="tabular">{student.totalLmsWarnings} sự kiện</strong>
              </div>
            </div>
            <span className="tag tag-neutral mono">LMS</span>
          </div>
          <div className="panel-body">
            {student.lmsActivities.length === 0 ? (
              <div className="banner banner-safe">
                <CheckCircle2 size={16} />
                <span>Không có cảnh báo vắng học hoặc trễ hạn bài tập trên LMS.</span>
              </div>
            ) : (
              <div className="event-list">
                {student.lmsActivities.map((act) => (
                  <div key={act.externalEventId} className="event-row">
                    <AlertTriangle
                      size={15}
                      color={isAbsenceEvent(act.eventType) ? 'var(--danger)' : 'var(--warn)'}
                      style={{ marginTop: 3 }}
                    />
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <div className="flex-between">
                        <strong style={{ fontSize: 13 }}>
                          <span className="mono">[{act.courseCode}]</span> {act.eventType}
                        </strong>
                        <span className="mono" style={{ fontSize: 11.5, color: 'var(--text-muted)' }}>
                          {act.externalEventId}
                        </span>
                      </div>
                      <p style={{ fontSize: 12.5, color: 'var(--text-secondary)', marginTop: 2 }}>
                        {act.details}
                      </p>
                      <span className="mono" style={{ fontSize: 11.5, color: 'var(--text-muted)' }}>
                        {act.occurredAt.replace('T', ' ')}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </section>

        {/* Khối 4: Thực tập Doanh nghiệp & Định hướng */}
        <section className="panel">
          <div className="panel-header">
            <div>
              <div className="panel-title">
                <Briefcase size={16} />
                <span>Khối 4: Thực tập Doanh nghiệp & Định hướng</span>
              </div>
              <div className="panel-subtitle">
                Inbound Push (X-API-Key) — Điểm TB:{' '}
                <strong className="tabular">
                  {student.averageInternshipScore !== null
                    ? `${student.averageInternshipScore}/10`
                    : 'Chưa có'}
                </strong>
              </div>
            </div>
            <span className="tag tag-neutral mono">ENTERPRISE</span>
          </div>
          <div className="panel-body stack-sm">
            {student.internships.length === 0 ? (
              <div className="banner banner-info">
                <Compass size={16} style={{ marginTop: 2 }} />
                <span>
                  Chưa có đánh giá thực tập doanh nghiệp. Gợi ý: Hoàn thiện các học phần nợ tín chỉ
                  trước khi đăng ký thực tập doanh nghiệp kỳ 2026.2.
                </span>
              </div>
            ) : (
              student.internships.map((intern, idx) => (
                <div key={idx} className="ticket-item rail-safe">
                  <div className="flex-between">
                    <strong>
                      {intern.companyName} — {intern.positionTitle}
                    </strong>
                    <span className="tag tag-safe tabular">
                      Điểm: {intern.evaluationScore ?? 'N/A'}/10
                    </span>
                  </div>
                  <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>
                    Kỳ {intern.semester}, Mentor: {intern.mentorName} ({intern.startDate} đến{' '}
                    {intern.endDate})
                  </div>
                  <p style={{ fontSize: 13, color: 'var(--text-secondary)' }}>
                    “{intern.mentorFeedback}”
                  </p>
                </div>
              ))
            )}

            <div className="banner banner-info">
              <Compass size={15} style={{ marginTop: 2 }} />
              <span style={{ fontSize: 12.5 }}>
                <strong>Gợi ý cố vấn học tập:</strong>{' '}
                {(student.cpa ?? 0) >= 3.2
                  ? 'Phù hợp chương trình Kỹ sư Tài năng và thực tập AI/Backend tại VinBigData, Viettel Digital.'
                  : (student.cpa ?? 0) >= 2.0
                    ? 'Đề xuất bổ sung chứng chỉ AWS/SQL và tham gia CLB hỗ trợ học tập SoICT.'
                    : 'Ưu tiên đặt lịch tư vấn 1-1 với CVHT và lập kế hoạch học cải thiện các môn nợ tín chỉ.'}
              </span>
            </div>
          </div>
        </section>
      </div>

      {/* Data Provenance & Identity Lineage (ADR 01) */}
      <section className="panel">
        <div className="panel-header">
          <div>
            <div className="panel-title">
              <Database size={16} />
              <span>Nguồn gốc Dữ liệu & Ánh xạ Định danh (ADR 01)</span>
            </div>
            <div className="panel-subtitle">
              Hợp nhất khóa ngoại từ 4 hệ thống về 1 Golden ID (
              <span className="mono">{student.studentId}</span>) qua bảng{' '}
              <span className="mono">student_xref</span>
            </div>
          </div>
          <span className="tag tag-neutral tabular">
            <Link2 size={12} />
            <span>{studentXrefs.length} nguồn đã khớp</span>
          </span>
        </div>
        <div className="table-wrap">
          <table className="data-table">
            <thead>
              <tr>
                <th>Hệ thống nguồn</th>
                <th>Mã định danh gốc</th>
                <th>Golden ID (MSSV)</th>
                <th>Luật khớp</th>
                <th>Độ tin cậy</th>
                <th>Trạng thái</th>
                <th>Ghi chú đối soát</th>
              </tr>
            </thead>
            <tbody>
              {studentXrefs.length === 0 ? (
                <tr>
                  <td colSpan={7} style={{ textAlign: 'center', color: 'var(--text-muted)' }}>
                    Chưa có bản ghi ánh xạ trong student_xref cho MSSV này.
                  </td>
                </tr>
              ) : (
                studentXrefs.map((x) => (
                  <tr key={x.id}>
                    <td>
                      <span className="tag tag-neutral mono">{x.sourceSystem}</span>
                    </td>
                    <td className="mono">{x.sourceId}</td>
                    <td className="mono" style={{ fontWeight: 600 }}>
                      {x.studentId}
                    </td>
                    <td className="mono">{x.matchRule || '—'}</td>
                    <td className="tabular">{(x.confidence * 100).toFixed(0)}%</td>
                    <td>
                      <span className="tag tag-safe">{x.status}</span>
                    </td>
                    <td style={{ color: 'var(--text-secondary)' }}>{x.note}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
};
