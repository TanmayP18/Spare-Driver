import { Review, Report } from '../types';

export const InteractionService = {
  submitReview: async (review: Omit<Review, 'id'>): Promise<Review> => {
    return new Promise((resolve) => {
      setTimeout(() => {
        resolve({ ...review, id: `rev_${Date.now()}` });
      }, 500);
    });
  },

  submitReport: async (report: Pick<Report, 'reportedUserId' | 'category' | 'description'>): Promise<Report> => {
    return new Promise((resolve) => {
      setTimeout(() => {
        resolve({
          ...report,
          id: `rep_${Date.now()}`,
          reporterId: 'cust_mock_1',
          reporterName: 'Anil Sharma',
          reportedUserName: 'Mock Driver',
          status: 'open',
          date: new Date().toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })
        });
      }, 500);
    });
  }
};
