import { Employee, Rank, EmployeeStatus, ORGANIZATION_STRUCTURE } from './types';

export const MOCK_EMPLOYEES: Employee[] = [
  {
    id: '1',
    matricule: '12345',
    cnrps: '9876543210',
    name: 'محمد صالح بن علي',
    unitCategory: ORGANIZATION_STRUCTURE.SERVICES_COMPANIES.name,
    department: 'السريّة الأولى',
    rank: Rank.CAPTAIN,
    joinDate: '2015-03-10',
    lastPromotionDate: '2020-01-01',
    status: EmployeeStatus.ACTIVE,
    cin: '05555555',
    birthDate: '1990-05-15',
    birthPlace: 'تونس',
    maritalStatus: 'متزوج',
    address: 'حي الزهور، تونس',
    phone1: '98123456',
    leaves: [],
    sanctions: [
      { id: 's1', employeeId: '1', type: 'إنذار', source: 'الرئيس المباشر', date: '2021-05-20', reason: 'تأخير متكرر' }
    ],
    trainings: [
      { id: 't1', employeeId: '1', type: 'حفظ النظام العام', center: 'مدرسة الشرطة بصلامبو', startDate: '2016-01-10', duration: '3 أشهر', result: 'بنجاح' }
    ],
    medals: [],
    healthExemptions: [],
    photoUrl: undefined // Removed external URL for offline support
  },
  {
    id: '2',
    matricule: '67890',
    cnrps: '1234567890',
    name: 'أنيس بن عمار',
    unitCategory: ORGANIZATION_STRUCTURE.SUPPORT_COMPANY.name,
    department: 'كتابة الفوج',
    rank: Rank.LIEUTENANT,
    joinDate: '2018-06-01',
    lastPromotionDate: '2021-01-01',
    status: EmployeeStatus.ACTIVE,
    cin: '06666666',
    birthDate: '1992-11-20',
    birthPlace: 'سوسة',
    maritalStatus: 'أعزب',
    address: 'سوسة المدينة',
    phone1: '50123456',
    leaves: [],
    sanctions: [],
    trainings: [],
    medals: [],
    healthExemptions: [],
    photoUrl: undefined // Removed external URL for offline support
  }
];

export const COLORS = {
  primary: '#0f172a',
  accent: '#0ea5e9',
  bg: '#f1f5f9'
};