import axiosClient from './axiosClient';
import type { Student360Dto, StudentXref } from '../types/sss';

export const sssApi = {
  // Kiểm tra kết nối backend (thử lấy hồ sơ 360 hoặc danh sách LMS)
  async pingBackend(): Promise<boolean> {
    try {
      await axiosClient.get('/api/lms/activities');
      return true;
    } catch {
      return false;
    }
  },

  // GET /api/students/{studentId}/360 (Student360Controller)
  async getStudent360(studentId: string): Promise<Student360Dto> {
    const res = await axiosClient.get<Student360Dto>(`/api/students/${studentId}/360`);
    return res.data;
  },

  // POST /dev/lms/sync (LmsDevController — TC-02 Idempotent Sync)
  async triggerLmsSync(): Promise<{ status: number; data: string }> {
    const res = await axiosClient.post<string>('/dev/lms/sync');
    return { status: res.status, data: res.data };
  },

  // POST /api/admin/admission/sync?year=2026 (AdmissionController — TC-01)
  async triggerAdmissionSync(year = 2026): Promise<{ status: number; data: string }> {
    const res = await axiosClient.post<string>(`/api/admin/admission/sync?year=${year}`);
    return { status: res.status, data: res.data };
  },

  // GET /api/lms/activities (LmsActivityController)
  async getAllLmsActivities(): Promise<unknown[]> {
    const res = await axiosClient.get<unknown[]>('/api/lms/activities');
    return res.data;
  },

  // POST /api/enterprise/internships (InternshipController — TC-04 X-API-Key)
  async pushEnterpriseInternships(
    payload: unknown[],
    apiKey?: string
  ): Promise<{ status: number; data: unknown }> {
    const headers: Record<string, string> = {};
    if (apiKey !== undefined) {
      headers['X-API-Key'] = apiKey;
    }
    const res = await axiosClient.post('/api/enterprise/internships', payload, {
      headers,
      validateStatus: () => true,
    });
    return { status: res.status, data: res.data };
  },

  // GET /dev/identity/review (DevController — mock-sis profile)
  async getIdentityReviewQueue(): Promise<StudentXref[]> {
    const res = await axiosClient.get<StudentXref[]>('/dev/identity/review');
    return res.data;
  },

  // POST /dev/identity/{id}/approve?studentId=... (DevController)
  async approveIdentityMatch(id: number, studentId: string): Promise<StudentXref> {
    const res = await axiosClient.post<StudentXref>(
      `/dev/identity/${id}/approve?studentId=${encodeURIComponent(studentId)}`
    );
    return res.data;
  },
};
