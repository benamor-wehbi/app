import React, { useState, useEffect } from 'react';
import { getEmployees, calculateLeaveBalance } from '../services/storageService';
import { Printer, FileText, Users, User, Stethoscope, AlertOctagon, Medal, CalendarDays, Activity, BarChart3, PieChart as PieChartIcon, Award, Filter, Calendar, Building2, ChevronLeft, MapPin, Gavel, Download, Search, X } from 'lucide-react';
import { Employee, DEPARTMENT_HIERARCHY, LeaveType, Rank, EmployeeStatus, ORGANIZATION_STRUCTURE } from '../types';
import { useToast } from '../contexts/ToastContext';
import { usePrint } from '../hooks/usePrint';
import ConfirmModal from './ConfirmModal';
import SmartSelect from './SmartSelect';
import TunisianEmblem from './TunisianEmblem';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer, PieChart, Pie, Cell } from 'recharts';

import * as XLSX from 'xlsx';

type CollectiveReportType = 'general' | 'sanctions' | 'promotions' | 'medals' | 'sick_all' | 'sick_normal' | 'sick_psych' | 'sick_accident' | 'location' | 'council' | 'health_exemptions' | 'annual_leaves';
type ViewMode = 'individual' | 'collective' | 'stats';
type FilterPeriod = 'year' | 'month' | 'range';

const tunisiaFlag = "data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHZpZXdCb3g9IjAgMCAxMjAwIDgwMCI+PHJlY3Qgd2lkdGg9IjEyMDAiIGhlaWdodD0iODAwIiBmaWxsPSIjRTcwMDEzIi8+PGNpcmNsZSBjeD0iNjAwIiBjeT0iNDAwIiByPSIyNDAiIGZpbGw9IiNGRkYiLz48cGF0aCBkPSJNNTk2LjEgMjc4LjRhMTIzLjggMTIzLjggMCAxMDAgMjQzLjIgMTIzLjggMTIzLjggMCAwMDAtMjQzLjJ6bTEzLjkgNDQuOGE4MS4yIDgxLjIgMCAxMTAgMTU2LjMgODEuMiA4MS4yIDAgMDEwLTE1Ni4zem03MSAzOS41bDE0LjIgNDYuNSA0Ny45LTIuOS0zNy4zIDMwIDEyLjggNDYuOS0zOS43LTI2LjgtMzkuNyAyNi44IDEyLjgtNDYuOS0zNy4zLTMwIDQ3LjkgMi45eiIgZmlsbD0iI0U3MDAxMyIvPjwvc3ZnPg==";

