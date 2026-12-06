export type UserRole = 'STUDENT' | 'ADVISOR' | 'STEWARD' | 'REGISTRAR';

export type AcademicRiskLevel = 'LOW' | 'MEDIUM' | 'HIGH';

export type MatchStatus = 'MATCHED' | 'REVIEW_REQUIRED' | 'UNMATCHED' | 'CONFLICT';

export type SourceSystem = 'SIS' | 'ADMISSION' | 'LMS' | 'ENTERPRISE';

export interface AdmissionSummaryDto {
  admissionYear: number;
  admissionMethod: string;
  subjectCombination: string;
  admissionScore: number;
  highSchoolName: string;
  priorityArea: string;
}

export interface LmsActivitySummaryDto {
  externalEventId: string;
  courseCode: string;
  eventType:
    | 'ABSENCE_WARNING'
    | 'ABSENCE'
    | 'ASSIGNMENT_MISSED'
    | 'LATE_SUBMISSION'
    | 'QUIZ_FAILED'
    | string;
  details: string;
  occurredAt: string;
}

export interface InternshipSummaryDto {
  companyName: string;
  positionTitle: string;
  semester: string;
  status: string;
  mentorName: string;
  evaluationScore: number | null;
  mentorFeedback: string;
  startDate: string;
  endDate: string;
}

export interface Student360Dto {
  studentId: string;
  name: string;
  email: string;
  major: string;
  className: string;
  department?: string;
  admissionYear: number;
  cpa: number | null;
  status: string;
  creditsEarned?: number;
  creditsDebt?: number;
  maskedNationalId?: string;
  lastSyncedAt?: string;

  // Derived Metrics (Decision Support)
  totalLmsWarnings: number;
  averageInternshipScore: number | null;
  academicRiskLevel: AcademicRiskLevel;

  // 3 Other Sources
  admission: AdmissionSummaryDto | null;
  lmsActivities: LmsActivitySummaryDto[];
  internships: InternshipSummaryDto[];
}

export interface StudentXref {
  id: number;
  sourceSystem: SourceSystem;
  sourceId: string;
  studentId: string | null;
  rawName?: string;
  rawNationalIdMasked?: string;
  matchRule:
    | 'MSSV'
    | 'EXACT_STUDENT_ID'
    | 'NATIONAL_ID'
    | 'EXACT_NATIONAL_ID'
    | 'EMAIL'
    | 'EXACT_EMAIL'
    | 'NAME'
    | 'CONFLICT'
    | 'MANUAL'
    | 'PENDING_SIS'
    | null;
  confidence: number;
  status: MatchStatus;
  note: string;
  updatedAt: string;
}

export interface WarningDraft {
  id: string;
  studentId: string;
  studentName: string;
  className: string;
  cpa: number;
  creditsDebt: number;
  lmsWarnings: number;
  ruleTriggered: 'BR-01' | 'BR-02' | 'BR-03';
  proposedLevel: string;
  status: 'PENDING_CVHT' | 'APPROVED_OFFICIAL' | 'DEFERRED_BPMN2' | 'REVOKED';
  createdAt: string;
  advisorNote?: string;
}

export interface AppealTicket {
  id: string;
  studentId: string;
  studentName: string;
  warningId: string;
  reason: string;
  evidenceFile: string;
  submittedAt: string;
  daysSinceNotice: number; // BR-04: <= 7 days valid, > 7 days auto-rejected
  status: 'PENDING_REVIEW' | 'AUTO_REJECTED_OVERDUE' | 'APPROVED_EXEMPT' | 'REJECTED_VALID_WARNING';
  reviewerNote?: string;
}

export interface NotificationLog {
  id: string;
  timestamp: string;
  recipient: string;
  channel: 'APP_PUSH' | 'EMAIL' | 'SMS_PARENT' | 'CALENDAR_1ON1';
  rule: string;
  message: string;
}

export interface TestCaseResult {
  id: 'TC-01' | 'TC-02' | 'TC-03' | 'TC-04';
  status: 'IDLE' | 'RUNNING' | 'PASSED' | 'FAILED';
  httpStatus?: number;
  summary: string;
  logs: string[];
  timestamp?: string;
}
