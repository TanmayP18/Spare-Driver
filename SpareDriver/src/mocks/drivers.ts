import { DriverSummary } from '../types';

export const MOCK_DRIVERS: DriverSummary[] = [
  {
    id: 'drv_1',
    name: 'Rajesh Kumar',
    initials: 'RK',
    verificationStatus: 'verified',
    avgRating: 4.8,
    reviewCount: 124,
    experienceYears: 8,
    indicativeRate: 150,
    isRecommended: true,
    about: 'Professional driver with 8 years of experience. Familiar with all routes in the city.'
  },
  {
    id: 'drv_2',
    name: 'Amit Sharma',
    initials: 'AS',
    verificationStatus: 'pending',
    avgRating: 4.2,
    reviewCount: 16,
    experienceYears: 3,
    indicativeRate: 120,
    isRecommended: false,
    about: 'Safe and calm driver. Excellent for outstation trips.'
  },
  {
    id: 'drv_3',
    name: 'Suresh Patil',
    initials: 'SP',
    verificationStatus: 'verified',
    avgRating: 4.9,
    reviewCount: 300,
    experienceYears: 12,
    indicativeRate: 200,
    isRecommended: true,
    about: 'Veteran driver. Punctual and highly reliable.'
  }
];
