import { useCallback, useEffect, useState } from 'react';
import {
  Database,
  FlaskConical,
  Gavel,
  GraduationCap,
  LayoutDashboard,
  Menu,
  ShieldCheck,
  UserCheck,
  Users,
  Wifi,
  WifiOff,
  X,
} from 'lucide-react';
import { getBackendBaseUrl, setBackendBaseUrl } from './api/axiosClient';
import { sssApi } from './api/sssApi';
import { AcademicAffairsView } from './components/AcademicAffairsView';
import { AdvisorDashboard } from './components/AdvisorDashboard';
import { ArchitectureLabView } from './components/ArchitectureLabView';
import { DataStewardView } from './components/DataStewardView';
import { Student360View } from './components/Student360View';
import {
  INITIAL_APPEALS,
  INITIAL_NOTIFICATIONS,
  INITIAL_STUDENTS_360,
  INITIAL_WARNING_DRAFTS,
  INITIAL_XREF_RECORDS,
} from './data/mockData';
import type {
  AcademicRiskLevel,
  AppealTicket,
  NotificationLog,
  Student360Dto,
  StudentXref,
  UserRole,
  WarningDraft,
} from './types/sss';

type ActiveTab = 'STUDENT_360' | 'ADVISOR' | 'STEWARD' | 'REGISTRAR' | 'ARCH_LAB';

const TAB_TO_HASH: Record<ActiveTab, string> = {
  STUDENT_360: '#student-360',
  ADVISOR: '#advisor',
  STEWARD: '#steward',
  REGISTRAR: '#registrar',
  ARCH_LAB: '#arch-lab',
};

const HASH_TO_TAB: Record<string, ActiveTab> = {
  '#student-360': 'STUDENT_360',
  '#advisor': 'ADVISOR',
  '#steward': 'STEWARD',
  '#registrar': 'REGISTRAR',
  '#arch-lab': 'ARCH_LAB',
};

function readTabFromHash(): ActiveTab {
  if (typeof window === 'undefined') return 'STUDENT_360';
  return HASH_TO_TAB[window.location.hash.toLowerCase()] ?? 'STUDENT_360';
}

const ROLE_META: Record<
  UserRole,
  { label: string; userDisplay: string; defaultTab: ActiveTab }
> = {
  STUDENT: {
    label: 'Sinh viên',
    userDisplay: 'Nguyễn Văn A (20230001)',
    defaultTab: 'STUDENT_360',
  },
  ADVISOR: {
    label: 'Cố vấn học tập',
    userDisplay: 'TS. Nguyễn Bình Minh (CVHT)',
    defaultTab: 'ADVISOR',
  },
  STEWARD: {
    label: 'Data Steward',
    userDisplay: 'Cán bộ Đối soát Dữ liệu',
    defaultTab: 'STEWARD',
  },
  REGISTRAR: {
    label: 'Ban Đào tạo',
    userDisplay: 'Phòng Đào tạo Đại học',
    defaultTab: 'REGISTRAR',
  },
};

function evaluateRisk(cpa: number | null, lmsWarnings: number): AcademicRiskLevel {
  const safeCpa = cpa ?? 0;
  if (safeCpa < 2.0 || lmsWarnings >= 3) return 'HIGH';
  if (safeCpa < 2.5 || lmsWarnings >= 1) return 'MEDIUM';
  return 'LOW';
}

