import { MOCK_REPORTS, MOCK_USERS, getAdminStats, updateMockReport, updateMockUserVerification } from '../mocks/adminData';
import { Report, UserSummary, AdminStats, ReportStatus } from '../types';

export const AdminService = {
  getStats: async (): Promise<AdminStats> => {
    return new Promise(resolve => setTimeout(() => resolve(getAdminStats()), 300));
  },

  getVerificationQueue: async (): Promise<UserSummary[]> => {
    return new Promise(resolve => setTimeout(() => {
      resolve(MOCK_USERS.filter(u => u.role === 'driver' && u.verificationStatus === 'pending'));
    }, 300));
  },

  updateVerification: async (userId: string, status: 'verified' | 'rejected' | 'suspended'): Promise<void> => {
    return new Promise(resolve => setTimeout(() => {
      updateMockUserVerification(userId, status);
      resolve();
    }, 300));
  },

  getReports: async (): Promise<Report[]> => {
    return new Promise(resolve => setTimeout(() => resolve([...MOCK_REPORTS]), 300));
  },

  getReportById: async (id: string): Promise<Report | undefined> => {
    return new Promise(resolve => setTimeout(() => resolve(MOCK_REPORTS.find(r => r.id === id)), 300));
  },

  updateReportStatus: async (reportId: string, status: ReportStatus): Promise<void> => {
    return new Promise(resolve => setTimeout(() => {
      updateMockReport(reportId, status);
      resolve();
    }, 300));
  },

  getUsers: async (): Promise<UserSummary[]> => {
    return new Promise(resolve => setTimeout(() => resolve([...MOCK_USERS]), 300));
  },

  getUserById: async (id: string): Promise<UserSummary | undefined> => {
    return new Promise(resolve => setTimeout(() => resolve(MOCK_USERS.find(u => u.id === id)), 300));
  }
};
