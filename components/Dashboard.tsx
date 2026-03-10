import React, { useEffect, useState, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { getEmployees, saveEmployee, calculateAge } from '../services/storageService';
import { Employee, EmployeeStatus, PromotionRules, LeaveType, ORGANIZATION_STRUCTURE } from '../types';
import { Users, UserX, Award, AlertTriangle, Activity, Bell, CalendarClock, UserMinus, CheckCircle, Stethoscope, GraduationCap, Printer, Download, Upload, Save, FileJson, PieChart as PieIcon, Briefcase, Clock, Hourglass, Building2, FileText, Medal } from 'lucide-react';
import { PieChart, Pie, Cell, Tooltip, ResponsiveContainer, BarChart, Bar, XAxis, YAxis, CartesianGrid, Legend } from 'recharts';
import { useToast } from '../contexts/ToastContext';
import ConfirmModal from './ConfirmModal';

interface SmartAlert {
  id: string;
  type: 'expiry' | 'burnout' | 'pending_sick' | 'training_end' | 'pre_retirement';
  title: string;
  message: string;
  empId: string;
  leaveId?: string;
  severity: 'low' | 'medium' | 'high';
}

interface RetirementInfo {
  id: string;
  name: string;
  matricule: string;
  photoUrl?: string;
  rank: string;
  birthDate: string;
  retirementDate: string;
  preRetirementDate: string; // 6 months before
  yearsLeft: number;
  monthsLeft: number;
  status: 'critical' | 'warning' | 'info'; // Critical < 6 months (Leave), Warning < 1 year, Info < 3 years
}

const Dashboard: React.FC = () => {
  const { toast } = useToast();
  const navigate = useNavigate();
  const [employees, setEmployees] = useState<Employee[]>([]);
  const [stats, setStats] = useState({
    total: 0,
    active: 0,
    suspended: 0,
    eligiblePromotion: 0,
    absentToday: 0,
    pendingRequests: 0,
    attendanceRate: 0
  });
  const [alerts, setAlerts] = useState<SmartAlert[]>([]);
  const [nearRetirement, setNearRetirement] = useState<RetirementInfo[]>([]);
  const [ageDistribution, setAgeDistribution] = useState<{name: string, value: number}[]>([]);
  const [unitStats, setUnitStats] = useState<{name: string, value: number}[]>([]);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Print Confirmation State
  const [showPrintConfirm, setShowPrintConfirm] = useState(false);

  // Restore Confirmation State
  const [restoreData, setRestoreData] = useState<any>(null);
  const [showRestoreConfirm, setShowRestoreConfirm] = useState(false);

  useEffect(() => {
    refreshDashboard();
  }, []);

  const refreshDashboard = () => {
    const data = getEmployees();
    setEmployees(data);
    
    const todayStr = new Date().toISOString().split('T')[0];
    const today = new Date();

    // Calculate Eligible Promotions
    const eligibleCount = data.filter(emp => {
      if (emp.status !== EmployeeStatus.ACTIVE) return false;
      const yearsRequired = PromotionRules[emp.rank];
      if (!yearsRequired) return false;
      
      const lastProm = new Date(emp.lastPromotionDate);
      const diffTime = Math.abs(today.getTime() - lastProm.getTime());
      const diffYears = diffTime / (1000 * 60 * 60 * 24 * 365.25);
      
      return diffYears >= yearsRequired;
    }).length;

    // Calculate Absent Today & Pending Requests
    let absentCount = 0;
    let pendingCount = 0;

    // --- Stats Vars ---
    const ageGroups = { '20-30': 0, '30-40': 0, '40-50': 0, '50+': 0 };
    const unitCounts: Record<string, number> = {};
    const retirementList: RetirementInfo[] = [];

    data.forEach(emp => {
      // 1. Calc Age Group
      if (emp.birthDate && emp.status === EmployeeStatus.ACTIVE) {
          const age = calculateAge(emp.birthDate);
          if (age >= 20 && age < 30) ageGroups['20-30']++;
          else if (age >= 30 && age < 40) ageGroups['30-40']++;
          else if (age >= 40 && age < 50) ageGroups['40-50']++;
          else if (age >= 50) ageGroups['50+']++;

          // 2. Calc Retirement (57 Years)
          const birth = new Date(emp.birthDate);
          const retirementDate = new Date(birth);
          retirementDate.setFullYear(birth.getFullYear() + 57);
          
          const preRetirementDate = new Date(retirementDate);
          preRetirementDate.setMonth(retirementDate.getMonth() - 6); // 6 months before retirement

          const diffTime = retirementDate.getTime() - today.getTime();
          const diffYears = diffTime / (1000 * 60 * 60 * 24 * 365.25);
          const diffMonths = diffTime / (1000 * 60 * 60 * 24 * 30.44);

          // Only show if <= 3 years left
          if (diffYears <= 3 && diffYears > -0.5) { // Show until 6 months past retirement just in case
             let status: 'critical' | 'warning' | 'info' = 'info';
             
             if (today >= preRetirementDate) {
                 status = 'critical'; // Should be on leave
             } else if (diffYears <= 1) {
                 status = 'warning';
             }

             retirementList.push({
                 id: emp.id,
                 name: emp.name,
                 matricule: emp.matricule,
                 photoUrl: emp.photoUrl,
                 rank: emp.rank,
                 birthDate: emp.birthDate,
                 retirementDate: retirementDate.toISOString().split('T')[0],
                 preRetirementDate: preRetirementDate.toISOString().split('T')[0],
                 yearsLeft: Math.floor(diffYears),
                 monthsLeft: Math.floor(diffMonths),
                 status
             });
          }

          // 3. Unit Stats
          if (emp.unitCategory) {
            unitCounts[emp.unitCategory] = (unitCounts[emp.unitCategory] || 0) + 1;
          }
      }

      // Check Pending Leaves
      if (emp.leaves.some(l => l.decisionStatus === 'في الانتظار')) {
        pendingCount++;
      }

      // Check Absence Today
      const isAbsent = emp.leaves.some(l => 
        l.decisionStatus === 'مصادقة' && 
        todayStr >= l.startDate && 
        todayStr <= l.endDate
      );
      if (isAbsent || emp.status === EmployeeStatus.SUSPENDED) {
        absentCount++;
      }
    });

    const activeCount = data.filter(e => e.status === EmployeeStatus.ACTIVE).length;
    const totalCount = data.length;
    // Real attendance = Active - Absent Today
    const presentCount = Math.max(0, activeCount - absentCount); 
    const attendanceRate = totalCount > 0 ? Math.round((presentCount / activeCount) * 100) : 0;

    setStats({
      total: totalCount,
      active: activeCount,
      suspended: data.filter(e => e.status === EmployeeStatus.SUSPENDED).length,
      eligiblePromotion: eligibleCount,
      absentToday: absentCount,
      pendingRequests: pendingCount,
      attendanceRate: isNaN(attendanceRate) ? 0 : attendanceRate
    });

    setNearRetirement(retirementList.sort((a, b) => new Date(a.retirementDate).getTime() - new Date(b.retirementDate).getTime()));
    setAgeDistribution([
        { name: '20-30 سنة', value: ageGroups['20-30'] },
        { name: '30-40 سنة', value: ageGroups['30-40'] },
        { name: '40-50 سنة', value: ageGroups['40-50'] },
        { name: '+50 سنة', value: ageGroups['50+'] },
    ]);
    
    setUnitStats(Object.entries(unitCounts).map(([name, value]) => ({ name, value })));

    // Generate Smart Alerts
    const generatedAlerts: SmartAlert[] = [];

    data.forEach(emp => {
      // 1. Leave Expiry Check (within 3 days)
      emp.leaves.forEach(leave => {
        const endDate = new Date(leave.endDate);
        const diffTime = endDate.getTime() - today.getTime();
        const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
        
        if (leave.decisionStatus === 'مصادقة' && diffDays >= 0 && diffDays <= 3) {
          generatedAlerts.push({
            id: `expiry-${leave.id}`,
            type: 'expiry',
            title: 'قرب انتهاء عطلة',
            message: `عطلة الموظف ${emp.name} (${leave.type}) تنتهي خلال ${diffDays === 0 ? 'اليوم' : diffDays + ' أيام'}.`,
            empId: emp.id,
            leaveId: leave.id,
            severity: 'medium'
          });
        }

        if (leave.type === LeaveType.SICK && leave.decisionStatus === 'في الانتظار') {
             const startDate = new Date(leave.startDate);
             const daysPending = Math.floor((today.getTime() - startDate.getTime()) / (1000 * 60 * 60 * 24));
             
             if (daysPending > 2) {
                generatedAlerts.push({
                    id: `pending-${leave.id}`,
                    type: 'pending_sick',
                    title: 'عطلة مرض عالقة',
                    message: `الموظف ${emp.name} لديه عطلة مرض في الانتظار منذ ${daysPending} أيام.`,
                    empId: emp.id,
                    leaveId: leave.id,
                    severity: 'high'
                });
             }
        }
      });

      // 4. Burnout Check (No leave in 365 days)
      if (emp.status === EmployeeStatus.ACTIVE) {
         const lastLeave = [...emp.leaves]
           .sort((a, b) => new Date(b.endDate).getTime() - new Date(a.endDate).getTime())[0];
         
         let daysSinceLastLeave = 999;
         if (lastLeave) {
            const end = new Date(lastLeave.endDate);
            daysSinceLastLeave = Math.floor((today.getTime() - end.getTime()) / (1000 * 60 * 60 * 24));
         } else {
             const join = new Date(emp.joinDate);
             daysSinceLastLeave = Math.floor((today.getTime() - join.getTime()) / (1000 * 60 * 60 * 24));
         }

         if (daysSinceLastLeave > 365) {
            generatedAlerts.push({
              id: `burnout-${emp.id}`,
              type: 'burnout',
              title: 'تنبيه إرهاق مهني',
              message: `الموظف ${emp.name} لم يتمتع بأي عطلة منذ أكثر من سنة (${daysSinceLastLeave} يوم).`,
              empId: emp.id,
              severity: 'low'
            });
         }
      }
    });
    
    // Add Alert for Pre-Retirement Leave
    retirementList.forEach(r => {
        if (r.status === 'critical') {
            generatedAlerts.push({
                id: `preret-${r.id}`,
                type: 'pre_retirement',
                title: 'إجازة ما قبل التقاعد',
                message: `الموظف ${r.name} بلغ فترة إجازة ما قبل التقاعد (6 أشهر). تاريخ التقاعد: ${r.retirementDate}`,
                empId: r.id,
                severity: 'high'
            });
        }
    });

    generatedAlerts.sort((a, b) => {
        const severityMap = { high: 3, medium: 2, low: 1 };
        return severityMap[b.severity] - severityMap[a.severity];
    });

    setAlerts(generatedAlerts);
  };

  // --- Backup & Restore ---
  const handleBackup = () => {
    const dataStr = "data:text/json;charset=utf-8," + encodeURIComponent(JSON.stringify(employees));
    const downloadAnchorNode = document.createElement('a');
    downloadAnchorNode.setAttribute("href", dataStr);
    downloadAnchorNode.setAttribute("download", `hr_backup_${new Date().toISOString().split('T')[0]}.json`);
    document.body.appendChild(downloadAnchorNode);
    downloadAnchorNode.click();
    downloadAnchorNode.remove();
    toast.success("تم تحميل النسخة الاحتياطية بنجاح");
  };

  const handleRestore = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (event) => {
      try {
        const json = JSON.parse(event.target?.result as string);
        if (Array.isArray(json)) {
            setRestoreData(json);
            setShowRestoreConfirm(true);
        } else {
          toast.error("ملف غير صالح. يجب أن يكون ملف JSON يحتوي على قائمة الموظفين.");
        }
      } catch (err) {
        toast.error("خطأ في قراءة الملف.");
      }
    };
    reader.readAsText(file);
    // Reset input
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const executeRestore = () => {
      if (restoreData) {
          localStorage.setItem('hr_sys_employees', JSON.stringify(restoreData));
          refreshDashboard();
          toast.success("تمت استعادة البيانات بنجاح.");
          setShowRestoreConfirm(false);
          setRestoreData(null);
      }
  };

  const statusData = [
    { name: 'حضور فعلي', value: stats.active - stats.absentToday, color: '#10b981' }, // Emerald 500
    { name: 'غياب / عطلة', value: stats.absentToday, color: '#f59e0b' }, // Amber 500
    { name: 'إيقاف عن العمل', value: stats.suspended, color: '#ef4444' }, // Red 500
  ];

  const handlePrintRequest = () => {
    setShowPrintConfirm(true);
  };

  const executePrint = () => {
    window.print();
    setShowPrintConfirm(false);
  };

  const getFirstPendingEmployeeId = () => {
    return employees.find(e => e.leaves.some(l => l.decisionStatus === 'في الانتظار'))?.id;
  };

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Header & Actions */}
      <div className="flex flex-col md:flex-row justify-between items-center gap-4 bg-white p-4 rounded-xl shadow-sm border border-slate-100">
         <div>
            <h2 className="text-xl font-bold text-slate-800">لوحة القيادة التحليلية</h2>
            <p className="text-sm text-slate-500">نظرة عامة على وضعية الوحدة بتاريخ اليوم.</p>
         </div>
         <div className="flex flex-wrap gap-2 no-print">
            <button onClick={handlePrintRequest} className="btn btn-primary">
               <Printer size={18} /> طباعة التقرير
            </button>
            <div className="h-8 w-px bg-slate-200 mx-2"></div>
            <button onClick={handleBackup} className="btn btn-secondary text-blue-700 hover:text-blue-800 border-blue-200 hover:border-blue-300 bg-blue-50 hover:bg-blue-100">
               <Download size={18} /> نسخ احتياطي
            </button>
            <button onClick={() => fileInputRef.current?.click()} className="btn btn-secondary text-green-700 hover:text-green-800 border-green-200 hover:border-green-300 bg-green-50 hover:bg-green-100">
               <Upload size={18} /> استعادة بيانات
            </button>
            <input type="file" ref={fileInputRef} onChange={handleRestore} accept=".json" className="hidden" />
         </div>
      </div>

      {/* Quick Access Grid */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6 no-print">
        <QuickAccessCard 
          title="الموظفين" 
          icon={<Users size={24} />} 
          color="bg-blue-600" 
          onClick={() => navigate('/employees')} 
          desc="إدارة ملفات الأعوان"
        />
        <QuickAccessCard 
          title="العطل" 
          icon={<CalendarClock size={24} />} 
          color="bg-emerald-600" 
          onClick={() => navigate('/leaves')} 
          desc="متابعة الرخص والغيابات"
        />
        <QuickAccessCard 
          title="الإعفاءات" 
          icon={<Stethoscope size={24} />} 
          color="bg-teal-600" 
          onClick={() => navigate('/health-exemptions')} 
          desc="سجل الإعفاءات الصحية"
        />
        <QuickAccessCard 
          title="العقوبات" 
          icon={<AlertTriangle size={24} />} 
          color="bg-red-600" 
          onClick={() => navigate('/sanctions')} 
          desc="تأديب ومجالس الشرف"
        />
        <QuickAccessCard 
          title="التكوين" 
          icon={<GraduationCap size={24} />} 
          color="bg-indigo-600" 
          onClick={() => navigate('/training')} 
          desc="التربصات والرسكلة"
        />
        <QuickAccessCard 
          title="الترقيات" 
          icon={<Award size={24} />} 
          color="bg-purple-600" 
          onClick={() => navigate('/promotions')} 
          desc="جداول الترقية"
        />
        <QuickAccessCard 
          title="الأوسمة" 
          icon={<Medal size={24} />} 
          color="bg-amber-600" 
          onClick={() => navigate('/medals')} 
          desc="إسناد الأوسمة"
        />
        <QuickAccessCard 
          title="التقارير" 
          icon={<FileText size={24} />} 
          color="bg-slate-700" 
          onClick={() => navigate('/reports')} 
          desc="الإحصائيات والطباعة"
        />
      </div>

      <div className="print-area">
        {/* Printable Header */}
        <div className="hidden print-only text-center mb-8 border-b-2 border-black pb-4">
           <h1 className="text-3xl font-bold">تقرير الوضع العام للوحدة</h1>
           <p className="text-lg mt-2">بتاريخ: {new Date().toLocaleDateString('ar-TN', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}</p>
        </div>

        {/* Stats Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
          <StatCard 
            title="مجموع الموظفين" 
            value={stats.total} 
            icon={<Users className="text-blue-600" />} 
            bg="bg-blue-50"
            subText={`${stats.active} مباشر`}
          />
          <StatCard 
            title="نسبة الحضور اليوم" 
            value={stats.attendanceRate + '%'} 
            icon={<Briefcase className="text-emerald-600" />} 
            bg="bg-emerald-50"
            subText={`${stats.absentToday} غياب مسجل`}
          />
          <StatCard 
            title="ملفات تتطلب مصادقة" 
            value={stats.pendingRequests} 
            icon={<CalendarClock className="text-orange-600" />} 
            bg="bg-orange-50"
            alert={stats.pendingRequests > 0}
            subText="عطل في الانتظار"
            onClick={() => navigate('/leaves', { state: { employeeId: getFirstPendingEmployeeId() } })}
          />
          <StatCard 
            title="استحقاق ترقية" 
            value={stats.eligiblePromotion} 
            icon={<Award className="text-purple-600" />} 
            bg="bg-purple-50"
            subText="حسب الأقدمية"
            onClick={() => navigate('/promotions')}
          />
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          
          {/* Alerts Panel */}
          <div className="lg:col-span-1 bg-white p-6 rounded-xl shadow-sm border border-slate-100 flex flex-col min-h-[400px]">
             <h3 className="text-lg font-bold text-slate-800 mb-4 border-b pb-2 flex items-center gap-2">
               <Bell className="text-accent" size={20} />
               تنبيهات النظام الذكية
               {alerts.length > 0 && <span className="text-xs bg-red-500 text-white px-2 py-0.5 rounded-full no-print">{alerts.length}</span>}
             </h3>
             <div className="overflow-y-auto flex-1 space-y-3 pr-1">
               {alerts.length === 0 && stats.pendingRequests === 0 && stats.suspended === 0 && (
                 <div className="text-center text-slate-400 py-10">
                   <CheckCircle className="mx-auto mb-2 opacity-50" size={32} />
                   النظام سليم. لا توجد تنبيهات عاجلة.
                 </div>
               )}

               {/* Pending Requests Alert */}
               {stats.pendingRequests > 0 && (
                 <div 
                   onClick={() => navigate('/leaves', { state: { employeeId: getFirstPendingEmployeeId() } })}
                   className="flex items-start gap-3 p-3 bg-orange-50 text-orange-800 rounded-lg border-r-4 border-orange-500 cursor-pointer hover:bg-orange-100 transition-colors"
                 >
                   <CalendarClock size={18} className="mt-1 flex-shrink-0" />
                   <div>
                     <p className="font-bold text-sm">عطل في انتظار المصادقة</p>
                     <p className="text-xs opacity-90">يوجد {stats.pendingRequests} مطالب عطل تتطلب مراجعة ومصادقة فورية.</p>
                   </div>
                 </div>
               )}

               {/* Smart Alerts */}
               {alerts.map(alert => {
                  let colorClass = 'bg-slate-50 border-slate-400 text-slate-800';
                  let Icon = CalendarClock;
                  let targetPath = '/leaves';
                  
                  if (alert.type === 'expiry') {
                      colorClass = 'bg-blue-50 border-blue-400 text-blue-800';
                      Icon = CalendarClock;
                      targetPath = '/leaves';
                  } else if (alert.type === 'burnout') {
                      colorClass = 'bg-pink-50 border-pink-400 text-pink-800';
                      Icon = UserMinus;
                      targetPath = '/leaves';
                  } else if (alert.type === 'pending_sick') {
                      colorClass = 'bg-red-50 border-red-500 text-red-800';
                      Icon = Stethoscope;
                      targetPath = '/leaves';
                  } else if (alert.type === 'training_end') {
                      colorClass = 'bg-purple-50 border-purple-400 text-purple-800';
                      Icon = GraduationCap;
                      targetPath = '/training';
                  } else if (alert.type === 'pre_retirement') {
                      colorClass = 'bg-red-50 border-red-500 text-red-800';
                      Icon = Hourglass;
                      targetPath = '/employees';
                  }

                  return (
                     <div 
                       key={alert.id} 
                       onClick={() => navigate(targetPath, { state: { employeeId: alert.empId, leaveId: alert.leaveId } })}
                       className={`flex items-start gap-3 p-3 rounded-lg border-r-4 ${colorClass} cursor-pointer hover:opacity-80 transition-opacity`}
                     >
                       <Icon size={18} className="mt-1 flex-shrink-0" />
                       <div>
                         <p className="font-bold text-sm">{alert.title}</p>
                         <p className="text-xs opacity-90 mt-0.5">{alert.message}</p>
                       </div>
                     </div>
                  );
               })}
             </div>
          </div>

          {/* Charts Column */}
          <div className="lg:col-span-2 grid grid-cols-1 md:grid-cols-2 gap-6">
             {/* Attendance Chart */}
             <div className="bg-white p-6 rounded-xl shadow-sm border border-slate-100 min-h-[300px]">
                <h3 className="text-lg font-bold text-slate-800 mb-4 border-b pb-2">تحليل الوضعية اليومية</h3>
                <div className="h-56">
                <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                    <Pie
                        data={statusData}
                        cx="50%"
                        cy="50%"
                        innerRadius={60}
                        outerRadius={80}
                        paddingAngle={2}
                        dataKey="value"
                    >
                        {statusData.map((entry, index) => (
                        <Cell key={`cell-${index}`} fill={entry.color} />
                        ))}
                    </Pie>
                    <Tooltip />
                    <Legend verticalAlign="bottom" height={36}/>
                    </PieChart>
                </ResponsiveContainer>
                </div>
             </div>

             {/* Age Distribution Chart */}
             <div className="bg-white p-6 rounded-xl shadow-sm border border-slate-100 min-h-[300px]">
                <h3 className="text-lg font-bold text-slate-800 mb-4 border-b pb-2">الهرم العمري للموظفين</h3>
                <ResponsiveContainer width="100%" height={240}>
                    <BarChart data={ageDistribution} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                        <CartesianGrid strokeDasharray="3 3" vertical={false} />
                        <XAxis dataKey="name" tick={{fontSize: 10}} />
                        <YAxis tick={{fontSize: 10}} />
                        <Tooltip />
                        <Bar dataKey="value" fill="#3b82f6" radius={[4, 4, 0, 0]} name="العدد" barSize={30} />
                    </BarChart>
                </ResponsiveContainer>
             </div>

             {/* Unit Distribution Chart */}
             <div className="bg-white p-6 rounded-xl shadow-sm border border-slate-100 min-h-[300px] md:col-span-2">
                <h3 className="text-lg font-bold text-slate-800 mb-4 border-b pb-2 flex items-center gap-2"><Building2 size={18}/> توزيع الموظفين حسب الوحدات</h3>
                <ResponsiveContainer width="100%" height={240}>
                    <BarChart data={unitStats} margin={{ top: 10, right: 10, left: 10, bottom: 0 }}>
                        <CartesianGrid strokeDasharray="3 3" vertical={false} />
                        <XAxis dataKey="name" tick={{fontSize: 10}} />
                        <YAxis tick={{fontSize: 10}} />
                        <Tooltip />
                        <Bar dataKey="value" fill="#6366f1" radius={[4, 4, 0, 0]} name="العدد" barSize={40} />
                    </BarChart>
                </ResponsiveContainer>
             </div>
          </div>
          
        </div>
        
        {/* Retirement Monitoring Section (New) */}
        <div className="mt-6 bg-white p-6 rounded-xl shadow-sm border border-slate-100">
             <div className="flex items-center gap-2 mb-4 border-b pb-2">
                 <Hourglass className="text-slate-700" size={24} />
                 <div>
                    <h3 className="text-lg font-bold text-slate-800">متابعة التقاعد</h3>
                    <p className="text-xs text-slate-500">قائمة الموظفين المعنيين بالتقاعد خلال 3 سنوات القادمة (سن 57 سنة عمل فعلي).</p>
                 </div>
             </div>
             
             {nearRetirement.length > 0 ? (
                 <div className="overflow-x-auto">
                     <table className="w-full text-right text-sm">
                         <thead className="bg-slate-50 text-slate-600 font-bold border-b">
                             <tr>
                                 <th className="p-3">الموظف</th>
                                 <th className="p-3">تاريخ الولادة</th>
                                 <th className="p-3">تاريخ التقاعد (57 سنة)</th>
                                 <th className="p-3">إجازة ما قبل التقاعد (6 أشهر)</th>
                                 <th className="p-3">المدة المتبقية</th>
                                 <th className="p-3">الحالة</th>
                             </tr>
                         </thead>
                         <tbody className="divide-y">
                             {nearRetirement.map(emp => (
                                 <tr key={emp.id} className="hover:bg-slate-50 transition-colors">
                                     <td className="p-3 flex items-center gap-2">
                                         {emp.photoUrl ? <img src={emp.photoUrl} className="w-8 h-8 rounded-full object-cover" /> : <div className="w-8 h-8 rounded-full bg-slate-200 flex items-center justify-center font-bold text-slate-600 text-xs">{emp.name.charAt(0)}</div>}
                                         <div>
                                             <div className="font-bold">{emp.name}</div>
                                             <div className="text-xs text-slate-500">{emp.rank} | {emp.matricule}</div>
                                         </div>
                                     </td>
                                     <td className="p-3 font-mono">{emp.birthDate}</td>
                                     <td className="p-3 font-mono font-bold">{emp.retirementDate}</td>
                                     <td className="p-3 font-mono text-slate-600">{emp.preRetirementDate}</td>
                                     <td className="p-3">
                                         <span className="font-bold">{emp.yearsLeft}</span> سنة و <span className="font-bold">{Math.max(0, emp.monthsLeft % 12)}</span> شهر
                                     </td>
                                     <td className="p-3">
                                         {emp.status === 'critical' ? (
                                             <span className="bg-red-100 text-red-700 px-2 py-1 rounded text-xs font-bold animate-pulse">وجوب إجازة ما قبل التقاعد</span>
                                         ) : emp.status === 'warning' ? (
                                             <span className="bg-orange-100 text-orange-700 px-2 py-1 rounded text-xs font-bold">أقل من سنة</span>
                                         ) : (
                                             <span className="bg-blue-100 text-blue-700 px-2 py-1 rounded text-xs font-bold">متبقي {emp.yearsLeft} سنوات</span>
                                         )}
                                     </td>
                                 </tr>
                             ))}
                         </tbody>
                     </table>
                 </div>
             ) : (
                 <div className="text-center py-8 text-slate-400 border border-dashed rounded-lg">
                     لا يوجد موظفين معنيين بالتقاعد في المدى القريب (أقل من 3 سنوات).
                 </div>
             )}
        </div>

        <div className="mt-12 flex justify-end no-break hidden print-only">
          <div className="text-center min-w-[250px]">
            <p className="font-bold mb-16 text-lg">توقيع الرئيس المباشر</p>
            <div className="border-b-2 border-black w-full mb-2"></div>
            <p className="text-xs text-slate-500">(ختم وإمضاء)</p>
          </div>
        </div>

      </div>

      {/* Print Confirmation Modal */}
      <ConfirmModal 
        isOpen={showPrintConfirm}
        onClose={() => setShowPrintConfirm(false)}
        onConfirm={executePrint}
        title="تأكيد الطباعة"
        message="هل أنت متأكد من طباعة هذا التقرير؟ يرجى التأكد من إعدادات الطابعة."
        confirmText="طباعة"
        cancelText="إلغاء"
        icon={<Printer size={24} />}
        type="info"
      />

      {/* Restore Confirmation Modal */}
      <ConfirmModal 
        isOpen={showRestoreConfirm}
        onClose={() => { setShowRestoreConfirm(false); setRestoreData(null); }}
        onConfirm={executeRestore}
        title="تأكيد استعادة البيانات"
        message="تحذير: هذه العملية ستحل محل البيانات الحالية ببيانات النسخة الاحتياطية. هل أنت متأكد من المتابعة؟"
        confirmText="استعادة"
        cancelText="إلغاء"
        type="danger"
      />

    </div>
  );
};

const StatCard = ({ title, value, icon, bg, subText, alert, onClick }: { title: string; value: string | number; icon: React.ReactNode; bg: string, subText?: string, alert?: boolean, onClick?: () => void }) => (
  <div 
    onClick={onClick}
    className={`bg-white p-6 rounded-xl shadow-sm border transition-all ${alert ? 'border-red-400 ring-2 ring-red-100' : 'border-slate-100'} ${onClick ? 'cursor-pointer hover:shadow-md hover:scale-[1.02]' : ''}`}
  >
    <div className="flex justify-between items-start">
      <div>
        <p className="text-slate-500 text-sm font-bold mb-1">{title}</p>
        <h4 className={`text-3xl font-extrabold ${alert ? 'text-red-600' : 'text-slate-800'}`}>{value}</h4>
        {subText && <p className="text-xs text-slate-400 mt-1 font-medium">{subText}</p>}
      </div>
      <div className={`p-3 rounded-lg ${bg}`}>
        {icon}
      </div>
    </div>
  </div>
);

const QuickAccessCard = ({ title, icon, color, onClick, desc }: { title: string; icon: React.ReactNode; color: string; onClick: () => void; desc: string }) => (
  <div 
    onClick={onClick}
    className="bg-white p-4 rounded-xl shadow-sm border border-slate-100 cursor-pointer hover:shadow-md hover:scale-[1.02] transition-all group"
  >
    <div className="flex items-center gap-4">
      <div className={`p-3 rounded-lg ${color} text-white shadow-md group-hover:shadow-lg transition-shadow`}>
        {icon}
      </div>
      <div>
        <h3 className="font-bold text-slate-800 text-lg">{title}</h3>
        <p className="text-xs text-slate-500">{desc}</p>
      </div>
    </div>
  </div>
);

export default Dashboard;
