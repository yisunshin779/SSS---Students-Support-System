import React, { useState } from 'react';
import {
  AlertOctagon,
  CheckCircle2,
  Database,
  Link2,
  RefreshCw,
  Send,
  ShieldCheck,
} from 'lucide-react';
import type { MatchStatus, SourceSystem, Student360Dto, StudentXref } from '../types/sss';

interface DataStewardViewProps {
  xrefs: StudentXref[];
  students: Student360Dto[];
  onManualMatch: (xrefId: number, targetStudentId: string) => void;
  onRunBackfill: () => void;
  onRequestSourceFix: (xrefId: number) => void;
}

const BACKFILL_SOURCES: Array<{ system: SourceSystem; tableName: string; label: string }> = [
  { system: 'ADMISSION', tableName: 'admission_records', label: 'Tuyển sinh (ADMISSION)' },
  { system: 'LMS', tableName: 'lms_activities', label: 'Nhật ký học tập (LMS)' },
  { system: 'ENTERPRISE', tableName: 'internship_records', label: 'Thực tập (ENTERPRISE)' },
];

export const DataStewardView: React.FC<DataStewardViewProps> = ({
  xrefs,
  students,
  onManualMatch,
  onRunBackfill,
  onRequestSourceFix,
}) => {
  const [statusFilter, setStatusFilter] = useState<'ALL' | MatchStatus>('ALL');
  const [sourceFilter, setSourceFilter] = useState<'ALL' | SourceSystem>('ALL');
  const [selectedTargets, setSelectedTargets] = useState<Record<number, string>>({});
  const [backfillBanner, setBackfillBanner] = useState<string>('');

  const matchedCount = xrefs.filter((x) => x.status === 'MATCHED').length;
  const unmatchedCount = xrefs.filter((x) => x.status !== 'MATCHED').length;
  const matchRate = xrefs.length > 0 ? Math.round((matchedCount / xrefs.length) * 100) : 100;

  const filtered = xrefs.filter((x) => {
    const okStatus = statusFilter === 'ALL' || x.status === statusFilter;
    const okSource = sourceFilter === 'ALL' || x.sourceSystem === sourceFilter;
    return okStatus && okSource;
  });

  const pendingTickets = xrefs.filter((x) => x.status !== 'MATCHED');

  const handleBackfillClick = () => {
    onRunBackfill();
    setBackfillBanner(
      'IdentityBackfillService đã chạy đối soát bù qua CCCD (TC-01): Bản ghi tuyển sinh TS2026-0002 (UNMATCHED) đã tự động liên kết sang Golden Record mới đồng bộ từ SIS (MATCHED, 100%).'
    );
  };

  return (
    <div className="stack">
      <div className="page-header">
        <div>
          <h2 className="page-title">Trung tâm Đối soát Định danh (Data Steward)</h2>
          <p className="page-subtitle">
            Hiện thực hóa <strong>ADR 01 (Centralized MDM)</strong> và xử lý ngoại lệ{' '}
            <strong>GW-01 / GW-2.1</strong> cho bảng <span className="mono">student_xref</span>
          </p>
        </div>

        <button type="button" className="btn btn-primary" onClick={handleBackfillClick}>
          <RefreshCw size={15} />
          <span>Chạy IdentityBackfillService (TC-01)</span>
        </button>
      </div>

      {backfillBanner && (
        <div className="banner banner-safe" role="status">
          <ShieldCheck size={16} style={{ marginTop: 2 }} />
          <span>{backfillBanner}</span>
        </div>
      )}

      {/* Unified MDM Metric Strip */}
      <section className="metric-strip" aria-label="Chỉ số đối soát định danh">
        <div className="metric-cell">
          <div className="metric-label">Tổng bản ghi student_xref</div>
          <div className="metric-value">{xrefs.length}</div>
          <div className="metric-hint">4 nguồn: SIS, Admission, LMS, Enterprise</div>
        </div>
        <div className="metric-cell">
          <div className="metric-label">Tỷ lệ khớp (MATCHED)</div>
          <div className="metric-value is-safe">{matchRate}%</div>
          <div className="metric-hint">{matchedCount} bản ghi đã gắn Golden ID</div>
        </div>
        <div className="metric-cell">
          <div className="metric-label">Phiếu đối soát tồn đọng</div>
          <div className={`metric-value ${unmatchedCount > 0 ? 'is-danger' : 'is-safe'}`}>
            {unmatchedCount}
          </div>
          <div className="metric-hint">UNMATCHED / CONFLICT từ GW-01</div>
        </div>
        <div className="metric-cell">
          <div className="metric-label">Chiến lược MDM (ADR 01)</div>
          <div className="metric-value" style={{ fontSize: 16, marginTop: 4 }}>
            Deterministic + Fuzzy
          </div>
          <div className="metric-hint">MSSV → CCCD → Email → Họ tên</div>
        </div>
      </section>

      {/* Backfill Unmatched Breakdown by Source (synced with backfill_unmatched.sql) */}
      <section className="metric-strip metric-strip-3" aria-label="Thống kê bản ghi chưa khớp theo nguồn">
        {BACKFILL_SOURCES.map(({ system, tableName, label }) => {
          const total = xrefs.filter((x) => x.sourceSystem === system).length;
          const unmatched = xrefs.filter(
            (x) => x.sourceSystem === system && x.studentId === null
          ).length;
          return (
            <div key={system} className="metric-cell">
              <div className="metric-label">{label}</div>
              <div className={`metric-value ${unmatched > 0 ? 'is-warn' : 'is-safe'}`}>
                {unmatched}{' '}
                <span style={{ fontSize: 13, color: 'var(--text-muted)', fontWeight: 500 }}>
                  / {total} bản ghi chưa khớp
                </span>
              </div>
              <div className="metric-hint mono">{tableName} (student_id IS NULL)</div>
            </div>
          );
        })}
      </section>

      {/* Reconciliation Ticket Queue (GW-01 & GW-2.1) */}
      <section className="panel">
        <div className="panel-header">
          <div>
            <div className="panel-title">
              <AlertOctagon size={16} />
              <span>Hàng đợi Phiếu Đối soát Dữ liệu Lệch (GW-01 → GW-2.1)</span>
            </div>
            <div className="panel-subtitle">
              Các bản ghi có độ khớp &lt; 100% hoặc đến sai thứ tự (Out-of-Order) được cô lập an
              toàn thay vì làm sập luồng đồng bộ
            </div>
          </div>
          <span className="tag tag-danger tabular">{pendingTickets.length} phiếu cần xử lý</span>
        </div>
        <div className="panel-body">
          {pendingTickets.length === 0 ? (
            <div className="banner banner-safe">
              <CheckCircle2 size={16} />
              <span>
                Tất cả bản ghi định danh đã được đối soát thành công (100% MATCHED vào Golden
                Record).
              </span>
            </div>
          ) : (
            <div className="ticket-list">
              {pendingTickets.map((t) => {
                const chosen = selectedTargets[t.id] || students[0]?.studentId || '';
                const selectId = `manual-match-select-${t.id}`;
                return (
                  <div
                    key={t.id}
                    className={`ticket-item ${
                      t.status === 'CONFLICT' ? 'rail-warn' : 'rail-danger'
                    }`}
                  >
                    <div className="flex-between">
                      <div className="flex-row">
                        <span className="tag tag-neutral mono">{t.sourceSystem}</span>
                        <strong className="mono">{t.sourceId}</strong>
                        <span>— {t.rawName || 'Chưa có họ tên thô'}</span>
                        {t.rawNationalIdMasked && (
                          <span className="tag tag-neutral mono">
                            CCCD {t.rawNationalIdMasked}
                          </span>
                        )}
                      </div>
                      <span
                        className={`tag tabular ${
                          t.status === 'CONFLICT' ? 'tag-warn' : 'tag-danger'
                        }`}
                      >
                        {t.status} ({Math.round(t.confidence * 100)}%)
                      </span>
                    </div>

                    <p style={{ fontSize: 12.5, color: 'var(--text-secondary)' }}>{t.note}</p>

                    <div className="flex-between">
                      <div className="flex-row">
                        <label htmlFor={selectId} style={{ fontSize: 12.5, fontWeight: 600 }}>
                          Chọn Golden ID:
                        </label>
                        <select
                          id={selectId}
                          className="select"
                          style={{ width: 248 }}
                          value={chosen}
                          onChange={(e) =>
                            setSelectedTargets((prev) => ({ ...prev, [t.id]: e.target.value }))
                          }
                        >
                          {students.map((s) => (
                            <option key={s.studentId} value={s.studentId}>
                              {s.studentId} — {s.name || s.studentId} ({s.className})
                            </option>
                          ))}
                        </select>
                        <button
                          type="button"
                          className="btn btn-primary btn-sm"
                          onClick={() => onManualMatch(t.id, chosen)}
                        >
                          <Link2 size={13} />
                          <span>Khớp nối thủ công (GW-2.1)</span>
                        </button>
                      </div>

                      <button
                        type="button"
                        className="btn btn-outline btn-sm"
                        onClick={() => onRequestSourceFix(t.id)}
                      >
                        <Send size={13} />
                        <span>Yêu cầu sửa nguồn</span>
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </section>

      {/* Full Identity Mapping Registry Table */}
      <section className="panel">
        <div className="panel-header">
          <div>
            <div className="panel-title">
              <Database size={16} />
              <span>Bảng Ánh xạ Định danh Tập trung (student_xref)</span>
            </div>
            <div className="panel-subtitle">
              Ràng buộc UNIQUE (source_system, source_id) đảm bảo Idempotency (G1, BP-01)
            </div>
          </div>

          <div className="flex-row">
            <label htmlFor="xref-source-filter" className="sr-only">
              Lọc theo hệ thống nguồn
            </label>
            <select
              id="xref-source-filter"
              className="select"
              style={{ width: 152 }}
              value={sourceFilter}
              onChange={(e) => setSourceFilter(e.target.value as 'ALL' | SourceSystem)}
            >
              <option value="ALL">Mọi nguồn</option>
              <option value="SIS">SIS</option>
              <option value="ADMISSION">ADMISSION</option>
              <option value="LMS">LMS</option>
              <option value="ENTERPRISE">ENTERPRISE</option>
            </select>

            <label htmlFor="xref-status-filter" className="sr-only">
              Lọc theo trạng thái khớp nối
            </label>
            <select
              id="xref-status-filter"
              className="select"
              style={{ width: 168 }}
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value as 'ALL' | MatchStatus)}
            >
              <option value="ALL">Mọi trạng thái</option>
              <option value="MATCHED">MATCHED</option>
              <option value="UNMATCHED">UNMATCHED</option>
              <option value="CONFLICT">CONFLICT</option>
              <option value="REVIEW_REQUIRED">REVIEW_REQUIRED</option>
            </select>
          </div>
        </div>
        <div className="table-wrap">
          <table className="data-table">
            <thead>
              <tr>
                <th>ID</th>
                <th>Nguồn</th>
                <th>Source ID</th>
                <th>Họ tên thô</th>
                <th>Golden ID (MSSV)</th>
                <th>Luật khớp</th>
                <th>Độ tin cậy</th>
                <th>Trạng thái</th>
              </tr>
            </thead>
            <tbody>
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan={8} style={{ textAlign: 'center', color: 'var(--text-muted)' }}>
                    Không có bản ghi student_xref nào khớp bộ lọc.
                  </td>
                </tr>
              ) : (
                filtered.map((x) => (
                  <tr key={x.id}>
                    <td className="mono">#{x.id}</td>
                    <td>
                      <span className="tag tag-neutral mono">{x.sourceSystem}</span>
                    </td>
                    <td className="mono">{x.sourceId}</td>
                    <td>{x.rawName || '—'}</td>
                    <td className="mono" style={{ fontWeight: 600 }}>
                      {x.studentId || <span style={{ color: 'var(--danger)' }}>NULL</span>}
                    </td>
                    <td className="mono">{x.matchRule || '—'}</td>
                    <td className="tabular">{Math.round(x.confidence * 100)}%</td>
                    <td>
                      <span
                        className={`tag ${
                          x.status === 'MATCHED'
                            ? 'tag-safe'
                            : x.status === 'CONFLICT'
                              ? 'tag-warn'
                              : 'tag-danger'
                        }`}
                      >
                        {x.status}
                      </span>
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
