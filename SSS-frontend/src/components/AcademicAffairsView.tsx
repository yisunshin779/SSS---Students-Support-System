import React from 'react';
import {
  CheckCircle2,
  Clock,
  FileCheck2,
  Gavel,
  RotateCcw,
  ShieldAlert,
  XCircle,
} from 'lucide-react';
import type { AppealTicket, WarningDraft } from '../types/sss';

interface AcademicAffairsViewProps {
  warnings: WarningDraft[];
  appeals: AppealTicket[];
  onRevokeWarning: (warningId: string) => void;
  onResolveAppeal: (appealId: string, approveExemption: boolean) => void;
}

export const AcademicAffairsView: React.FC<AcademicAffairsViewProps> = ({
  warnings,
  appeals,
  onRevokeWarning,
  onResolveAppeal,
}) => {
  const officialWarnings = warnings.filter(
    (w) =>
      w.status === 'APPROVED_OFFICIAL' ||
      w.status === 'DEFERRED_BPMN2' ||
      w.status === 'REVOKED'
  );
  const pendingAppeals = appeals.filter((a) => a.status === 'PENDING_REVIEW').length;

  return (
    <div className="stack">
      <div className="page-header">
        <div>
          <h2 className="page-title">Ban Đào tạo & Thẩm tra Khiếu nại (BPMN 2)</h2>
          <p className="page-subtitle">
            Quản lý Quyết định Cảnh báo Học vụ chính thức và thẩm tra đơn khiếu nại theo quy tắc{' '}
            <strong>BR-04 (GW-2.2 ≤ 7 ngày)</strong> và cổng quyết định <strong>GW-2.3</strong>
          </p>
        </div>
      </div>

      {/* Appeal Review Queue (GW-2.2 & GW-2.3) */}
      <section className="panel">
        <div className="panel-header">
          <div>
            <div className="panel-title">
              <FileCheck2 size={16} />
              <span>Hàng đợi Đơn Khiếu nại Điểm & Cảnh báo Học vụ (GW-2.2 → GW-2.3)</span>
            </div>
            <div className="panel-subtitle">
              Đơn hợp lệ (≤ 7 ngày) được thẩm tra minh chứng; phê duyệt miễn trừ sẽ tự động cập nhật
              Golden Record và thu hồi cảnh báo
            </div>
          </div>
          <span className="tag tag-info tabular">{pendingAppeals} đơn chờ thẩm tra</span>
        </div>
        <div className="panel-body">
          {appeals.length === 0 ? (
            <div className="banner banner-safe">
              <CheckCircle2 size={16} />
              <span>Hiện không có đơn khiếu nại nào trong hàng đợi.</span>
            </div>
          ) : (
            <div className="ticket-list">
              {appeals.map((a) => {
                const railClass =
                  a.status === 'PENDING_REVIEW'
                    ? 'rail-warn'
                    : a.status === 'AUTO_REJECTED_OVERDUE'
                      ? 'rail-danger'
                      : a.status === 'APPROVED_EXEMPT'
                        ? 'rail-safe'
                        : 'rail-info';

                return (
                  <div key={a.id} className={`ticket-item ${railClass}`}>
                    <div className="flex-between">
                      <div className="flex-row">
                        <strong className="mono">{a.id}</strong>
                        <span>
                          — <strong>{a.studentName}</strong>{' '}
                          <span className="mono" style={{ color: 'var(--text-muted)' }}>
                            ({a.studentId})
                          </span>
                        </span>
                        <span className="mono" style={{ fontSize: 12, color: 'var(--text-muted)' }}>
                          QĐ: {a.warningId}
                        </span>
                      </div>

                      <div className="flex-row">
                        <span
                          className={`tag tabular ${
                            a.daysSinceNotice <= 7 ? 'tag-safe' : 'tag-danger'
                          }`}
                        >
                          <Clock size={12} />
                          <span>
                            {a.daysSinceNotice} ngày ({a.daysSinceNotice <= 7 ? '≤ 7d' : 'Quá hạn'})
                          </span>
                        </span>

                        {a.status === 'PENDING_REVIEW' && (
                          <span className="tag tag-warn">Chờ thẩm tra GW-2.3</span>
                        )}
                        {a.status === 'AUTO_REJECTED_OVERDUE' && (
                          <span className="tag tag-danger">Tự động từ chối (GW-2.2)</span>
                        )}
                        {a.status === 'APPROVED_EXEMPT' && (
                          <span className="tag tag-safe">Đã duyệt miễn trừ</span>
                        )}
                        {a.status === 'REJECTED_VALID_WARNING' && (
                          <span className="tag tag-neutral">Giữ nguyên cảnh báo</span>
                        )}
                      </div>
                    </div>

                    <p style={{ fontSize: 13, color: 'var(--text-primary)' }}>
                      <strong>Lý do:</strong> {a.reason}
                    </p>
                    <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>
                      Minh chứng: <span className="mono">{a.evidenceFile}</span> — Nộp lúc{' '}
                      <span className="mono">{a.submittedAt.replace('T', ' ')}</span>
                    </div>

                    {a.reviewerNote && (
                      <div className="banner banner-info" style={{ padding: '8px 12px' }}>
                        <span>{a.reviewerNote}</span>
                      </div>
                    )}

                    {a.status === 'PENDING_REVIEW' && (
                      <div className="flex-row" style={{ marginTop: 4 }}>
                        <button
                          type="button"
                          className="btn btn-primary btn-sm"
                          onClick={() => onResolveAppeal(a.id, true)}
                        >
                          <CheckCircle2 size={13} />
                          <span>Duyệt miễn trừ (Thu hồi cảnh báo)</span>
                        </button>
                        <button
                          type="button"
                          className="btn btn-danger-outline btn-sm"
                          onClick={() => onResolveAppeal(a.id, false)}
                        >
                          <XCircle size={13} />
                          <span>Giữ nguyên cảnh báo</span>
                        </button>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </section>

      {/* Official Academic Warning Notices */}
      <section className="panel">
        <div className="panel-header">
          <div>
            <div className="panel-title">
              <Gavel size={16} />
              <span>Quản lý Quyết định Cảnh báo Học vụ</span>
            </div>
            <div className="panel-subtitle">
              Danh sách các quyết định đã được CVHT phê duyệt hoặc đang tạm hoãn để thẩm tra
            </div>
          </div>
          <span className="tag tag-neutral tabular">{officialWarnings.length} quyết định</span>
        </div>
        <div className="table-wrap">
          <table className="data-table">
            <thead>
              <tr>
                <th>Mã QĐ</th>
                <th>Sinh viên</th>
                <th>Quy tắc</th>
                <th>Nội dung quyết định</th>
                <th>Trạng thái</th>
                <th>Hành động</th>
              </tr>
            </thead>
            <tbody>
              {officialWarnings.length === 0 ? (
                <tr>
                  <td colSpan={6} style={{ textAlign: 'center', color: 'var(--text-muted)' }}>
                    Chưa có quyết định cảnh báo học vụ nào được phát hành.
                  </td>
                </tr>
              ) : (
                officialWarnings.map((w) => (
                  <tr key={w.id}>
                    <td className="mono" style={{ fontWeight: 600 }}>
                      {w.id}
                    </td>
                    <td>
                      <strong>{w.studentName}</strong>{' '}
                      <span className="mono" style={{ color: 'var(--text-muted)' }}>
                        ({w.studentId})
                      </span>
                    </td>
                    <td>
                      <span className="tag tag-neutral mono">{w.ruleTriggered}</span>
                    </td>
                    <td>{w.proposedLevel}</td>
                    <td>
                      {w.status === 'APPROVED_OFFICIAL' && (
                        <span className="tag tag-danger">
                          <ShieldAlert size={12} />
                          <span>Hiệu lực chính thức</span>
                        </span>
                      )}
                      {w.status === 'DEFERRED_BPMN2' && (
                        <span className="tag tag-info">Đang tạm hoãn (BPMN 2)</span>
                      )}
                      {w.status === 'REVOKED' && (
                        <span className="tag tag-safe">Đã thu hồi / Hạ cấp</span>
                      )}
                    </td>
                    <td>
                      {w.status !== 'REVOKED' && (
                        <button
                          type="button"
                          className="btn btn-outline btn-sm"
                          onClick={() => onRevokeWarning(w.id)}
                        >
                          <RotateCcw size={13} />
                          <span>Thu hồi / Hạ cấp QĐ</span>
                        </button>
                      )}
                    </td>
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
