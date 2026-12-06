import React, { useState } from 'react';
import {
  Bell,
  CalendarClock,
  CheckCircle2,
  Eye,
  Filter,
  Mail,
  MessageSquareWarning,
  XCircle,
} from 'lucide-react';
import type {
  AcademicRiskLevel,
  NotificationLog,
  Student360Dto,
  WarningDraft,
} from '../types/sss';

interface AdvisorDashboardProps {
  students: Student360Dto[];
  warningDrafts: WarningDraft[];
  notifications: NotificationLog[];
  onInspectStudent: (studentId: string) => void;
  onApproveWarning: (warningId: string) => void;
  onDeferWarning: (warningId: string, reason: string) => void;
}

const RISK_FILTER_LABELS: Record<'ALL' | AcademicRiskLevel, string> = {
  ALL: 'Tất cả',
  HIGH: 'Nguy cơ cao',
  MEDIUM: 'Nhắc nhở sớm',
  LOW: 'An toàn',
};

export const AdvisorDashboard: React.FC<AdvisorDashboardProps> = ({
  students,
  warningDrafts,
  notifications,
  onInspectStudent,
  onApproveWarning,
  onDeferWarning,
}) => {
  const [riskFilter, setRiskFilter] = useState<'ALL' | AcademicRiskLevel>('ALL');

  const highCount = students.filter((s) => s.academicRiskLevel === 'HIGH').length;
  const mediumCount = students.filter((s) => s.academicRiskLevel === 'MEDIUM').length;
  const lowCount = students.filter((s) => s.academicRiskLevel === 'LOW').length;
  const pendingCount = warningDrafts.filter((w) => w.status === 'PENDING_CVHT').length;

  const filteredStudents =
    riskFilter === 'ALL'
      ? students
      : students.filter((s) => s.academicRiskLevel === riskFilter);

  return (
    <div className="stack">
      <div className="page-header">
        <div>
          <h2 className="page-title">Bảng điều khiển Cố vấn học tập (CVHT)</h2>
          <p className="page-subtitle">
            Quy trình BPMN 1 (GW-02 → GW-03 → GW-04 Parallel) — Rà soát sức khỏe học tập toàn lớp
            và thẩm định danh sách dự kiến cảnh báo học vụ
          </p>
        </div>
      </div>

      {/* Unified Academic Metric Strip */}
      <section className="metric-strip" aria-label="Tổng quan lớp quản lý">
        <div className="metric-cell">
          <div className="metric-label">Tổng sinh viên quản lý</div>
          <div className="metric-value">{students.length}</div>
          <div className="metric-hint">Đã hợp nhất Hồ sơ 360°</div>
        </div>
        <div className="metric-cell">
          <div className="metric-label">Nguy cơ cao (BR-02/03)</div>
          <div className="metric-value is-danger">{highCount}</div>
          <div className="metric-hint">CPA &lt; 2.0 hoặc ≥ 3 cảnh báo LMS</div>
        </div>
        <div className="metric-cell">
          <div className="metric-label">Nhắc nhở sớm (BR-01)</div>
          <div className="metric-value is-warn">{mediumCount}</div>
          <div className="metric-hint">Tự động nhắc qua App SV</div>
        </div>
        <div className="metric-cell">
          <div className="metric-label">An toàn / Chờ duyệt GW-03</div>
          <div className="metric-value is-safe">
            {lowCount}{' '}
            <span style={{ fontSize: 13.5, color: 'var(--text-muted)', fontWeight: 500 }}>
              / {pendingCount} chờ duyệt
            </span>
          </div>
          <div className="metric-hint">Trạng thái học vụ ổn định</div>
        </div>
      </section>

      {/* Draft Warning List (GW-03) */}
      <section className="panel">
        <div className="panel-header">
          <div>
            <div className="panel-title">
              <MessageSquareWarning size={16} />
              <span>Danh sách Dự kiến Cảnh báo Học vụ — Cổng thẩm định GW-03</span>
            </div>
            <div className="panel-subtitle">
              Phê duyệt sẽ xuất Quyết định chính thức và kích hoạt song song <strong>GW-04</strong>{' '}
              (App SV, SMS/Email Phụ huynh, Lịch hẹn 1-1). Tạm hoãn sẽ chuyển sang{' '}
              <strong>BPMN 2</strong>.
            </div>
          </div>
          <span className="tag tag-danger tabular">{pendingCount} hồ sơ chờ thẩm định</span>
        </div>
        <div className="table-wrap">
          <table className="data-table">
            <thead>
              <tr>
                <th>Mã dự kiến</th>
                <th>Sinh viên</th>
                <th>Chỉ số (CPA / Nợ TC / LMS)</th>
                <th>Quy tắc & Mức đề xuất</th>
                <th>Trạng thái GW-03</th>
                <th>Thao tác thẩm định</th>
              </tr>
            </thead>
            <tbody>
              {warningDrafts.map((w) => (
                <tr key={w.id}>
                  <td className="mono" style={{ fontWeight: 600 }}>
                    {w.id}
                  </td>
                  <td>
                    <div style={{ fontWeight: 600 }}>{w.studentName}</div>
                    <div className="mono" style={{ fontSize: 12, color: 'var(--text-muted)' }}>
                      {w.studentId} ({w.className})
                    </div>
                  </td>
                  <td className="mono" style={{ fontSize: 12.5 }}>
                    CPA <strong>{w.cpa.toFixed(2)}</strong> / Nợ <strong>{w.creditsDebt} TC</strong>{' '}
                    / LMS <strong>{w.lmsWarnings}</strong>
                  </td>
                  <td>
                    <span
                      className={`tag ${w.ruleTriggered === 'BR-01' ? 'tag-warn' : 'tag-danger'}`}
                    >
                      {w.ruleTriggered}
                    </span>
                    <div style={{ fontSize: 12.5, marginTop: 4, color: 'var(--text-secondary)' }}>
                      {w.proposedLevel}
                    </div>
                  </td>
                  <td>
                    {w.status === 'PENDING_CVHT' && (
                      <span className="tag tag-warn">Chờ CVHT thẩm định</span>
                    )}
                    {w.status === 'APPROVED_OFFICIAL' && (
                      <span className="tag tag-danger">Đã phát hành (GW-04)</span>
                    )}
                    {w.status === 'DEFERRED_BPMN2' && (
                      <span className="tag tag-info">Tạm hoãn (BPMN 2)</span>
                    )}
                    {w.status === 'REVOKED' && (
                      <span className="tag tag-safe">Đã thu hồi / Miễn trừ</span>
                    )}
                    {w.advisorNote && (
                      <div style={{ fontSize: 12, color: 'var(--text-muted)', marginTop: 4 }}>
                        {w.advisorNote}
                      </div>
                    )}
                  </td>
                  <td>
                    <div className="flex-row" style={{ gap: 6 }}>
                      <button
                        type="button"
                        className="btn btn-outline btn-sm"
                        onClick={() => onInspectStudent(w.studentId)}
                      >
                        <Eye size={13} />
                        <span>360°</span>
                      </button>
                      {w.status === 'PENDING_CVHT' && (
                        <>
                          <button
                            type="button"
                            className="btn btn-primary btn-sm"
                            onClick={() => onApproveWarning(w.id)}
                          >
                            <CheckCircle2 size={13} />
                            <span>Phê duyệt</span>
                          </button>
                          <button
                            type="button"
                            className="btn btn-danger-outline btn-sm"
                            onClick={() =>
                              onDeferWarning(
                                w.id,
                                'CVHT gắn cờ tạm hoãn do SV có minh chứng ốm đau (chuyển BPMN 2).'
                              )
                            }
                          >
                            <XCircle size={13} />
                            <span>Tạm hoãn</span>
                          </button>
                        </>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* Class Overview Table */}
      <section className="panel">
        <div className="panel-header">
          <div>
            <div className="panel-title">
              <Filter size={16} />
              <span>Danh sách Sinh viên Lớp quản lý</span>
            </div>
            <div className="panel-subtitle">
              Lọc nhanh theo mức rủi ro học vụ (<span className="mono">academicRiskLevel</span>)
            </div>
          </div>
          <div className="filter-group" role="group" aria-label="Lọc sinh viên theo mức rủi ro">
            {(['ALL', 'HIGH', 'MEDIUM', 'LOW'] as const).map((lvl) => (
              <button
                key={lvl}
                type="button"
                className={`filter-btn ${riskFilter === lvl ? 'active' : ''}`}
                aria-pressed={riskFilter === lvl}
                onClick={() => setRiskFilter(lvl)}
              >
                {RISK_FILTER_LABELS[lvl]}
              </button>
            ))}
          </div>
        </div>
        <div className="table-wrap">
          <table className="data-table">
            <thead>
              <tr>
                <th>MSSV</th>
                <th>Họ và tên</th>
                <th>Lớp và ngành</th>
                <th>CPA</th>
                <th>Cảnh báo LMS</th>
                <th>Thực tập TB</th>
                <th>Mức rủi ro</th>
                <th>Hồ sơ</th>
              </tr>
            </thead>
            <tbody>
              {filteredStudents.length === 0 ? (
                <tr>
                  <td colSpan={8} style={{ textAlign: 'center', color: 'var(--text-muted)' }}>
                    Không có sinh viên nào khớp bộ lọc rủi ro này.
                  </td>
                </tr>
              ) : (
                filteredStudents.map((s) => (
                  <tr key={s.studentId}>
                    <td className="mono" style={{ fontWeight: 600 }}>
                      {s.studentId}
                    </td>
                    <td style={{ fontWeight: 600 }}>{s.name || s.studentId}</td>
                    <td>
                      <strong>{s.className}</strong>{' '}
                      <span style={{ color: 'var(--text-secondary)' }}>— {s.major}</span>
                    </td>
                    <td className="mono" style={{ fontWeight: 600 }}>
                      {s.cpa !== null ? s.cpa.toFixed(2) : 'N/A'}
                    </td>
                    <td className="tabular">{s.totalLmsWarnings} sự kiện</td>
                    <td className="tabular">
                      {s.averageInternshipScore !== null ? `${s.averageInternshipScore}/10` : '—'}
                    </td>
                    <td>
                      <span
                        className={`tag ${
                          s.academicRiskLevel === 'HIGH'
                            ? 'tag-danger'
                            : s.academicRiskLevel === 'MEDIUM'
                              ? 'tag-warn'
                              : 'tag-safe'
                        }`}
                      >
                        {s.academicRiskLevel}
                      </span>
                    </td>
                    <td>
                      <button
                        type="button"
                        className="btn btn-outline btn-sm"
                        onClick={() => onInspectStudent(s.studentId)}
                      >
                        <Eye size={13} />
                        <span>Xem 360°</span>
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </section>

      {/* Multi-channel Notification Log (GW-04 Parallel) */}
      <section className="panel">
        <div className="panel-header">
          <div>
            <div className="panel-title">
              <Bell size={16} />
              <span>Nhật ký Cổng Thông báo Đa kênh (GW-04 Parallel)</span>
            </div>
            <div className="panel-subtitle">
              Ghi nhận tự động khi Alert Engine và CVHT phát hành thông báo qua App Push, Email, SMS
              Phụ huynh và Lịch hẹn tư vấn 1-1
            </div>
          </div>
          <span className="tag tag-neutral tabular">{notifications.length} bản tin đã phát</span>
        </div>
        <div className="panel-body">
          <div className="event-list">
            {notifications.map((n) => (
              <div key={n.id} className="event-row">
                {n.channel === 'CALENDAR_1ON1' ? (
                  <CalendarClock size={15} style={{ marginTop: 3, color: 'var(--text-secondary)' }} />
                ) : n.channel === 'EMAIL' ? (
                  <Mail size={15} style={{ marginTop: 3, color: 'var(--text-secondary)' }} />
                ) : (
                  <Bell size={15} style={{ marginTop: 3, color: 'var(--brand)' }} />
                )}
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div className="flex-between">
                    <div className="flex-row">
                      <span className="tag tag-info mono">{n.channel}</span>
                      <strong style={{ fontSize: 13 }}>{n.recipient}</strong>
                      <span style={{ fontSize: 12, color: 'var(--text-muted)' }}>{n.rule}</span>
                    </div>
                    <span className="mono" style={{ fontSize: 11.5, color: 'var(--text-muted)' }}>
                      {n.timestamp}
                    </span>
                  </div>
                  <p style={{ fontSize: 12.5, color: 'var(--text-secondary)', marginTop: 4 }}>
                    {n.message}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
};