const Reports: React.FC = () => {
  const { toast } = useToast();
  const { isPreviewMode, enterPreview, exitPreview, print } = usePrint();
  const [employees, setEmployees] = useState<Employee[]>([]);
  const [viewMode, setViewMode] = useState<ViewMode>('stats'); // Default to stats for dashboard feel
  
  // Individual State
  const [selectedEmpId, setSelectedEmpId] = useState<string>('');
  
  // Collective State
  const [collectiveType, setCollectiveType] = useState<CollectiveReportType>('general');
  
  // Filters State
  const [periodType, setPeriodType] = useState<FilterPeriod>('year');
  const [selectedYear, setSelectedYear] = useState(new Date().getFullYear());
  const [selectedMonth, setSelectedMonth] = useState(new Date().getMonth() + 1);
  const [rangeStart, setRangeStart] = useState('');
  const [rangeEnd, setRangeEnd] = useState('');
  
  // Unit & Dept Filter State
  const [selectedUnit, setSelectedUnit] = useState<string>('');
  const [selectedDept, setSelectedDept] = useState<string>('');

  // Annual Leave Status Filter State
  const [leaveStatusFilter, setLeaveStatusFilter] = useState<'all' | 'exhausted' | 'remaining'>('all');
  const [searchQuery, setSearchQuery] = useState('');

  useEffect(() => {
    setEmployees(getEmployees());
  }, []);

  const selectedEmp = employees.find(e => e.id === selectedEmpId);

  // Derived filtered employees list based on Unit/Dept selection
  const filteredEmployees = employees.filter(emp => {
      if (selectedUnit && emp.unitCategory !== selectedUnit) return false;
      if (selectedDept && emp.department !== selectedDept) return false;
      return true;
  });

  const handlePrintRequest = () => enterPreview();
  const closePreview = () => exitPreview();
  const executePrint = () => print();

  const isDateInPeriod = (dateStr: string): boolean => {
    if (!dateStr) return false;
    const d = new Date(dateStr);
    
    if (periodType === 'year') {
      return d.getFullYear() === selectedYear;
    }
    if (periodType === 'month') {
      return d.getFullYear() === selectedYear && (d.getMonth() + 1) === selectedMonth;
    }
    if (periodType === 'range') {
      if (!rangeStart || !rangeEnd) return true;
      return dateStr >= rangeStart && dateStr <= rangeEnd;
    }
    return true;
  };

  const getPeriodText = () => {
    if (periodType === 'year') return `سنة ${selectedYear}`;
    if (periodType === 'month') return `شهر ${selectedMonth} / ${selectedYear}`;
    if (periodType === 'range') return `من ${rangeStart} إلى ${rangeEnd}`;
    return '';
  };

  const getFilterText = () => {
     let text = "";
     if (selectedUnit) text += ` - ${selectedUnit}`;
     if (selectedDept) text += ` (${selectedDept})`;
     return text;
  };

  // --- Statistics Logic (Uses filteredEmployees) ---
  const getRankData = () => {
    const counts = filteredEmployees.reduce((acc, emp) => {
      acc[emp.rank] = (acc[emp.rank] || 0) + 1;
      return acc;
    }, {} as Record<string, number>);

    return Object.entries(counts).map(([name, value]) => ({ name, value }));
  };

  const getAgeData = () => {
      const today = new Date();
      const ageGroups = { '20-30': 0, '30-40': 0, '40-50': 0, '50+': 0 };

      filteredEmployees.forEach(emp => {
          if (emp.birthDate && emp.status === EmployeeStatus.ACTIVE) {
              const birth = new Date(emp.birthDate);
              let age = today.getFullYear() - birth.getFullYear();
              const m = today.getMonth() - birth.getMonth();
              if (m < 0 || (m === 0 && today.getDate() < birth.getDate())) age--;

              if (age >= 20 && age < 30) ageGroups['20-30']++;
              else if (age >= 30 && age < 40) ageGroups['30-40']++;
              else if (age >= 40 && age < 50) ageGroups['40-50']++;
              else if (age >= 50) ageGroups['50+']++;
          }
      });
      return [
        { name: '20-30 سنة', value: ageGroups['20-30'] },
        { name: '30-40 سنة', value: ageGroups['30-40'] },
        { name: '40-50 سنة', value: ageGroups['40-50'] },
        { name: '+50 سنة', value: ageGroups['50+'] },
      ];
  };

  const getUnitData = () => {
      // If a specific unit is selected, show Department distribution instead
      if (selectedUnit) {
          const counts: Record<string, number> = {};
          filteredEmployees.forEach(emp => {
              if (emp.department) {
                  counts[emp.department] = (counts[emp.department] || 0) + 1;
              }
          });
          return Object.entries(counts).map(([name, value]) => ({ name, value }));
      } else {
          // Show Unit distribution
          const counts: Record<string, number> = {};
          filteredEmployees.forEach(emp => {
              if (emp.unitCategory) {
                  counts[emp.unitCategory] = (counts[emp.unitCategory] || 0) + 1;
              }
          });
          return Object.entries(counts).map(([name, value]) => ({ name, value }));
      }
  };

  const getGovernorateData = () => {
    const counts: Record<string, number> = {};
    filteredEmployees.forEach(emp => {
        const gov = emp.governorate || 'غير محدد';
        counts[gov] = (counts[gov] || 0) + 1;
    });
    return Object.entries(counts).map(([name, value]) => ({ name, value }));
  };

  const getLeaveData = () => {
    const counts: Record<string, number> = { 'مرض': 0, 'سنوية': 0, 'أخرى': 0 };
    filteredEmployees.forEach(emp => {
      emp.leaves.forEach(l => {
        // Filter leaves by period if needed, currently aggregating total leaves for filtered employees
        if (l.type === LeaveType.SICK) counts['مرض']++;
        else if (l.type === LeaveType.ANNUAL) counts['سنوية']++;
        else counts['أخرى']++;
      });
    });
    return [
      { name: 'عطل مرض', value: counts['مرض'], color: '#ef4444' },
      { name: 'عطل سنوية', value: counts['سنوية'], color: '#10b981' },
      { name: 'أخرى', value: counts['أخرى'], color: '#f59e0b' },
    ];
  };

  const getSanctionStats = () => {
    let totalSanctions = 0;
    let employeesWithSanctions = 0;
    filteredEmployees.forEach(emp => {
      if (emp.sanctions.length > 0) {
        employeesWithSanctions++;
        totalSanctions += emp.sanctions.length;
      }
    });
    return { totalSanctions, employeesWithSanctions };
  };

  const getHealthExemptionTypeData = () => {
      const counts: Record<string, number> = {};
      filteredEmployees.forEach(emp => {
        if (emp.healthExemptions) {
          emp.healthExemptions.forEach(ex => {
            if (isDateInPeriod(ex.startDate)) {
               counts[ex.type] = (counts[ex.type] || 0) + 1;
            }
          });
        }
      });
      return Object.entries(counts).map(([name, value]) => ({ name, value }));
  };

  const renderStats = () => {
    const rankData = getRankData();
    const leaveData = getLeaveData();
    const ageData = getAgeData();
    const unitData = getUnitData();
    const governorateData = getGovernorateData();
    const healthExemptionTypeData = getHealthExemptionTypeData();
    const { totalSanctions, employeesWithSanctions } = getSanctionStats();

    const getHealthExemptionStats = () => {
      let totalExemptions = 0;
      let employeesWithExemptions = 0;
      filteredEmployees.forEach(emp => {
        if (emp.healthExemptions && emp.healthExemptions.length > 0) {
           const relevantExemptions = emp.healthExemptions.filter(ex => isDateInPeriod(ex.startDate));
           if (relevantExemptions.length > 0) {
             employeesWithExemptions++;
             totalExemptions += relevantExemptions.length;
           }
        }
      });
      return { totalExemptions, employeesWithExemptions };
    };

    const { totalExemptions, employeesWithExemptions } = getHealthExemptionStats();

    return (
      <div className="space-y-6 animate-fade-in pb-10 print-area-stats">
        <div className="hidden print-only">
             <Header title={`التقرير الإحصائي والتحليلي ${getFilterText()} - ${new Date().toLocaleDateString('ar-TN')}`} />
        </div>

        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
           <div className="bg-white p-6 rounded-xl shadow-sm border border-slate-100 flex items-center justify-between print:border-black">
              <div><p className="text-slate-500 font-bold text-sm">عدد الموظفين (المفلتر)</p><h3 className="text-3xl font-extrabold text-slate-800">{filteredEmployees.length}</h3></div>
              <Users size={32} className="text-blue-500 opacity-20" />
           </div>
           <div className="bg-white p-6 rounded-xl shadow-sm border border-slate-100 flex items-center justify-between print:border-black">
              <div><p className="text-slate-500 font-bold text-sm">عدد العقوبات المسجلة</p><h3 className="text-3xl font-extrabold text-red-600">{totalSanctions}</h3></div>
              <AlertOctagon size={32} className="text-red-500 opacity-20" />
           </div>
           <div className="bg-white p-6 rounded-xl shadow-sm border border-slate-100 flex items-center justify-between print:border-black">
              <div><p className="text-slate-500 font-bold text-sm">الإعفاءات الصحية</p><h3 className="text-3xl font-extrabold text-orange-600">{totalExemptions}</h3></div>
              <Stethoscope size={32} className="text-orange-500 opacity-20" />
           </div>
           <div className="bg-white p-6 rounded-xl shadow-sm border border-slate-100 flex items-center justify-between print:border-black">
              <div><p className="text-slate-500 font-bold text-sm">نسبة الانضباط</p><h3 className="text-3xl font-extrabold text-green-600">{filteredEmployees.length > 0 ? Math.round(((filteredEmployees.length - employeesWithSanctions) / filteredEmployees.length) * 100) : 0}%</h3></div>
              <Activity size={32} className="text-green-500 opacity-20" />
           </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 print:block print:space-y-6">
          <div className="bg-white p-6 rounded-xl shadow-sm border border-slate-100 min-h-[300px] print:border-black print:break-inside-avoid">
            <h3 className="text-lg font-bold text-slate-800 mb-6 border-b pb-2">توزيع الرتب العسكرية</h3>
            <ResponsiveContainer width="100%" height={250}>
              <BarChart data={rankData} layout="vertical" margin={{ top: 5, right: 30, left: 20, bottom: 5 }}>
                <CartesianGrid strokeDasharray="3 3" horizontal={false} />
                <XAxis type="number" />
                <YAxis dataKey="name" type="category" width={100} tick={{fontSize: 11}} />
                <Tooltip />
                <Bar dataKey="value" fill="#0f172a" radius={[0, 4, 4, 0]} name="العدد" barSize={20} />
              </BarChart>
            </ResponsiveContainer>
          </div>

          <div className="bg-white p-6 rounded-xl shadow-sm border border-slate-100 min-h-[300px] print:border-black print:break-inside-avoid">
            <h3 className="text-lg font-bold text-slate-800 mb-6 border-b pb-2">{selectedUnit ? 'توزيع الموظفين حسب الأقسام' : 'توزيع الموظفين حسب الوحدات'}</h3>
            <ResponsiveContainer width="100%" height={250}>
                <BarChart data={unitData} margin={{ top: 10, right: 10, left: 10, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" vertical={false} />
                    <XAxis dataKey="name" tick={{fontSize: 10}} interval={0} />
                    <YAxis tick={{fontSize: 10}} />
                    <Tooltip />
                    <Bar dataKey="value" fill="#6366f1" radius={[4, 4, 0, 0]} name="العدد" barSize={40} />
                </BarChart>
            </ResponsiveContainer>
          </div>

          <div className="bg-white p-6 rounded-xl shadow-sm border border-slate-100 min-h-[300px] print:border-black print:break-inside-avoid">
            <h3 className="text-lg font-bold text-slate-800 mb-6 border-b pb-2">التوزيع حسب الولاية</h3>
            <ResponsiveContainer width="100%" height={250}>
              <BarChart data={governorateData} margin={{ top: 10, right: 10, left: 10, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} />
                  <XAxis dataKey="name" tick={{fontSize: 10}} interval={0} />
                  <YAxis tick={{fontSize: 10}} />
                  <Tooltip />
                  <Bar dataKey="value" fill="#f59e0b" radius={[4, 4, 0, 0]} name="العدد" barSize={30} />
              </BarChart>
            </ResponsiveContainer>
          </div>

          <div className="bg-white p-6 rounded-xl shadow-sm border border-slate-100 min-h-[300px] print:border-black print:break-inside-avoid">
            <h3 className="text-lg font-bold text-slate-800 mb-6 border-b pb-2">إحصائيات العطل</h3>
            <div className="flex justify-center h-[250px]">
               <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={leaveData}
                    cx="50%"
                    cy="50%"
                    innerRadius={60}
                    outerRadius={100}
                    paddingAngle={5}
                    dataKey="value"
                  >
                    {leaveData.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={entry.color} />
                    ))}
                  </Pie>
                  <Tooltip />
                  <Legend />
                </PieChart>
              </ResponsiveContainer>
            </div>
          </div>

          {healthExemptionTypeData.length > 0 && (
            <div className="bg-white p-6 rounded-xl shadow-sm border border-slate-100 min-h-[300px] print:border-black print:break-inside-avoid">
              <h3 className="text-lg font-bold text-slate-800 mb-6 border-b pb-2">توزيع الإعفاءات الصحية</h3>
              <ResponsiveContainer width="100%" height={250}>
                <BarChart data={healthExemptionTypeData} margin={{ top: 10, right: 10, left: 10, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" vertical={false} />
                    <XAxis dataKey="name" tick={{fontSize: 10}} interval={0} />
                    <YAxis tick={{fontSize: 10}} />
                    <Tooltip />
                    <Bar dataKey="value" fill="#ea580c" radius={[4, 4, 0, 0]} name="العدد" barSize={40} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>
        
        <div className="hidden print-only">
             <Footer />
        </div>
      </div>
    );
  };

  const renderCollectiveContent = () => {
    let title = '';
    let content = null;
    let dataList: any[] = [];
    const periodText = getPeriodText();
    const filterText = getFilterText();

    const handleExportExcel = () => {
      let dataToExport: any[] = [];
      let fileName = `Report_${collectiveType}_${new Date().toISOString().split('T')[0]}`;
      let sheetName = "Report";

      switch (collectiveType) {
          case 'general':
              sheetName = "قائمة الموظفين";
              dataToExport = filteredEmployees.map(e => ({
                  'رقم الطوق': e.matricule,
                  'الاسم واللقب': e.name,
                  'الرتبة': e.rank,
                  'القسم': e.department,
                  'تاريخ الإنتداب': e.joinDate,
                  'الحالة': e.status
              }));
              break;
          case 'promotions':
              sheetName = "سجل الترقيات";
              dataToExport = filteredEmployees
                  .filter(e => isDateInPeriod(e.lastPromotionDate))
                  .sort((a,b) => new Date(b.lastPromotionDate).getTime() - new Date(a.lastPromotionDate).getTime())
                  .map(e => ({
                      'رقم الطوق': e.matricule,
                      'الاسم واللقب': e.name,
                      'الرتبة الحالية': e.rank,
                      'تاريخ الترقية الأخيرة': e.lastPromotionDate,
                      'ملاحظات': e.promotionDeferral ? `مؤجل: ${e.promotionDeferral.reason}` : '-'
                  }));
              break;
          case 'medals':
              sheetName = "سجل الأوسمة";
               filteredEmployees.forEach(e => {
                 if (e.medal2ndClassDate && isDateInPeriod(e.medal2ndClassDate)) {
                    dataToExport.push({ 'الموظف': e.name, 'رقم الطوق': e.matricule, 'الرتبة': e.rank, 'نوع الوسام': 'وسام الشرف (صنف 2)', 'تاريخ الإسناد': e.medal2ndClassDate, 'ملاحظات': 'رسمي' });
                 }
                 if (e.medal1stClassDate && isDateInPeriod(e.medal1stClassDate)) {
                    dataToExport.push({ 'الموظف': e.name, 'رقم الطوق': e.matricule, 'الرتبة': e.rank, 'نوع الوسام': 'وسام الشرف (صنف 1)', 'تاريخ الإسناد': e.medal1stClassDate, 'ملاحظات': 'رسمي' });
                 }
                 e.medals.forEach(m => {
                    if (isDateInPeriod(m.date)) {
                       dataToExport.push({ 'الموظف': e.name, 'رقم الطوق': e.matricule, 'الرتبة': e.rank, 'نوع الوسام': m.type, 'تاريخ الإسناد': m.date, 'ملاحظات': m.notes });
                    }
                 });
              });
              break;
          case 'location':
              sheetName = "التوزيع السكني";
              dataToExport = filteredEmployees
                  .sort((a,b) => (a.governorate || '').localeCompare(b.governorate || ''))
                  .map(e => ({
                      'رقم الطوق': e.matricule,
                      'الاسم واللقب': e.name,
                      'الرتبة': e.rank,
                      'الولاية': e.governorate || '-',
                      'مركز المرجع': e.policeStation || '-',
                      'العنوان': e.address
                  }));
              break;
          case 'sanctions':
              sheetName = "سجل العقوبات";
              dataToExport = filteredEmployees.flatMap(e => 
                 e.sanctions
                 .filter(s => isDateInPeriod(s.date))
                 .map(s => ({ 
                     'الموظف': e.name, 
                     'الرتبة': e.rank, 
                     'رقم الطوق': e.matricule,
                     'نوع العقوبة': s.type,
                     'التاريخ': s.date,
                     'المصدر': s.source,
                     'السبب': s.reason
                 }))
              );
              break;
          case 'council':
              sheetName = "المجلس التأديبي";
              dataToExport = filteredEmployees.flatMap(e => 
                 e.sanctions
                 .filter(s => s.source === 'المجلس')
                 .filter(s => isDateInPeriod(s.date))
                 .map(s => ({ 
                     'الموظف': e.name, 
                     'الرتبة': e.rank, 
                     'رقم الطوق': e.matricule,
                     'التاريخ': s.date,
                     'القرار': s.type,
                     'السبب': s.reason
                 }))
              );
              break;
          case 'sick_all':
          case 'sick_normal':
          case 'sick_psych':
          case 'sick_accident':
               sheetName = "عطل المرض";
               const subType = collectiveType === 'sick_normal' ? 'عادي' :
                               collectiveType === 'sick_psych' ? 'نفسي' :
                               collectiveType === 'sick_accident' ? 'حادث شغل' : null;
               
               filteredEmployees.forEach(e => {
                  const relevantLeaves = e.leaves
                    .filter(l => l.type === LeaveType.SICK)
                    .filter(l => subType ? l.sickType === subType : true)
                    .filter(l => isDateInPeriod(l.startDate));
                  
                  relevantLeaves.forEach(l => {
                      dataToExport.push({
                          'الموظف': e.name,
                          'الرتبة': e.rank,
                          'رقم الطوق': e.matricule,
                          'نوع المرض': l.sickType,
                          'تاريخ البداية': l.startDate,
                          'المدة': l.duration,
                          'إيواء': l.isHospitalized ? 'نعم' : 'لا',
                          'القرار': l.decisionStatus
                      });
                  });
               });
               break;
          case 'health_exemptions':
               sheetName = "الإعفاءات الصحية";
               filteredEmployees.forEach(e => {
                   const relevantExemptions = (e.healthExemptions || [])
                     .filter(ex => isDateInPeriod(ex.startDate));
                   
                   relevantExemptions.forEach(ex => {
                       dataToExport.push({
                           'الموظف': e.name,
                           'الرتبة': e.rank,
                           'رقم الطوق': e.matricule,
                           'نوع الإعفاء': ex.type,
                           'تاريخ البداية': ex.startDate,
                           'المدة': ex.duration,
                           'الحالة': ex.status,
                           'ملاحظات': ex.doctorNotes || '-'
                       });
                   });
               });
               break;
           case 'annual_leaves':
               sheetName = "العطل السنوية";
               dataToExport = filteredEmployees.map(e => {
                   const { used, remaining } = calculateLeaveBalance(e);
                   const percentage = Math.round((used / 45) * 100);
                   return {
                     'رقم الطوق': e.matricule,
                     'الاسم واللقب': e.name,
                     'الرتبة': e.rank,
                     'القسم': e.department,
                     'الرصيد الجملي': 45,
                     'المستهلك': used,
                     'المتبقي': remaining,
                     'نسبة الاستهلاك': `${percentage}%`
                   };
                }).sort((a, b) => {
                  const pctA = parseInt(String(a['نسبة الاستهلاك']), 10) || 0;
                  const pctB = parseInt(String(b['نسبة الاستهلاك']), 10) || 0;
                  return pctB - pctA;
                });
               break;
      }

      if (dataToExport.length === 0) {
          toast.error("لا توجد بيانات للتصدير");
          return;
      }

      const ws = XLSX.utils.json_to_sheet(dataToExport);
      const wb = XLSX.utils.book_new();
      XLSX.utils.book_append_sheet(wb, ws, sheetName);
      XLSX.writeFile(wb, `${fileName}.xlsx`);
    };

    switch (collectiveType) {
      case 'general':
        title = `قائمة الموظفين ${filterText}`;
        content = (
          <table className="w-full text-sm border-collapse border border-black text-center">
            <thead>
              <tr className="bg-slate-100">
                <th className="border border-black p-2">رقم الطوق</th>
                <th className="border border-black p-2">الاسم واللقب</th>
                <th className="border border-black p-2">الرتبة</th>
                <th className="border border-black p-2">القسم</th>
                <th className="border border-black p-2">تاريخ الإنتداب</th>
                <th className="border border-black p-2">الحالة</th>
              </tr>
            </thead>
            <tbody>
              {filteredEmployees.map(e => (
                <tr key={e.id}>
                  <td className="border border-black p-2 align-middle font-mono">{e.matricule}</td>
                  <td className="border border-black p-2 align-middle">{e.name}</td>
                  <td className="border border-black p-2 align-middle">{e.rank}</td>
                  <td className="border border-black p-2 align-middle">{e.department}</td>
                  <td className="border border-black p-2 align-middle">{e.joinDate}</td>
                  <td className="border border-black p-2 align-middle">{e.status}</td>
                </tr>
              ))}
            </tbody>
          </table>
        );
        break;
      
       case 'promotions':
        title = `سجل الترقيات ${filterText} (${periodText})`;
        content = (
           <table className="w-full text-sm border-collapse border border-black text-center">
            <thead>
              <tr className="bg-slate-100">
                <th className="border border-black p-2">رقم الطوق</th>
                <th className="border border-black p-2">الاسم واللقب</th>
                <th className="border border-black p-2">الرتبة الحالية</th>
                <th className="border border-black p-2">تاريخ الترقية الأخيرة</th>
                <th className="border border-black p-2">ملاحظات</th>
              </tr>
            </thead>
            <tbody>
              {filteredEmployees
                .filter(e => isDateInPeriod(e.lastPromotionDate))
                .sort((a,b) => new Date(b.lastPromotionDate).getTime() - new Date(a.lastPromotionDate).getTime()).map(e => (
                <tr key={e.id}>
                  <td className="border border-black p-2 align-middle font-mono">{e.matricule}</td>
                  <td className="border border-black p-2 align-middle">{e.name}</td>
                  <td className="border border-black p-2 align-middle">{e.rank}</td>
                  <td className="border border-black p-2 align-middle">{e.lastPromotionDate}</td>
                  <td className="border border-black p-2 align-middle">{e.promotionDeferral ? `مؤجل: ${e.promotionDeferral.reason}` : '-'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        );
        break;

       case 'medals':
        title = `سجل الأوسمة والتشريفات ${filterText} (${periodText})`;
        
        // Flatten list: each row is a medal
        dataList = [];
        filteredEmployees.forEach(e => {
           if (e.medal2ndClassDate && isDateInPeriod(e.medal2ndClassDate)) {
              dataList.push({ empName: e.name, empMatricule: e.matricule, empRank: e.rank, type: 'وسام الشرف (صنف 2)', date: e.medal2ndClassDate, notes: 'رسمي' });
           }
           if (e.medal1stClassDate && isDateInPeriod(e.medal1stClassDate)) {
              dataList.push({ empName: e.name, empMatricule: e.matricule, empRank: e.rank, type: 'وسام الشرف (صنف 1)', date: e.medal1stClassDate, notes: 'رسمي' });
           }
           e.medals.forEach(m => {
              if (isDateInPeriod(m.date)) {
                 dataList.push({ empName: e.name, empMatricule: e.matricule, empRank: e.rank, type: m.type, date: m.date, notes: m.notes });
              }
           });
        });

        content = (
           <table className="w-full text-sm border-collapse border border-black text-center">
            <thead>
              <tr className="bg-slate-100">
                <th className="border border-black p-2">الموظف</th>
                <th className="border border-black p-2">نوع الوسام</th>
                <th className="border border-black p-2">تاريخ الإسناد</th>
                <th className="border border-black p-2">ملاحظات</th>
              </tr>
            </thead>
            <tbody>
              {dataList.length > 0 ? dataList.map((m, idx) => (
                <tr key={idx}>
                  <td className="border border-black p-2 align-middle">
                    <div className="font-bold">{m.empName}</div>
                    <div className="text-xs text-slate-500">{m.empRank}</div>
                  </td>
                  <td className="border border-black p-2 align-middle font-bold text-yellow-700">{m.type}</td>
                  <td className="border border-black p-2 align-middle font-mono">{m.date}</td>
                  <td className="border border-black p-2 align-middle">{m.notes}</td>
                </tr>
              )) : <tr><td colSpan={4} className="border border-black p-4 text-center">لا توجد أوسمة مسجلة في هذه الفترة.</td></tr>}
            </tbody>
          </table>
        );
        break;

       case 'location':
        title = `توزيع الموظفين حسب الولاية ومرجع النظر ${filterText}`;
        content = (
          <table className="w-full text-sm border-collapse border border-black text-center">
            <thead>
              <tr className="bg-slate-100">
                <th className="border border-black p-2">رقم الطوق</th>
                <th className="border border-black p-2">الاسم واللقب</th>
                <th className="border border-black p-2">الرتبة</th>
                <th className="border border-black p-2">الولاية</th>
                <th className="border border-black p-2">مركز شرطة / حرس مرجع النظر</th>
                <th className="border border-black p-2">العنوان</th>
              </tr>
            </thead>
            <tbody>
              {filteredEmployees
                .sort((a,b) => (a.governorate || '').localeCompare(b.governorate || ''))
                .map(e => (
                <tr key={e.id}>
                  <td className="border border-black p-2 align-middle font-mono">{e.matricule}</td>
                  <td className="border border-black p-2 align-middle font-bold">{e.name}</td>
                  <td className="border border-black p-2 align-middle">{e.rank}</td>
                  <td className="border border-black p-2 align-middle font-bold">{e.governorate || '-'}</td>
                  <td className="border border-black p-2 align-middle">{e.policeStation || '-'}</td>
                  <td className="border border-black p-2 align-middle text-xs">{e.address}</td>
                </tr>
              ))}
            </tbody>
          </table>
        );
        break;

       case 'sanctions':
        title = `سجل العقوبات التأديبية ${filterText} (${periodText})`;
        dataList = filteredEmployees.flatMap(e => 
           e.sanctions
           .filter(s => isDateInPeriod(s.date))
           .map(s => ({ ...s, empName: e.name, empMatricule: e.matricule, empRank: e.rank, employeeId: e.id }))
        );
        
        // Calculate Totals for Sanctions
        const totalSanctionsCount = dataList.length;
        const uniqueSanctionedEmployees = new Set(dataList.map(s => s.employeeId)).size;

        content = (
          <div className="space-y-4">
             {/* Summary Box */}
            <div className="border border-black p-2 flex justify-around bg-slate-50 text-sm">
                <div><span className="font-bold">العدد الجملي للعقوبات:</span> {totalSanctionsCount}</div>
                <div><span className="font-bold">عدد الموظفين المعنيين:</span> {uniqueSanctionedEmployees}</div>
            </div>

            <table className="w-full text-sm border-collapse border border-black text-center">
                <thead>
                <tr className="bg-slate-100">
                    <th className="border border-black p-2">الموظف</th>
                    <th className="border border-black p-2">نوع العقوبة</th>
                    <th className="border border-black p-2">التاريخ</th>
                    <th className="border border-black p-2">المصدر</th>
                    <th className="border border-black p-2">السبب</th>
                </tr>
                </thead>
                <tbody>
                {dataList.length > 0 ? dataList.map((s, idx) => (
                    <tr key={idx}>
                    <td className="border border-black p-2 align-middle">
                        <div className="font-bold">{s.empName}</div>
                        <div className="text-xs text-slate-500">{s.empRank} | {s.empMatricule}</div>
                    </td>
                    <td className="border border-black p-2 align-middle text-red-700 font-bold">{s.type}</td>
                    <td className="border border-black p-2 align-middle">{s.date}</td>
                    <td className="border border-black p-2 align-middle">{s.source}</td>
                    <td className="border border-black p-2 align-middle">{s.reason}</td>
                    </tr>
                )) : <tr><td colSpan={5} className="border border-black p-4 text-center">لا توجد عقوبات مسجلة في هذه الفترة.</td></tr>}
                </tbody>
            </table>
          </div>
        );
        break;

       case 'council':
         title = `سجل الإحالات على المجلس التأديبي ${filterText} (${periodText})`;
         dataList = filteredEmployees.flatMap(e => 
            e.sanctions
            .filter(s => s.source === 'المجلس')
            .filter(s => isDateInPeriod(s.date))
            .map(s => ({ ...s, empName: e.name, empMatricule: e.matricule, empRank: e.rank, employeeId: e.id }))
         );

         content = (
           <div className="space-y-4">
              <div className="border border-black p-2 flex justify-around bg-slate-50 text-sm">
                 <div><span className="font-bold">عدد الإحالات:</span> {dataList.length}</div>
                 <div><span className="font-bold">المصدر:</span> المجلس التأديبي</div>
              </div>
 
              <table className="w-full text-sm border-collapse border border-black text-center">
                 <thead>
                 <tr className="bg-slate-100">
                     <th className="border border-black p-2">الموظف</th>
                     <th className="border border-black p-2">التاريخ</th>
                     <th className="border border-black p-2">القرار (نوع العقوبة)</th>
                     <th className="border border-black p-2">السبب / الموجب</th>
                 </tr>
                 </thead>
                 <tbody>
                 {dataList.length > 0 ? dataList.map((s, idx) => (
                     <tr key={idx}>
                     <td className="border border-black p-2 align-middle">
                         <div className="font-bold">{s.empName}</div>
                         <div className="text-xs text-slate-500">{s.empRank} | {s.empMatricule}</div>
                     </td>
                     <td className="border border-black p-2 align-middle font-mono">{s.date}</td>
                     <td className="border border-black p-2 align-middle text-red-700 font-bold">{s.type}</td>
                     <td className="border border-black p-2 align-middle">{s.reason}</td>
                     </tr>
                 )) : <tr><td colSpan={4} className="border border-black p-4 text-center">لا توجد إحالات على المجلس مسجلة في هذه الفترة.</td></tr>}
                 </tbody>
             </table>
           </div>
         );
         break;

       case 'sick_all':
       case 'sick_normal':
       case 'sick_psych':
       case 'sick_accident':
         const subType = collectiveType === 'sick_normal' ? 'عادي' :
                         collectiveType === 'sick_psych' ? 'نفسي' :
                         collectiveType === 'sick_accident' ? 'حادث شغل' : null;
         
         title = subType ? `قائمة عطل المرض (${subType}) ${filterText} - ${periodText}` : `السجل العام لعطل المرض ${filterText} - ${periodText}`;
         
         // Group by Employee
         const groupedData = filteredEmployees.map(e => {
            const relevantLeaves = e.leaves
              .filter(l => l.type === LeaveType.SICK)
              .filter(l => subType ? l.sickType === subType : true)
              .filter(l => isDateInPeriod(l.startDate))
              .sort((a, b) => new Date(b.startDate).getTime() - new Date(a.startDate).getTime());
            
            const totalDuration = relevantLeaves.reduce((acc, curr) => acc + curr.duration, 0);
            
            return {
               employee: e,
               leaves: relevantLeaves,
               totalDuration
            };
         }).filter(group => group.leaves.length > 0);
         
         // Calculate Grand Totals
         const grandTotalDays = groupedData.reduce((acc, curr) => acc + curr.totalDuration, 0);
         const grandTotalCount = groupedData.reduce((acc, curr) => acc + curr.leaves.length, 0);

         content = (
          <div className="space-y-4">
            {/* Summary Box */}
            <div className="border border-black p-2 flex justify-around bg-slate-50 text-sm">
                <div><span className="font-bold">عدد الموظفين المعنيين:</span> {groupedData.length}</div>
                <div><span className="font-bold">عدد الملفات:</span> {grandTotalCount}</div>
                <div><span className="font-bold">إجمالي أيام المرض:</span> {grandTotalDays} يوم</div>
            </div>

            <table className="w-full text-sm border-collapse border border-black text-center">
                <thead>
                <tr className="bg-slate-100">
                    <th className="border border-black p-2 w-1/4">الموظف</th>
                    <th className="border border-black p-2 w-3/5">تفاصيل العطل</th>
                    <th className="border border-black p-2 w-[15%]">المجموع</th>
                </tr>
                </thead>
                <tbody>
                {groupedData.length > 0 ? groupedData.map((group, idx) => (
                    <tr key={idx}>
                    <td className="border border-black p-2 align-middle">
                        <div className="font-bold">{group.employee.name}</div>
                        <div className="text-xs text-slate-500">{group.employee.rank}</div>
                        <div className="text-xs font-mono">{group.employee.matricule}</div>
                    </td>
                    <td className="border border-black p-0 align-middle">
                        <table className="w-full text-xs border-collapse text-center">
                            <thead>
                                <tr className="bg-slate-50 border-b border-slate-200">
                                    <th className="p-1 border-l">النوع</th>
                                    <th className="p-1 border-l">البداية</th>
                                    <th className="p-1 border-l">المدة</th>
                                    <th className="p-1 border-l">إيواء</th>
                                    <th className="p-1">القرار</th>
                                </tr>
                            </thead>
                            <tbody>
                                {group.leaves.map((l, lIdx) => (
                                    <tr key={lIdx} className="border-b border-slate-100 last:border-0 hover:bg-slate-50">
                                        <td className="p-1 border-l align-middle">{l.sickType}</td>
                                        <td className="p-1 border-l align-middle font-mono">{l.startDate}</td>
                                        <td className="p-1 border-l align-middle">{l.duration} يوم</td>
                                        <td className="p-1 border-l align-middle">{l.isHospitalized ? 'نعم' : '-'}</td>
                                        <td className="p-1 align-middle">{l.decisionStatus}</td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </td>
                    <td className="border border-black p-2 align-middle font-bold text-lg">
                        {group.totalDuration} يوم
                    </td>
                    </tr>
                )) : <tr><td colSpan={3} className="border border-black p-4 text-center">لا توجد عطل مرض مسجلة في هذه الفترة.</td></tr>}
                </tbody>
            </table>
          </div>
         );
         break;

        case 'health_exemptions':
          title = `سجل الإعفاءات الصحية ${filterText} (${periodText})`;
          
          // Group by Employee
          const groupedExemptions = filteredEmployees.map(e => {
             const relevantExemptions = (e.healthExemptions || [])
               .filter(ex => isDateInPeriod(ex.startDate))
               .sort((a, b) => new Date(b.startDate).getTime() - new Date(a.startDate).getTime());
             
             return {
                employee: e,
                exemptions: relevantExemptions
             };
          }).filter(group => group.exemptions.length > 0);
          
          const totalExemptionsCount = groupedExemptions.reduce((acc, curr) => acc + curr.exemptions.length, 0);

          content = (
            <div className="space-y-4">
              {/* Summary Box */}
              <div className="border border-black p-2 flex justify-around bg-slate-50 text-sm">
                  <div><span className="font-bold">عدد الموظفين المعنيين:</span> {groupedExemptions.length}</div>
                  <div><span className="font-bold">عدد الإعفاءات:</span> {totalExemptionsCount}</div>
              </div>

              <table className="w-full text-sm border-collapse border border-black text-center">
                  <thead>
                  <tr className="bg-slate-100">
                      <th className="border border-black p-2 w-1/4">الموظف</th>
                      <th className="border border-black p-2 w-3/4">تفاصيل الإعفاءات</th>
                  </tr>
                  </thead>
                  <tbody>
                  {groupedExemptions.length > 0 ? groupedExemptions.map((group, idx) => (
                      <tr key={idx}>
                      <td className="border border-black p-2 align-middle">
                          <div className="font-bold">{group.employee.name}</div>
                          <div className="text-xs text-slate-500">{group.employee.rank}</div>
                          <div className="text-xs font-mono">{group.employee.matricule}</div>
                      </td>
                      <td className="border border-black p-0 align-middle">
                          <table className="w-full text-xs border-collapse text-center">
                              <thead>
                                  <tr className="bg-slate-50 border-b border-slate-200">
                                      <th className="p-1 border-l">نوع الإعفاء</th>
                                      <th className="p-1 border-l">تاريخ البداية</th>
                                      <th className="p-1 border-l">المدة</th>
                                      <th className="p-1 border-l">الحالة</th>
                                      <th className="p-1">ملاحظات</th>
                                  </tr>
                              </thead>
                              <tbody>
                                  {group.exemptions.map((ex, exIdx) => (
                                      <tr key={exIdx} className="border-b border-slate-100 last:border-0 hover:bg-slate-50">
                                          <td className="p-1 border-l align-middle">{ex.type}</td>
                                          <td className="p-1 border-l align-middle font-mono">{ex.startDate}</td>
                                          <td className="p-1 border-l align-middle">{ex.duration} يوم</td>
                                          <td className="p-1 border-l align-middle">{ex.status}</td>
                                          <td className="p-1 align-middle">{ex.doctorNotes || '-'}</td>
                                      </tr>
                                  ))}
                              </tbody>
                          </table>
                      </td>
                      </tr>
                  )) : <tr><td colSpan={2} className="border border-black p-4 text-center">لا توجد إعفاءات صحية مسجلة في هذه الفترة.</td></tr>}
                  </tbody>
              </table>
            </div>
          );
          break;

        case 'annual_leaves':
          title = `كشف العطل السنوية ${filterText} (${periodText})`;
          
          // Calculate balances for all filtered employees
          let leaveBalances = filteredEmployees.map(e => {
             const { used, remaining } = calculateLeaveBalance(e);
             const percentage = Math.round((used / 45) * 100);
             
             // Get details of deducted leaves, smartly filtered by period if a specific period is selected
             const annualLeaves = e.leaves.filter(l => {
                 if (!l.deducted || l.decisionStatus === 'عدم مصادقة') return false;
                 // If year or month is selected, only show leaves that overlap with that period
                 if (periodType !== 'range' || (rangeStart && rangeEnd)) {
                     return isDateInPeriod(l.startDate) || isDateInPeriod(l.endDate);
                 }
                 return true;
             });
             
             return {
               ...e,
               usedBalance: used,
               remainingBalance: remaining,
               usagePercentage: percentage,
               annualLeavesDetails: annualLeaves
             };
          }).sort((a, b) => {
             // Sort by priority: highest remaining balance first, then by rank, then by name
             if (b.remainingBalance !== a.remainingBalance) {
                 return b.remainingBalance - a.remainingBalance;
             }
             return a.name.localeCompare(b.name, 'ar');
          });

          const exhaustedCount = leaveBalances.filter(e => e.remainingBalance === 0).length;
          const remainingCount = leaveBalances.filter(e => e.remainingBalance > 0).length;

          // Apply smart filters
          if (leaveStatusFilter === 'exhausted') {
              leaveBalances = leaveBalances.filter(e => e.remainingBalance === 0);
          } else if (leaveStatusFilter === 'remaining') {
              leaveBalances = leaveBalances.filter(e => e.remainingBalance > 0);
          }
          
          if (searchQuery) {
              const query = searchQuery.toLowerCase();
              leaveBalances = leaveBalances.filter(e => 
                  e.name.toLowerCase().includes(query) || 
                  e.matricule.includes(query)
              );
          }

          content = (
            <div className="space-y-4">
               <div className="no-print flex flex-wrap gap-4 bg-slate-100 p-4 rounded-lg border border-slate-200 items-center justify-between">
                   <div className="flex gap-2 items-center">
                       <Search size={18} className="text-slate-500" />
                       <input 
                           type="text" 
                           placeholder="بحث بالاسم أو رقم الطوق..." 
                           value={searchQuery}
                           onChange={(e) => setSearchQuery(e.target.value)}
                           className="px-3 py-1.5 rounded border text-sm w-64"
                       />
                   </div>
                   <div className="flex gap-2 items-center">
                       <Filter size={18} className="text-slate-500" />
                       <select 
                           value={leaveStatusFilter} 
                           onChange={(e) => setLeaveStatusFilter(e.target.value as any)}
                           className="px-3 py-1.5 rounded border text-sm font-bold"
                       >
                           <option value="all">الجميع ({exhaustedCount + remainingCount})</option>
                           <option value="remaining">رصيد متبقي ({remainingCount})</option>
                           <option value="exhausted">إستوفى الرصيد ({exhaustedCount})</option>
                       </select>
                   </div>
               </div>

               <div className="border border-black p-2 flex justify-around bg-slate-50 text-sm">
                  <div><span className="font-bold">العدد المعروض:</span> {leaveBalances.length}</div>
                  <div><span className="font-bold">إستوفى الرصيد:</span> <span className="text-red-600 font-bold">{exhaustedCount}</span></div>
                  <div><span className="font-bold">رصيد متبقي:</span> <span className="text-green-600 font-bold">{remainingCount}</span></div>
                  <div><span className="font-bold">متوسط الاستهلاك:</span> {leaveBalances.length > 0 ? Math.round(leaveBalances.reduce((acc, curr) => acc + curr.usagePercentage, 0) / leaveBalances.length) : 0}%</div>
               </div>

               <table className="w-full text-sm border-collapse border border-black text-center">
                 <thead>
                   <tr className="bg-slate-100">
                     <th className="border border-black p-2">الأولوية</th>
                     <th className="border border-black p-2">رقم الطوق</th>
                     <th className="border border-black p-2">الاسم واللقب</th>
                     <th className="border border-black p-2">الرتبة</th>
                     <th className="border border-black p-2">الرصيد</th>
                     <th className="border border-black p-2">المستهلك</th>
                     <th className="border border-black p-2">المتبقي</th>
                     <th className="border border-black p-2 w-1/3">تفاصيل العطل (التاريخ والمدة)</th>
                   </tr>
                 </thead>
                 <tbody>
                   {leaveBalances.length > 0 ? leaveBalances.map((e, index) => (
                     <tr key={e.id} className={e.remainingBalance === 0 ? 'bg-red-50' : ''}>
                       <td className="border border-black p-2 align-middle font-bold text-lg">{index + 1}</td>
                       <td className="border border-black p-2 align-middle font-mono">{e.matricule}</td>
                       <td className="border border-black p-2 align-middle font-bold">{e.name}</td>
                       <td className="border border-black p-2 align-middle">{e.rank}</td>
                       <td className="border border-black p-2 align-middle">45</td>
                       <td className="border border-black p-2 align-middle font-bold text-red-600">{e.usedBalance}</td>
                       <td className="border border-black p-2 align-middle font-bold text-green-600">{e.remainingBalance}</td>
                       <td className="border border-black p-2 align-middle text-xs text-right">
                          {e.annualLeavesDetails.length > 0 ? (
                              <ul className="list-disc list-inside space-y-1">
                                  {e.annualLeavesDetails.map((l, i) => (
                                      <li key={i}>
                                          <span className="font-bold">{l.duration} أيام</span> (من {new Date(l.startDate).toLocaleDateString('ar-TN')} إلى {new Date(l.endDate).toLocaleDateString('ar-TN')})
                                      </li>
                                  ))}
                              </ul>
                          ) : (
                              <span className="text-slate-500 text-center block">لم يتمتع بعطل في هذه الفترة</span>
                          )}
                       </td>
                     </tr>
                   )) : (
                     <tr>
                       <td colSpan={8} className="border border-black p-4 text-center font-bold text-slate-500">لا توجد نتائج مطابقة للبحث</td>
                     </tr>
                   )}
                 </tbody>
               </table>
            </div>
          );
          break;

        default: break;
    }
    
    if (!content && collectiveType !== 'general') {
         return <div className="text-center">يرجى اختيار نوع تقرير آخر</div>
    }

    return (
      <div className="print-area bg-white shadow-none mx-auto w-[21cm] min-h-[29.7cm] p-[1cm] text-black">
        <Header title={title} />
        <div className="no-print flex justify-end mb-4 px-4">
            <button onClick={handleExportExcel} className="btn btn-success flex items-center gap-2 shadow-sm">
                <Download size={18} /> تصدير إلى Excel
            </button>
        </div>
        {content}
        <Footer layout="collective" />
      </div>
    );
  };

  const hasAnyMedal = selectedEmp && (selectedEmp.medal2ndClassDate || selectedEmp.medal1stClassDate || (selectedEmp.medals && selectedEmp.medals.length > 0));

  // --- Filter Individual Data ---
  const getIndividualData = () => {
    if (!selectedEmp) return null;
    
    const leaves = selectedEmp.leaves
      .filter(l => isDateInPeriod(l.startDate))
      .sort((a, b) => new Date(b.startDate).getTime() - new Date(a.startDate).getTime());
    
    const sanctions = selectedEmp.sanctions
      .filter(s => isDateInPeriod(s.date));
    
    const trainings = selectedEmp.trainings
      .filter(t => isDateInPeriod(t.startDate));

    const medals = selectedEmp.medals
      .filter(m => isDateInPeriod(m.date));
    
    const showMedal2 = selectedEmp.medal2ndClassDate && isDateInPeriod(selectedEmp.medal2ndClassDate);
    const showMedal1 = selectedEmp.medal1stClassDate && isDateInPeriod(selectedEmp.medal1stClassDate);
    const hasMedals = showMedal2 || showMedal1 || medals.length > 0;

    const healthExemptions = (selectedEmp.healthExemptions || [])
      .filter(ex => isDateInPeriod(ex.startDate))
      .sort((a, b) => new Date(b.startDate).getTime() - new Date(a.startDate).getTime());

    // Calc Period Balance Usage
    const periodUsed = leaves
      .filter(l => l.deducted && l.decisionStatus !== 'عدم مصادقة')
      .reduce((acc, curr) => acc + curr.duration, 0);

    // Calc Total Sick Days (Period)
    const totalSickDays = leaves
      .filter(l => l.type === LeaveType.SICK)
      .reduce((acc, curr) => acc + curr.duration, 0);

    return { leaves, sanctions, trainings, medals, showMedal2, showMedal1, hasMedals, periodUsed, totalSickDays, healthExemptions };
  };

  const individualData = getIndividualData();

  return (
    <div className="space-y-6">
      {/* Controls */}
      <div className="no-print space-y-4">
        <div className="flex gap-4 border-b border-slate-200 pb-4 overflow-x-auto">
           <button 
             onClick={() => setViewMode('stats')}
             className={`btn ${viewMode === 'stats' ? 'btn-primary shadow-lg' : 'btn-ghost'} flex items-center gap-2 whitespace-nowrap`}
           >
             <BarChart3 size={20} /> إحصائيات وتحاليل
           </button>
           <button 
             onClick={() => setViewMode('collective')}
             className={`btn ${viewMode === 'collective' ? 'btn-primary shadow-lg' : 'btn-ghost'} flex items-center gap-2 whitespace-nowrap`}
           >
             <Users size={20} /> تقارير جماعية (جداول)
           </button>
           <button 
             onClick={() => setViewMode('individual')}
             className={`btn ${viewMode === 'individual' ? 'btn-primary shadow-lg' : 'btn-ghost'} flex items-center gap-2 whitespace-nowrap`}
           >
             <User size={20} /> تقارير فردية
           </button>
        </div>

        {/* Filters and Action Buttons */}
        <div className="bg-white p-6 rounded-xl shadow-sm border border-slate-100">
             <div className="flex flex-col gap-4">
               {viewMode === 'individual' && (
                <div className="flex items-center gap-4 mb-2">
                  <div className="flex-1 max-w-xl">
                    <SmartSelect
                      label="اختر الموظف لاستخراج البطاقة"
                      employees={employees}
                      selectedId={selectedEmpId}
                      onSelect={setSelectedEmpId}
                    />
                  </div>
                </div>
               )}

               {viewMode !== 'stats' && (
               <div className="bg-slate-50 p-4 rounded-lg border border-slate-200 flex flex-wrap gap-4 items-end mb-2">
                 
                 {/* Unit and Department Filter */}
                 <div className="flex flex-col gap-1 min-w-[200px]">
                    <label className="text-xs font-bold text-slate-600 flex items-center gap-1"><Building2 size={12}/> الوحدة / السرية</label>
                    <select 
                       value={selectedUnit} 
                       onChange={e => { setSelectedUnit(e.target.value); setSelectedDept(''); }} 
                       className="px-3 py-1.5 rounded-lg border text-sm font-bold bg-white"
                    >
                        <option value="">-- كل الوحدات --</option>
                        {Object.values(ORGANIZATION_STRUCTURE).map(u => <option key={u.name} value={u.name}>{u.name}</option>)}
                    </select>
                 </div>
                 
                 {selectedUnit && (
                     <div className="flex flex-col gap-1 min-w-[200px] animate-fade-in">
                        <label className="text-xs font-bold text-slate-600 flex items-center gap-1"><ChevronLeft size={12}/> القسم / المنظومة</label>
                        <select 
                           value={selectedDept} 
                           onChange={e => setSelectedDept(e.target.value)} 
                           className="px-3 py-1.5 rounded-lg border text-sm font-bold bg-white"
                        >
                            <option value="">-- كل الأقسام --</option>
                            {Object.values(ORGANIZATION_STRUCTURE).find(u => u.name === selectedUnit)?.sections.map(s => <option key={s} value={s}>{s}</option>)}
                        </select>
                     </div>
                 )}
                 
                 <div className="w-px h-10 bg-slate-300 mx-2 hidden md:block"></div>

                 <div className="flex flex-col gap-1">
                     <label className="text-xs font-bold text-slate-600 flex items-center gap-1"><Filter size={12}/> الفترة الزمنية</label>
                     <div className="flex items-center gap-2 flex-wrap">
                        <div className="flex bg-white rounded-lg border overflow-hidden h-[34px]">
                            <button onClick={() => setPeriodType('year')} className={`px-3 py-1 text-xs font-bold ${periodType === 'year' ? 'bg-slate-800 text-white' : 'text-slate-600 hover:bg-slate-50'}`}>سنوي</button>
                            <button onClick={() => setPeriodType('month')} className={`px-3 py-1 text-xs font-bold ${periodType === 'month' ? 'bg-slate-800 text-white' : 'text-slate-600 hover:bg-slate-50'}`}>شهري</button>
                            <button onClick={() => setPeriodType('range')} className={`px-3 py-1 text-xs font-bold ${periodType === 'range' ? 'bg-slate-800 text-white' : 'text-slate-600 hover:bg-slate-50'}`}>فترة</button>
                        </div>

                        {periodType === 'year' && (
                        <select value={selectedYear} onChange={e => setSelectedYear(Number(e.target.value))} className="px-3 py-1.5 rounded-lg border text-sm h-[34px]">
                            {Array.from({length: 5}, (_, i) => new Date().getFullYear() - 2 + i).map(y => <option key={y} value={y}>{y}</option>)}
                        </select>
                        )}

                        {periodType === 'month' && (
                        <div className="flex gap-2">
                            <select value={selectedMonth} onChange={e => setSelectedMonth(Number(e.target.value))} className="px-3 py-1.5 rounded-lg border text-sm h-[34px]">
                                {Array.from({length: 12}, (_, i) => i + 1).map(m => <option key={m} value={m}>{m}</option>)}
                            </select>
                            <select value={selectedYear} onChange={e => setSelectedYear(Number(e.target.value))} className="px-3 py-1.5 rounded-lg border text-sm h-[34px]">
                                {Array.from({length: 5}, (_, i) => new Date().getFullYear() - 2 + i).map(y => <option key={y} value={y}>{y}</option>)}
                            </select>
                        </div>
                        )}

                        {periodType === 'range' && (
                        <div className="flex gap-2 items-center">
                            <input type="date" value={rangeStart} onChange={e => setRangeStart(e.target.value)} className="px-2 py-1.5 rounded-lg border text-xs h-[34px]" />
                            <span className="text-slate-400">-</span>
                            <input type="date" value={rangeEnd} onChange={e => setRangeEnd(e.target.value)} className="px-2 py-1.5 rounded-lg border text-xs h-[34px]" />
                        </div>
                        )}
                     </div>
                 </div>
               </div>
               )}

               {viewMode === 'collective' && (
               <>
               <h4 className="font-bold text-slate-700 mt-2">نوع القائمة:</h4>
               <div className="flex flex-wrap gap-2">
                 <button onClick={() => setCollectiveType('general')} className={`btn btn-sm ${collectiveType === 'general' ? 'btn-primary' : 'btn-ghost border'}`}>قائمة الموظفين</button>
                 <button onClick={() => setCollectiveType('location')} className={`btn btn-sm ${collectiveType === 'location' ? 'btn-warning text-white' : 'btn-ghost border'}`}><MapPin size={16} className="inline ml-1"/> التوزيع السكني</button>
                 <button onClick={() => setCollectiveType('promotions')} className={`btn btn-sm ${collectiveType === 'promotions' ? 'bg-purple-600 text-white hover:bg-purple-700' : 'btn-ghost border'}`}><Activity size={16} className="inline ml-1"/> الترقيات</button>
                 <button onClick={() => setCollectiveType('medals')} className={`btn btn-sm ${collectiveType === 'medals' ? 'bg-yellow-600 text-white hover:bg-yellow-700' : 'btn-ghost border'}`}><Medal size={16} className="inline ml-1"/> الأوسمة</button>
                 <button onClick={() => setCollectiveType('sanctions')} className={`btn btn-sm ${collectiveType === 'sanctions' ? 'btn-danger' : 'btn-ghost border text-red-600'}`}><AlertOctagon size={14} className="inline ml-1"/> العقوبات</button>
                 <button onClick={() => setCollectiveType('council')} className={`btn btn-sm ${collectiveType === 'council' ? 'btn-primary' : 'btn-ghost border'}`}><Gavel size={14} className="inline ml-1"/> المجلس التأديبي</button>
               </div>
               
               <div className="border-t border-slate-100 pt-3">
                 <h5 className="text-xs font-bold text-slate-500 mb-2 flex items-center gap-1"><Stethoscope size={14}/> تقارير المرض:</h5>
                 <div className="flex flex-wrap gap-2">
                    <button onClick={() => setCollectiveType('sick_all')} className={`btn btn-xs ${collectiveType === 'sick_all' ? 'btn-primary' : 'btn-ghost border'}`}>الكل</button>
                    <button onClick={() => setCollectiveType('sick_normal')} className={`btn btn-xs ${collectiveType === 'sick_normal' ? 'btn-primary' : 'btn-ghost border'}`}>مرض عادي</button>
                    <button onClick={() => setCollectiveType('sick_psych')} className={`btn btn-xs ${collectiveType === 'sick_psych' ? 'btn-primary' : 'btn-ghost border'}`}>مرض نفسي</button>
                    <button onClick={() => setCollectiveType('sick_accident')} className={`btn btn-xs ${collectiveType === 'sick_accident' ? 'btn-primary' : 'btn-ghost border'}`}>حادث شغل</button>
                    <button onClick={() => setCollectiveType('health_exemptions')} className={`btn btn-xs ${collectiveType === 'health_exemptions' ? 'btn-primary' : 'btn-ghost border'}`}>إعفاءات صحية</button>
                 </div>
               </div>
               
               <div className="border-t border-slate-100 pt-3">
                 <h5 className="text-xs font-bold text-slate-500 mb-2 flex items-center gap-1"><CalendarDays size={14}/> العطل السنوية:</h5>
                 <button onClick={() => setCollectiveType('annual_leaves')} className={`btn btn-sm ${collectiveType === 'annual_leaves' ? 'btn-success' : 'btn-ghost border'}`}>كشف العطل السنوية</button>
               </div>
               </>
               )}

               <button 
                  onClick={handlePrintRequest}
                  disabled={viewMode === 'individual' && !selectedEmpId}
                  className="btn btn-primary flex items-center gap-2 whitespace-nowrap self-end mt-2 disabled:opacity-50"
                >
                  <Printer size={20} />
                  {viewMode === 'stats' ? 'معاينة وطباعة الإحصائيات' : viewMode === 'individual' ? 'معاينة وطباعة البطاقة (A4)' : 'معاينة وطباعة القائمة'}
               </button>
             </div>
        </div>
      </div>

      {/* Preview Mode Header */}
      {isPreviewMode && (
        <div className="preview-toolbar fixed top-0 left-0 right-0 bg-slate-900 text-white p-4 flex flex-wrap items-center justify-between gap-4 z-[100] shadow-xl">
          <div>
            <h2 className="text-lg font-bold flex items-center gap-2"><Printer size={20} /> معاينة قبل الطباعة</h2>
            <p className="text-xs text-slate-300 mt-1">فعّل «رسوم الخلفية» لأفضل نتيجة. ملاحظة: الظل في معاينة PDF من Chrome هو من المتصفح فقط وليس من المستند.</p>
          </div>
          <div className="flex gap-4">
            <button onClick={executePrint} className="btn btn-primary flex items-center gap-2">
              <Printer size={20} /> طباعة الآن
            </button>
            <button onClick={closePreview} className="btn btn-ghost text-white hover:bg-slate-700 flex items-center gap-2">
              <X size={20} /> إغلاق المعاينة
            </button>
          </div>
        </div>
      )}

      {/* Render View */}
      {viewMode === 'stats' && renderStats()}
      
      {viewMode === 'individual' && selectedEmp && individualData && (
        <div className="print-area bg-white shadow-none mx-auto w-[21cm] min-h-[29.7cm] p-[1cm] text-black relative border-0">
          <Header title={`بطاقة إرشادات - ${getPeriodText()}`} />

          <div className="flex gap-6 mb-6 items-start border-b-2 border-slate-800 pb-6">
            <div className="w-[4cm] h-[5cm] bg-slate-100 border-2 border-slate-400 flex items-center justify-center overflow-hidden shadow-sm">
               {selectedEmp.photoUrl ? (
                 <img src={selectedEmp.photoUrl} alt="Employee" className="w-full h-full object-cover" />
               ) : (
                 <User size={64} className="text-slate-300" />
               )}
            </div>
            
            <div className="flex-1 grid grid-cols-2 gap-y-2 gap-x-4 text-sm">
               <InfoRow label="الاسم واللقب" value={selectedEmp.name} />
               <InfoRow label="رقم الطوق" value={selectedEmp.matricule} />
               <InfoRow label="الرتبة" value={selectedEmp.rank} />
               <InfoRow label="القسم / الوحدة" value={`${selectedEmp.department} - ${selectedEmp.unitCategory}`} />
               <InfoRow label="تاريخ الإنتداب" value={selectedEmp.joinDate} />
               <InfoRow label="تاريخ آخر تدرج" value={selectedEmp.lastPromotionDate} />
               <InfoRow label="رقم ب.ت.و" value={selectedEmp.cin} />
               <InfoRow label="تاريخ الولادة" value={selectedEmp.birthDate} />
               <InfoRow label="مكان الولادة" value={selectedEmp.birthPlace} />
               <InfoRow label="الحالة العائلية" value={selectedEmp.maritalStatus} />
               <InfoRow label="العنوان الشخصي" value={selectedEmp.address} fullWidth />
               <InfoRow label="الولاية" value={selectedEmp.governorate} />
               <InfoRow label="مركز شرطة / حرس مرجع النظر" value={selectedEmp.policeStation} fullWidth />
               <InfoRow label="الهاتف" value={selectedEmp.phone1} />
               <InfoRow label="المعرف الوحيد (CNRPS)" value={selectedEmp.cnrps} />
               <InfoRow label="رقم التعاونية" value={selectedEmp.cooperativeNumber} />
               <InfoRow label="السلاح الفردي" value={`${selectedEmp.weaponType || '-'} / ${selectedEmp.weaponSerialNumber || '-'}`} fullWidth />
            </div>
          </div>
          
          {/* Leave Summary Box */}
          <div className="mb-6 border border-slate-400 p-2 text-center bg-slate-50 flex justify-around">
             <div><span className="font-bold">الرصيد السنوي (الجملي):</span> 45 يوم</div>
             <div><span className="font-bold">المتبقي (الآن):</span> {calculateLeaveBalance(selectedEmp).remaining} يوم</div>
             <div><span className="font-bold">المستهلك (خلال الفترة):</span> {individualData.periodUsed} يوم</div>
             <div><span className="font-bold">أيام المرض (خلال الفترة):</span> {individualData.totalSickDays} يوم</div>
          </div>

          <Section title={`سجل العطل والرخص (${getPeriodText()})`}>
            {individualData.leaves.length > 0 ? (
              <table className="w-full text-sm border-collapse border border-black text-center mb-4">
                <thead>
                  <tr className="bg-slate-200">
                    <th className="border border-black p-1">نوع العطلة</th>
                    <th className="border border-black p-1">تاريخ البداية</th>
                    <th className="border border-black p-1">المدة</th>
                    <th className="border border-black p-1">القرار / المرجع</th>
                  </tr>
                </thead>
                <tbody>
                  {individualData.leaves
                    .slice(0, 15) // Limit to 15 for page fit if many
                    .map(l => (
                    <tr key={l.id}>
                      <td className="border border-black p-1">
                        {l.type}
                        {l.sickType && <span className="text-xs mr-1">({l.sickType})</span>}
                      </td>
                      <td className="border border-black p-1">{l.startDate}</td>
                      <td className="border border-black p-1">{l.duration} يوم</td>
                      <td className="border border-black p-1">{l.decisionReference || l.decisionStatus}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            ) : <p className="text-sm text-slate-500 italic border border-slate-300 p-2 mb-4">لا توجد عطل مسجلة في هذه الفترة.</p>}
          </Section>

          <Section title={`سجل الإعفاءات الصحية (${getPeriodText()})`}>
            {individualData.healthExemptions && individualData.healthExemptions.length > 0 ? (
              <table className="w-full text-sm border-collapse border border-black text-center mb-4">
                <thead>
                  <tr className="bg-slate-200">
                    <th className="border border-black p-1">نوع الإعفاء</th>
                    <th className="border border-black p-1">تاريخ البداية</th>
                    <th className="border border-black p-1">المدة</th>
                    <th className="border border-black p-1">الحالة</th>
                  </tr>
                </thead>
                <tbody>
                  {individualData.healthExemptions.map(ex => (
                    <tr key={ex.id}>
                      <td className="border border-black p-1">{ex.type}</td>
                      <td className="border border-black p-1">{ex.startDate}</td>
                      <td className="border border-black p-1">{ex.duration} يوم</td>
                      <td className="border border-black p-1">{ex.status}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            ) : <p className="text-sm text-slate-500 italic border border-slate-300 p-2 mb-4">لا توجد إعفاءات صحية مسجلة في هذه الفترة.</p>}
          </Section>

          <Section title="الأوسمة والتشريفات (المسندة في الفترة)">
            {individualData.hasMedals ? (
              <table className="w-full text-sm border-collapse border border-black text-center mb-4">
                <thead><tr className="bg-slate-200"><th className="border border-black p-1">نوع الوسام</th><th className="border border-black p-1">تاريخ الإسناد</th><th className="border border-black p-1">ملاحظات</th></tr></thead>
                <tbody>
                  {individualData.showMedal2 && (
                     <tr>
                        <td className="border border-black p-1 font-bold">وسام الشرف (صنف 2)</td>
                        <td className="border border-black p-1">{selectedEmp.medal2ndClassDate}</td>
                        <td className="border border-black p-1">رسمي</td>
                     </tr>
                  )}
                  {individualData.showMedal1 && (
                     <tr>
                        <td className="border border-black p-1 font-bold">وسام الشرف (صنف 1)</td>
                        <td className="border border-black p-1">{selectedEmp.medal1stClassDate}</td>
                        <td className="border border-black p-1">رسمي</td>
                     </tr>
                  )}
                  {individualData.medals.map(m => (
                    <tr key={m.id}>
                      <td className="border border-black p-1 font-bold">{m.type}</td>
                      <td className="border border-black p-1">{m.date}</td>
                      <td className="border border-black p-1">{m.notes}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            ) : <p className="text-sm text-slate-500 italic border border-slate-300 p-2 mb-4">لا توجد أوسمة مسجلة في هذه الفترة.</p>}
          </Section>

          <Section title={`السجل التأديبي (${getPeriodText()}) - العدد: ${individualData.sanctions.length}`}>
            {individualData.sanctions.length > 0 ? (
              <table className="w-full text-sm border-collapse border border-black text-center">
                <thead><tr className="bg-slate-200"><th className="border border-black p-1">النوع</th><th className="border border-black p-1">التاريخ</th><th className="border border-black p-1">المصدر</th><th className="border border-black p-1">الموجب / السبب</th></tr></thead>
                <tbody>
                  {individualData.sanctions.map(s => (
                    <tr key={s.id}>
                      <td className="border border-black p-1 font-bold">
                        {s.type}
                        {(s.type === 'خصم من المرتب' || s.type === 'إيقاف عن العمل') && s.duration && <span className="text-[10px] block font-normal">({s.duration} أيام)</span>}
                      </td>
                      <td className="border border-black p-1">{s.date}</td>
                      <td className="border border-black p-1">{s.source}</td>
                      <td className="border border-black p-1">{s.reason}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            ) : <p className="text-sm text-slate-500 italic border border-slate-300 p-2">سجل نظيف خلال هذه الفترة.</p>}
          </Section>

          <Section title={`التكوين والرسكلة (${getPeriodText()})`}>
            {individualData.trainings.length > 0 ? (
              <table className="w-full text-sm border-collapse border border-black text-center">
                <thead><tr className="bg-slate-200"><th className="border border-black p-1">النوع</th><th className="border border-black p-1">المركز</th><th className="border border-black p-1">التاريخ</th><th className="border border-black p-1">النتيجة</th></tr></thead>
                <tbody>
                  {individualData.trainings.map(t => (
                    <tr key={t.id}>
                      <td className="border border-black p-1">{t.type}</td>
                      <td className="border border-black p-1">{t.center}</td>
                      <td className="border border-black p-1">{t.startDate}</td>
                      <td className="border border-black p-1">{t.result}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            ) : <p className="text-sm text-slate-500 italic border border-slate-300 p-2">لا يوجد سجل تكوين في هذه الفترة.</p>}
          </Section>

          <Footer />
        </div>
      )}

      {viewMode === 'collective' && renderCollectiveContent()}

      {viewMode === 'individual' && !selectedEmp && (
         <div className="no-print bg-white p-12 rounded-xl shadow-sm text-center text-slate-400">
           <FileText size={48} className="mx-auto mb-4 opacity-50" />
           <p>الرجاء اختيار موظف من القائمة أعلاه.</p>
         </div>
      )}
    </div>
  );
};

// Report Components
const Header = ({ title }: { title: string }) => (
  <div className="print-report-header flex justify-between items-start border-b-2 border-black pb-4 mb-6 text-center">
    <div className="w-1/3 text-sm font-bold text-center">
      <p>الجمهورية التونسية</p>
      <p>{DEPARTMENT_HIERARCHY.MINISTRY}</p>
      <p>{DEPARTMENT_HIERARCHY.SECRETARIAT}</p>
      <p>{DEPARTMENT_HIERARCHY.NATIONAL_SECURITY}</p>
      <p>{DEPARTMENT_HIERARCHY.GENERAL_DIR}</p>
    </div>
    <div className="w-1/3 pt-0">
      <div className="w-24 h-24 mx-auto">
        <TunisianEmblem className="w-full h-full" />
      </div>
    </div>
    <div className="w-1/3 text-sm font-bold pt-2 text-center">
      <p>{DEPARTMENT_HIERARCHY.REGIONAL_DIR}</p>
      <p className="underline mb-2">{DEPARTMENT_HIERARCHY.FIELD_UNIT}</p>
      <div className="border-t border-black mt-2 pt-1 w-full">
        <p className="print-title text-lg underline mb-2">{title}</p>
        <p className="text-xs font-normal">حرر بالمنستير في: {new Date().toLocaleDateString('ar-TN')}</p>
      </div>
    </div>
  </div>
);

const Footer = ({ layout = 'individual' }: { layout?: 'individual' | 'collective' }) => (
  <div className="mt-12 flex justify-end no-break">
    <div className="text-center min-w-[250px]">
      <p className="font-bold mb-16 text-lg">توقيع الرئيس المباشر</p>
      <div className="border-b-2 border-black w-full mb-2"></div>
      <p className="text-xs text-slate-500">(ختم وإمضاء)</p>
    </div>
  </div>
);

const InfoRow = ({ label, value, fullWidth = false }: { label: string, value: any, fullWidth?: boolean }) => (
  <div className={`border-b border-dotted border-slate-400 pb-1 flex items-baseline ${fullWidth ? 'col-span-2' : ''}`}>
    <span className="font-bold ml-2 text-slate-800 whitespace-nowrap">{label}:</span> 
    <span className="font-mono text-slate-900">{value || '-'}</span>
  </div>
);

const Section = ({ title, children }: { title: string, children?: React.ReactNode }) => (
  <div className="mb-4">
    <h3 className="bg-slate-200 text-black border border-black px-3 py-1 font-bold text-sm mb-2 rounded-none">{title}</h3>
    {children}
  </div>
);

export default Reports;