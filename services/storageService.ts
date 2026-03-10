import { Employee, Leave, Sanction, LeaveType } from '../types';
import { MOCK_EMPLOYEES } from '../constants';

const EMP_KEY = 'hr_sys_employees';

export const getEmployees = (): Employee[] => {
  const data = localStorage.getItem(EMP_KEY);
  if (!data) {
    localStorage.setItem(EMP_KEY, JSON.stringify(MOCK_EMPLOYEES));
    return MOCK_EMPLOYEES;
  }
  return JSON.parse(data);
};

export const saveEmployee = (employee: Employee): void => {
  const employees = getEmployees();
  const index = employees.findIndex(e => e.id === employee.id);
  
  if (index >= 0) {
    employees[index] = employee;
  } else {
    employees.push(employee);
  }
  
  localStorage.setItem(EMP_KEY, JSON.stringify(employees));
};

export const deleteEmployee = (id: string): void => {
  const employees = getEmployees();
  const filtered = employees.filter(e => e.id !== id);
  localStorage.setItem(EMP_KEY, JSON.stringify(filtered));
};

export const calculateEndDate = (startDate: string, duration: number): string => {
  const start = new Date(startDate);
  // Subtract 1 day because if I take 1 day leave on 01/01, it ends on 01/01
  const end = new Date(start);
  end.setDate(start.getDate() + duration - 1);
  return end.toISOString().split('T')[0];
};

export const checkLeaveOverlap = (leaves: Leave[], newStart: string, newEnd: string): boolean => {
  const start = new Date(newStart);
  const end = new Date(newEnd);

  return leaves.some(leave => {
    const lStart = new Date(leave.startDate);
    const lEnd = new Date(leave.endDate);
    return start <= lEnd && end >= lStart;
  });
};

export const calculateLeaveBalance = (employee: Employee): { total: number, used: number, remaining: number } => {
  const totalAnnualBalance = 45;
  const usedBalance = employee.leaves
    .filter(l => l.deducted && l.decisionStatus !== 'عدم مصادقة')
    .reduce((acc, curr) => acc + curr.duration, 0) || 0;
  
  const remainingBalance = Math.max(0, totalAnnualBalance - usedBalance);
  
  return { total: totalAnnualBalance, used: usedBalance, remaining: remainingBalance };
};

export const calculateHealthLeaveStats = (employee: Employee) => {
  const healthRelatedLeaves = employee.leaves.filter(l => 
      (l.type === LeaveType.SICK || l.type === LeaveType.MATERNITY) && 
      l.decisionStatus !== 'عدم مصادقة'
  );
  const totalDays = healthRelatedLeaves.reduce((acc, curr) => acc + curr.duration, 0);
  const count = healthRelatedLeaves.length;
  return { totalDays, count };
};

export const calculateAge = (birthDate: string): number => {
  if (!birthDate) return 0;
  const today = new Date();
  const birth = new Date(birthDate);
  let age = today.getFullYear() - birth.getFullYear();
  const m = today.getMonth() - birth.getMonth();
  if (m < 0 || (m === 0 && today.getDate() < birth.getDate())) {
      age--;
  }
  return age;
};