function App() {
  const [role, setRole] = useState<UserRole>('ADVISOR');
  const [activeTab, setActiveTabState] = useState<ActiveTab>(() => readTabFromHash());
  const [mobileNavOpen, setMobileNavOpen] = useState<boolean>(false);
  const [isLiveMode, setIsLiveMode] = useState<boolean>(false);
  const [backendUrl, setBackendUrl] = useState<string>(getBackendBaseUrl());
  const [statusMessage, setStatusMessage] = useState<string>('');

  const [students, setStudents] = useState<Student360Dto[]>(INITIAL_STUDENTS_360);
  const [selectedStudentId, setSelectedStudentId] = useState<string>('20230001');
  const [xrefs, setXrefs] = useState<StudentXref[]>(INITIAL_XREF_RECORDS);
  const [warnings, setWarnings] = useState<WarningDraft[]>(INITIAL_WARNING_DRAFTS);
  const [appeals, setAppeals] = useState<AppealTicket[]>(INITIAL_APPEALS);
  const [notifications, setNotifications] = useState<NotificationLog[]>(INITIAL_NOTIFICATIONS);

  const setActiveTab = useCallback((nextTab: ActiveTab) => {
    setActiveTabState(nextTab);
    setMobileNavOpen(false);
    const nextHash = TAB_TO_HASH[nextTab];
    if (typeof window !== 'undefined' && window.location.hash !== nextHash) {
      window.location.hash = nextHash;
    }
  }, []);

  // Đồng bộ nút Back/Forward của trình duyệt theo URL hash và RBAC hiện tại
  useEffect(() => {
    const onHashChange = () => {
      const requested = readTabFromHash();
      if (role === 'STUDENT' && requested !== 'STUDENT_360' && requested !== 'ARCH_LAB') {
        setActiveTabState('STUDENT_360');
        window.location.replace(TAB_TO_HASH.STUDENT_360);
        return;
      }
      setActiveTabState(requested);
    };
    window.addEventListener('hashchange', onHashChange);
    return () => window.removeEventListener('hashchange', onHashChange);
  }, [role]);

  // Tự động kiểm tra xem Spring Boot backend có đang chạy không
  useEffect(() => {
    sssApi.pingBackend().then((alive) => {
      setIsLiveMode(alive);
    });
  }, []);

  const selectedStudent =
    students.find((s) => s.studentId === selectedStudentId) || students[0];

  const handleRoleChange = (newRole: UserRole) => {
    setRole(newRole);
    setActiveTab(ROLE_META[newRole].defaultTab);
    if (newRole === 'STUDENT') {
      setSelectedStudentId('20230001');
    }
  };

  const handleToggleConnection = async () => {
    if (isLiveMode) {
      setIsLiveMode(false);
      setStatusMessage('Đã chuyển sang Chế độ Mô phỏng (Demo Mode) để trình diễn độc lập.');
      return;
    }
    setBackendBaseUrl(backendUrl);
    const alive = await sssApi.pingBackend();
    if (alive) {
      setIsLiveMode(true);
      setStatusMessage(`Đã kết nối thành công tới Spring Boot Backend (${backendUrl}).`);
    } else {
      setIsLiveMode(false);
      setStatusMessage(
        `Không kết nối được ${backendUrl}. Tiếp tục chạy Chế độ Mô phỏng (Demo Mode).`
      );
    }
  };

  const handleFetchLive360 = async (studentId: string) => {
    try {
      const dto = await sssApi.getStudent360(studentId);
      setStudents((prev) => {
        const exists = prev.some((s) => s.studentId === dto.studentId);
        if (exists) {
          return prev.map((s) => (s.studentId === dto.studentId ? { ...s, ...dto } : s));
        }
        return [dto, ...prev];
      });
      setStatusMessage(`Đã tải dữ liệu thật từ GET /api/students/${studentId}/360.`);
    } catch {
      setStatusMessage(
        `Không tìm thấy MSSV ${studentId} trên Backend live (404/Connection Error). Đang hiển thị bản ghi cục bộ.`
      );
    }
  };

  // ADR 02: Mô phỏng Event LMS thời gian thực đẩy qua Message Queue
  const handleSimulateLmsEvent = (studentId: string) => {
    const eventId = `LMS-EVT-${Math.floor(100 + Math.random() * 899)}`;
    const nowIso = new Date().toISOString().slice(0, 19);

    setStudents((prev) =>
      prev.map((s) => {
        if (s.studentId !== studentId) return s;
        const nextActivities = [
          {
            externalEventId: eventId,
            courseCode: 'IT4350',
            eventType: 'ABSENCE_WARNING',
            details: 'Sự kiện mới (Message Queue - ADR 02): Vắng mặt buổi thực hành Kiến trúc HTTT',
            occurredAt: nowIso,
          },
          ...s.lmsActivities,
        ];
        const nextWarnings = nextActivities.length;
        const nextRisk = evaluateRisk(s.cpa, nextWarnings);
        return {
          ...s,
          lmsActivities: nextActivities,
          totalLmsWarnings: nextWarnings,
          academicRiskLevel: nextRisk,
        };
      })
    );

    setNotifications((prev) => [
      {
        id: `NOTIF-${Date.now()}`,
        timestamp: nowIso.replace('T', ' '),
        recipient: `Sinh viên ${studentId}`,
        channel: 'APP_PUSH',
        rule: 'ADR 02 (Event-Driven)',
        message: `Alert Engine vừa nhận sự kiện ${eventId} từ Message Queue và tính toán lại academicRiskLevel tức thì.`,
      },
      ...prev,
    ]);
  };

  // GW-03 Phê duyệt -> kích hoạt song song GW-04
  const handleApproveWarning = (warningId: string) => {
    const target = warnings.find((w) => w.id === warningId);
    if (!target) return;
    const nowStr = new Date().toISOString().slice(0, 19).replace('T', ' ');

    setWarnings((prev) =>
      prev.map((w) =>
        w.id === warningId
          ? {
              ...w,
              status: 'APPROVED_OFFICIAL',
              advisorNote: 'CVHT đã phê duyệt tại GW-03, phát hành song song GW-04.',
            }
          : w
      )
    );

    setNotifications((prev) => [
      {
        id: `NOTIF-${Date.now()}-1`,
        timestamp: nowStr,
        recipient: `${target.studentName} (${target.studentId})`,
        channel: 'APP_PUSH',
        rule: 'GW-04 Parallel',
        message: `Quyết định chính thức: ${target.proposedLevel}. Bạn có 7 ngày để khiếu nại theo BR-04.`,
      },
      {
        id: `NOTIF-${Date.now()}-2`,
        timestamp: nowStr,
        recipient: `Phụ huynh SV ${target.studentName}`,
        channel: 'SMS_PARENT',
        rule: 'GW-04 Parallel',
        message: `[HUST-SSS] Thông báo học vụ: Sinh viên ${target.studentName} (${target.studentId}) thuộc diện ${target.proposedLevel}.`,
      },
      {
        id: `NOTIF-${Date.now()}-3`,
        timestamp: nowStr,
        recipient: `CVHT và ${target.studentName}`,
        channel: 'CALENDAR_1ON1',
        rule: 'GW-04 Parallel',
        message: 'Tự động tạo lịch hẹn tư vấn 1-1 tại phòng B1-502 vào 09:00 Thứ Năm tuần tới.',
      },
      ...prev,
    ]);
  };

  const handleDeferWarning = (warningId: string, reason: string) => {
    setWarnings((prev) =>
      prev.map((w) =>
        w.id === warningId ? { ...w, status: 'DEFERRED_BPMN2', advisorNote: reason } : w
      )
    );
  };

  const handleRevokeWarning = (warningId: string) => {
    setWarnings((prev) =>
      prev.map((w) =>
        w.id === warningId
          ? {
              ...w,
              status: 'REVOKED',
              advisorNote: 'Ban Đào tạo đã thu hồi / hạ cấp quyết định cảnh báo.',
            }
          : w
      )
    );
  };

  // Sinh viên nộp đơn khiếu nại (BR-04 <= 7 ngày)
  const handleSubmitAppeal = (
    payload: Omit<AppealTicket, 'id' | 'submittedAt' | 'status'>
  ) => {
    const isOverdue = payload.daysSinceNotice > 7;
    const newAppeal: AppealTicket = {
      ...payload,
      id: `APL-2026-${Math.floor(100 + Math.random() * 899)}`,
      submittedAt: new Date().toISOString().slice(0, 19),
      status: isOverdue ? 'AUTO_REJECTED_OVERDUE' : 'PENDING_REVIEW',
      reviewerNote: isOverdue
        ? `GW-2.2 (BR-04): Quá thời hạn khiếu nại 7 ngày (${payload.daysSinceNotice} ngày > 7 ngày). Tự động từ chối.`
        : undefined,
    };
    setAppeals((prev) => [newAppeal, ...prev]);
  };

  const handleResolveAppeal = (appealId: string, approveExemption: boolean) => {
    const target = appeals.find((a) => a.id === appealId);
    setAppeals((prev) =>
      prev.map((a) =>
        a.id === appealId
          ? {
              ...a,
              status: approveExemption ? 'APPROVED_EXEMPT' : 'REJECTED_VALID_WARNING',
              reviewerNote: approveExemption
                ? 'GW-2.3: Minh chứng hợp lệ. Đã cập nhật Golden Record, tính lại CPA và thu hồi cảnh báo.'
                : 'GW-2.3: Không có sai sót điểm số. Gỡ tạm hoãn và giữ nguyên hiệu lực cảnh báo.',
            }
          : a
      )
    );
    if (approveExemption && target) {
      setWarnings((prev) =>
        prev.map((w) =>
          w.studentId === target.studentId ? { ...w, status: 'REVOKED' } : w
        )
      );
    }
  };

  // Data Steward: Khớp nối thủ công (GW-2.1)
  const handleManualMatch = (xrefId: number, targetStudentId: string) => {
    setXrefs((prev) =>
      prev.map((x) =>
        x.id === xrefId
          ? {
              ...x,
              studentId: targetStudentId,
              matchRule: 'MANUAL',
              confidence: 1.0,
              status: 'MATCHED',
              note: `Data Steward đã đối soát và khớp nối thủ công sang MSSV ${targetStudentId} (GW-2.1).`,
              updatedAt: new Date().toISOString().slice(0, 19),
            }
          : x
      )
    );
  };

  // TC-01: IdentityBackfillService tự động nối TS2026-0002 (UNMATCHED -> MATCHED)
  const handleRunBackfill = () => {
    const newStudentId = '20260002';
    setStudents((prev) => {
      if (prev.some((s) => s.studentId === newStudentId)) return prev;
      return [
        ...prev,
        {
          studentId: newStudentId,
          name: 'Phạm Thị C',
          email: 'c.pt260002@sis.hust.edu.vn',
          major: 'Khoa học dữ liệu & AI',
          className: 'DSAI-K71',
          department: 'Trường CNTT&TT (SoICT)',
          admissionYear: 2026,
          cpa: 3.15,
          status: 'ACTIVE',
          creditsEarned: 18,
          creditsDebt: 0,
          maskedNationalId: '001******999',
          lastSyncedAt: new Date().toISOString().slice(0, 19),
          totalLmsWarnings: 0,
          averageInternshipScore: null,
          academicRiskLevel: 'LOW',
          admission: {
            admissionYear: 2026,
            admissionMethod: 'ĐGNL',
            subjectCombination: 'K00',
            admissionScore: 88.5,
            highSchoolName: 'THPT Chu Văn An',
            priorityArea: 'KV2-NT',
          },
          lmsActivities: [],
          internships: [],
        },
      ];
    });

    setXrefs((prev) =>
      prev.map((x) =>
        x.sourceId === 'TS2026-0002'
          ? {
              ...x,
              studentId: newStudentId,
              matchRule: 'EXACT_NATIONAL_ID',
              confidence: 1.0,
              status: 'MATCHED',
              note: 'TC-01 Resolved: IdentityBackfillService tự động khớp qua CCCD sau khi SIS đồng bộ MSSV 20260002.',
              updatedAt: new Date().toISOString().slice(0, 19),
            }
          : x
      )
    );
  };

  const handleRequestSourceFix = (xrefId: number) => {
    setXrefs((prev) =>
      prev.map((x) =>
        x.id === xrefId
          ? {
              ...x,
              status: 'REVIEW_REQUIRED',
              note: 'GW-2.1: Đã gửi yêu cầu hiệu đính dữ liệu gốc sang hệ thống nguồn, chờ kỳ đồng bộ tiếp theo.',
            }
          : x
      )
    );
  };

  const pendingWarningsCount = warnings.filter((w) => w.status === 'PENDING_CVHT').length;
  const unmatchedXrefCount = xrefs.filter((x) => x.status !== 'MATCHED').length;
  const pendingAppealsCount = appeals.filter((a) => a.status === 'PENDING_REVIEW').length;

  return (
    <div className="app-shell">
      {mobileNavOpen && (
        <button
          type="button"
          className="sidebar-backdrop"
          aria-label="Đóng thanh điều hướng"
          onClick={() => setMobileNavOpen(false)}
        />
      )}

      {/* Sidebar */}
      <aside className={`sidebar ${mobileNavOpen ? 'is-open' : ''}`} aria-label="Điều hướng chính">
        <div className="sidebar-brand">
          <div className="brand-mark" aria-hidden="true">
            SSS
          </div>
          <div className="brand-info">
            <h1>Students Support System</h1>
            <p>HUST — IT4350 (Chủ đề VIII-A)</p>
          </div>
          <button
            type="button"
            className="sidebar-close-btn"
            aria-label="Đóng thanh điều hướng"
            onClick={() => setMobileNavOpen(false)}
          >
            <X size={16} />
          </button>
        </div>

        <nav className="sidebar-section" aria-label="Cổng nghiệp vụ">
          <div className="sidebar-section-label">Cổng nghiệp vụ</div>

          <button
            type="button"
            className={`nav-item ${activeTab === 'STUDENT_360' ? 'active' : ''}`}
            aria-current={activeTab === 'STUDENT_360' ? 'page' : undefined}
            onClick={() => setActiveTab('STUDENT_360')}
          >
            <GraduationCap size={17} />
            <span>Hồ sơ Sinh viên 360°</span>
          </button>

          {role !== 'STUDENT' && (
            <>
              <button
                type="button"
                className={`nav-item ${activeTab === 'ADVISOR' ? 'active' : ''}`}
                aria-current={activeTab === 'ADVISOR' ? 'page' : undefined}
                onClick={() => setActiveTab('ADVISOR')}
              >
                <LayoutDashboard size={17} />
                <span>Cố vấn học tập (CVHT)</span>
                {pendingWarningsCount > 0 && (
                  <span className="nav-badge" aria-label={`${pendingWarningsCount} hồ sơ chờ duyệt`}>
                    {pendingWarningsCount}
                  </span>
                )}
              </button>

              <button
                type="button"
                className={`nav-item ${activeTab === 'STEWARD' ? 'active' : ''}`}
                aria-current={activeTab === 'STEWARD' ? 'page' : undefined}
                onClick={() => setActiveTab('STEWARD')}
              >
                <Database size={17} />
                <span>Đối soát Định danh (MDM)</span>
                {unmatchedXrefCount > 0 && (
                  <span className="nav-badge" aria-label={`${unmatchedXrefCount} phiếu cần đối soát`}>
                    {unmatchedXrefCount}
                  </span>
                )}
              </button>

              <button
                type="button"
                className={`nav-item ${activeTab === 'REGISTRAR' ? 'active' : ''}`}
                aria-current={activeTab === 'REGISTRAR' ? 'page' : undefined}
                onClick={() => setActiveTab('REGISTRAR')}
              >
                <Gavel size={17} />
                <span>Ban Đào tạo & Khiếu nại</span>
                {pendingAppealsCount > 0 && (
                  <span className="nav-badge" aria-label={`${pendingAppealsCount} đơn chờ thẩm tra`}>
                    {pendingAppealsCount}
                  </span>
                )}
              </button>
            </>
          )}
        </nav>

        <nav className="sidebar-section" aria-label="Kiểm chứng kiến trúc">
          <div className="sidebar-section-label">Kiểm chứng kiến trúc</div>
          <button
            type="button"
            className={`nav-item ${activeTab === 'ARCH_LAB' ? 'active' : ''}`}
            aria-current={activeTab === 'ARCH_LAB' ? 'page' : undefined}
            onClick={() => setActiveTab('ARCH_LAB')}
          >
            <FlaskConical size={17} />
            <span>Kịch bản TC-01 đến TC-04</span>
          </button>
        </nav>

        <div className="sidebar-footer">
          <strong>Nhóm 5 — IT4350 (Học kỳ 2026.1)</strong>
          <span>Đào An Huy, Mai Huy Hoàng, Lại Lâm Vũ</span>
          <span>GVHD: TS. Nguyễn Bình Minh</span>
        </div>
      </aside>

      {/* Main Content */}
      <div className="main-area">
        <header className="topbar">
          <div className="topbar-left">
            <button
              type="button"
              className="mobile-menu-btn"
              aria-label="Mở thanh điều hướng"
              aria-expanded={mobileNavOpen}
              onClick={() => setMobileNavOpen(true)}
            >
              <Menu size={18} />
            </button>

            <span className="sso-tag" title="Xác thực tập trung HUST SSO (OAuth2 / OIDC)">
              <ShieldCheck size={14} />
              <span>SSO HUST: {ROLE_META[role].userDisplay}</span>
            </span>

            <button
              type="button"
              className={`mode-btn ${isLiveMode ? 'live' : 'demo'}`}
              onClick={handleToggleConnection}
              title="Chuyển đổi giữa Live Spring Boot API và Chế độ Mô phỏng Demo"
            >
              {isLiveMode ? <Wifi size={13} /> : <WifiOff size={13} />}
              <span>{isLiveMode ? `Live API (${backendUrl})` : 'Demo Mode (Mock)'}</span>
            </button>

            <label htmlFor="backend-url-field" className="sr-only">
              Địa chỉ máy chủ Spring Boot Backend
            </label>
            <input
              id="backend-url-field"
              type="url"
              className="backend-url-input"
              value={backendUrl}
              onChange={(e) => setBackendUrl(e.target.value)}
              title="Địa chỉ Spring Boot Backend (8080 hoặc 8081 với profile mock-sis)"
            />
          </div>

          <div className="topbar-right">
            <div
              className="role-switcher"
              role="group"
              aria-label="Chuyển đổi vai trò RBAC"
            >
              {(Object.keys(ROLE_META) as UserRole[]).map((r) => (
                <button
                  key={r}
                  type="button"
                  className={`role-btn ${role === r ? 'active' : ''}`}
                  aria-pressed={role === r}
                  onClick={() => handleRoleChange(r)}
                >
                  {r === 'STUDENT' && <GraduationCap size={13} />}
                  {r === 'ADVISOR' && <Users size={13} />}
                  {r === 'STEWARD' && <UserCheck size={13} />}
                  {r === 'REGISTRAR' && <Gavel size={13} />}
                  <span>{ROLE_META[r].label}</span>
                </button>
              ))}
            </div>
          </div>
        </header>

        <main className="content-wrapper">
          {statusMessage && (
            <div className="banner banner-info flex-between" role="status">
              <span>{statusMessage}</span>
              <button
                type="button"
                className="btn btn-outline btn-sm"
                onClick={() => setStatusMessage('')}
              >
                Đóng
              </button>
            </div>
          )}

          {activeTab === 'STUDENT_360' && (
            <Student360View
              student={selectedStudent}
              allStudents={students}
              xrefs={xrefs}
              role={role}
              onSelectStudent={setSelectedStudentId}
              onSimulateLmsEvent={handleSimulateLmsEvent}
              onSubmitAppeal={handleSubmitAppeal}
              onFetchLive360={handleFetchLive360}
              isLiveMode={isLiveMode}
            />
          )}

          {activeTab === 'ADVISOR' && (
            <AdvisorDashboard
              students={students}
              warningDrafts={warnings}
              notifications={notifications}
              onInspectStudent={(id) => {
                setSelectedStudentId(id);
                setActiveTab('STUDENT_360');
              }}
              onApproveWarning={handleApproveWarning}
              onDeferWarning={handleDeferWarning}
            />
          )}

          {activeTab === 'STEWARD' && (
            <DataStewardView
              xrefs={xrefs}
              students={students}
              onManualMatch={handleManualMatch}
              onRunBackfill={handleRunBackfill}
              onRequestSourceFix={handleRequestSourceFix}
            />
          )}

          {activeTab === 'REGISTRAR' && (
            <AcademicAffairsView
              warnings={warnings}
              appeals={appeals}
              onRevokeWarning={handleRevokeWarning}
              onResolveAppeal={handleResolveAppeal}
            />
          )}

          {activeTab === 'ARCH_LAB' && (
            <ArchitectureLabView
              selectedStudent={selectedStudent}
              isLiveMode={isLiveMode}
              onTriggerTc01Backfill={handleRunBackfill}
            />
          )}
        </main>
      </div>
    </div>
  );
}

export default App;
