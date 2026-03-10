import React, { useState, useEffect } from 'react';
import { useLocation } from 'react-router-dom';
import { Employee, Leave, LeaveType, EmployeeStatus } from '../types';
import { getEmployees, saveEmployee, calculateEndDate, checkLeaveOverlap, calculateLeaveBalance, calculateHealthLeaveStats } from '../services/storageService';
import { Plus, AlertOctagon, CheckCircle, Info, Stethoscope, FileSignature, X, Save, PieChart, Trash2, Activity, BedDouble, Edit, AlertTriangle, RefreshCw } from 'lucide-react';
import SmartSelect from './SmartSelect';
import { useToast } from '../contexts/ToastContext';
import ConfirmModal from './ConfirmModal';

const LeaveManager: React.FC = () => {
  const { toast } = useToast();
  const location = useLocation();
  const [employees, setEmployees] = useState<Employee[]>([]);
  const [selectedEmpId, setSelectedEmpId] = useState<string>('');
  
  // Form State
  const [editingLeaveId, setEditingLeaveId] = useState<string | null>(null);
  const [newLeave, setNewLeave] = useState<Partial<Leave>>({ 
    type: LeaveType.ANNUAL, 
    duration: 5,
    startDate: new Date().toISOString().split('T')[0],
    decisionStatus: 'مصادقة',
    hospitalizationStartDate: '',
    hospitalizationEndDate: '',
    decisionReference: '',
    notes: ''
  });

  // Decision Modal State
  const [resolvingLeave, setResolvingLeave] = useState<Leave | null>(null);
  const [decisionData, setDecisionData] = useState<{
    status: 'مصادقة' | 'عدم مصادقة', 
    note: string, 
    rejectionReference: string, 
    administrativeAction: string
  }>({
    status: 'مصادقة',
    note: '',
    rejectionReference: '',
    administrativeAction: ''
  });

  // Custom Delete Modal State
  const [deleteId, setDeleteId] = useState<string | null>(null);
  
  useEffect(() => {
    const loadedEmployees = getEmployees();
    setEmployees(loadedEmployees);

    // Handle Navigation State
    if (location.state && location.state.employeeId) {
        setSelectedEmpId(location.state.employeeId);
        
        // If a specific leave ID is passed (e.g., from pending alert), try to open decision modal or highlight
        if (location.state.leaveId) {
            const emp = loadedEmployees.find(e => e.id === location.state.employeeId);
            const leave = emp?.leaves.find(l => l.id === location.state.leaveId);
            if (leave && leave.decisionStatus === 'في الانتظار') {
                setResolvingLeave(leave);
                setDecisionData({ status: 'مصادقة', note: '', rejectionReference: '', administrativeAction: '' });
            }
        }
    }
  }, [location.state]);

  const selectedEmployee = employees.find(e => e.id === selectedEmpId);

  // --- Balance Calculation Logic ---
  const { total: totalAnnualBalance, used: usedBalance, remaining: remainingBalance } = selectedEmployee 
    ? calculateLeaveBalance(selectedEmployee) 
    : { total: 45, used: 0, remaining: 45 };
  
  // Calculate Total Sick & Maternity Days (Approved + Pending)
  const { totalDays: totalHealthDays, count: totalHealthCount } = selectedEmployee 
    ? calculateHealthLeaveStats(selectedEmployee)
    : { totalDays: 0, count: 0 };
  
  const pendingHealthDays = selectedEmployee?.leaves
    .filter(l => (l.type === LeaveType.SICK || l.type === LeaveType.MATERNITY) && l.decisionStatus === 'في الانتظار')
    .reduce((acc, curr) => acc + curr.duration, 0) || 0;

  let balanceColor = 'text-blue-600';
  if (remainingBalance < 10) {
    balanceColor = 'text-red-600';
  } else if (remainingBalance < 20) {
    balanceColor = 'text-orange-500';
  }

  const handleTypeChange = (type: LeaveType) => {
    let defaultDuration = 1;
    let sickType: any = undefined;

    switch (type) {
      case LeaveType.ANNUAL: defaultDuration = 5; break; // Minimum 5
      case LeaveType.MARRIAGE: defaultDuration = 21; break; // Fixed 21
      case LeaveType.PATERNITY: defaultDuration = 7; break; // Fixed 7
      case LeaveType.HAJJ: defaultDuration = 30; break; // Fixed 30
      case LeaveType.SICK: sickType = 'عادي'; defaultDuration = 1; break;
      case LeaveType.MATERNITY: defaultDuration = 60; break; 
      case LeaveType.OMRA: defaultDuration = 15; break;
      default: defaultDuration = 1; break;
    }
    
    setNewLeave(prev => ({ 
      ...prev, 
      type, 
      duration: defaultDuration, 
      sickType,
      needsMedicalCheck: false,
      isHospitalized: false,
      hospitalizationStartDate: '',
      hospitalizationEndDate: ''
    }));
  };

  const handleSaveLeave = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedEmployee) return;

    if (selectedEmployee.status !== EmployeeStatus.ACTIVE && !editingLeaveId) {
       // Optional: Add check for active status
    }

    const startDate = newLeave.startDate!;
    const duration = Number(newLeave.duration);
    const type = newLeave.type as LeaveType;
    const endDate = calculateEndDate(startDate, duration);

    // Overlap Check (Exclude current leave if editing)
    const otherLeaves = editingLeaveId 
        ? selectedEmployee.leaves.filter(l => l.id !== editingLeaveId) 
        : selectedEmployee.leaves;

    if (checkLeaveOverlap(otherLeaves, startDate, endDate)) {
      toast.error("خطأ: يوجد تداخل مع عطلة أخرى مسجلة.");
      return;
    }

    // --- Validation Rules ---

    // Rule 1: Annual Leave Specific Constraints
    if (type === LeaveType.ANNUAL) {
      if (duration < 5) {
        toast.error("تنبيه: العطلة السنوية لا يجب أن تقل عن 5 أيام.");
        return;
      }
      if (duration > 15) {
        toast.error("تنبيه: العطلة السنوية لا يجب أن تتجاوز 15 يوماً في الدفعة الواحدة.");
        return;
      }
    }

    // Rule 2: Deduction Logic
    // Deducted: Annual, Marriage (21), Omra
    // Not Deducted: Paternity, Maternity, Hajj, Sick
    const isDeducted = [LeaveType.ANNUAL, LeaveType.MARRIAGE, LeaveType.OMRA].includes(type);

    if (isDeducted) {
       // Calculate balance EXCLUDING the current leave being edited (to allow resizing)
       const currentlyUsed = otherLeaves
         .filter(l => l.deducted && l.decisionStatus !== 'عدم مصادقة')
         .reduce((acc, curr) => acc + curr.duration, 0);
       
       const projectedUsage = currentlyUsed + duration;

       if (projectedUsage > 45) {
          toast.error(`خطأ: تجاوز الرصيد السنوي المسموح به (45 يوم). الرصيد المتاح: ${45 - currentlyUsed} يوم.`);
          return;
       }
    }

    if (newLeave.isHospitalized) {
      if (!newLeave.hospitalizationStartDate || !newLeave.hospitalizationEndDate) {
        toast.error("الرجاء تحديد تاريخ بداية ونهاية الإيواء.");
        return;
      }
    }

    // Status Rule: Marriage, Paternity, Maternity do not need approval (Auto-approved)
    // Sick leave needs medical check logic
    let finalStatus: 'مصادقة' | 'في الانتظار' = 'مصادقة';
    
    if (type === LeaveType.SICK && newLeave.needsMedicalCheck) {
      finalStatus = 'في الانتظار';
    }
    // Note: Other types default to 'مصادقة' as requested "لا تتطلب مصادقة" effectively means instant approval in the system context
    
    let updatedLeaves = [...selectedEmployee.leaves];

    if (editingLeaveId) {
        // Update Existing
        updatedLeaves = updatedLeaves.map(l => l.id === editingLeaveId ? {
            ...l,
            type,
            startDate,
            duration,
            endDate,
            deducted: isDeducted,
            notes: newLeave.notes,
            decisionReference: newLeave.decisionReference,
            sickType: type === LeaveType.SICK ? newLeave.sickType : undefined,
            isHospitalized: type === LeaveType.SICK ? newLeave.isHospitalized : undefined,
            hospitalizationStartDate: newLeave.hospitalizationStartDate,
            hospitalizationEndDate: newLeave.hospitalizationEndDate,
            needsMedicalCheck: type === LeaveType.SICK ? newLeave.needsMedicalCheck : undefined,
        } : l);
        toast.success("تم تحيين العطلة (إنقطاع/تعديل) بنجاح.");
    } else {
        // Create New
        const leaveEntry: Leave = {
          id: Date.now().toString(),
          employeeId: selectedEmployee.id,
          type: type,
          startDate,
          duration,
          endDate,
          deducted: isDeducted,
          notes: newLeave.notes,
          sickType: type === LeaveType.SICK ? newLeave.sickType : undefined,
          isHospitalized: type === LeaveType.SICK ? newLeave.isHospitalized : undefined,
          hospitalizationStartDate: (type === LeaveType.SICK && newLeave.isHospitalized) ? newLeave.hospitalizationStartDate : undefined,
          hospitalizationEndDate: (type === LeaveType.SICK && newLeave.isHospitalized) ? newLeave.hospitalizationEndDate : undefined,
          needsMedicalCheck: type === LeaveType.SICK ? newLeave.needsMedicalCheck : undefined,
          decisionStatus: finalStatus,
          decisionReference: newLeave.decisionReference || (finalStatus === 'مصادقة' ? 'آلي' : undefined)
        };
        updatedLeaves.unshift(leaveEntry);
        toast.success(`تم تسجيل ${type} بنجاح.`);
    }

    saveEmployee({
      ...selectedEmployee,
      leaves: updatedLeaves
    });
    setEmployees(getEmployees());
    resetForm();
  };

  const handleEditLeave = (e: React.MouseEvent, leave: Leave) => {
    e.stopPropagation();
    setNewLeave({
        type: leave.type,
        duration: leave.duration,
        startDate: leave.startDate,
        decisionReference: leave.decisionReference,
        notes: leave.notes,
        sickType: leave.sickType,
        isHospitalized: leave.isHospitalized,
        hospitalizationStartDate: leave.hospitalizationStartDate,
        hospitalizationEndDate: leave.hospitalizationEndDate,
        needsMedicalCheck: leave.needsMedicalCheck
    });
    setEditingLeaveId(leave.id);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const confirmDelete = (e: React.MouseEvent, leaveId: string) => {
    e.stopPropagation();
    setDeleteId(leaveId);
  };

  const executeDelete = () => {
    if (!selectedEmployee || !deleteId) return;

    saveEmployee({
      ...selectedEmployee,
      leaves: selectedEmployee.leaves.filter(l => l.id !== deleteId)
    });
    setEmployees([...getEmployees()]);
    setDeleteId(null);
    toast.success("تم الحذف وتصحيح الرصيد بنجاح.");
    if (editingLeaveId === deleteId) resetForm();
  };

  const resetForm = () => {
    setEditingLeaveId(null);
    setNewLeave({ 
        type: LeaveType.ANNUAL, 
        duration: 5, 
        startDate: new Date().toISOString().split('T')[0], 
        hospitalizationStartDate: '', 
        hospitalizationEndDate: '',
        decisionReference: '',
        notes: ''
    });
  };

  const openDecisionModal = (leave: Leave) => {
    setResolvingLeave(leave);
    setDecisionData({ status: 'مصادقة', note: '', rejectionReference: '', administrativeAction: '' });
  };

  const handleSaveDecision = () => {
    if (!resolvingLeave || !selectedEmployee) return;

    if (decisionData.status === 'مصادقة') {
        if (!decisionData.note) {
            toast.error("الرجاء إدخال رقم وتاريخ البرقية.");
            return;
        }
    } else {
        if (!decisionData.rejectionReference) {
            toast.error("الرجاء إدخال رقم وتاريخ برقية الرفض.");
            return;
        }
        if (!decisionData.administrativeAction) {
            toast.error("الرجاء إدخال الإجراء الإداري المتخذ.");
            return;
        }
    }

    const updatedLeaves = selectedEmployee.leaves.map(l => 
      l.id === resolvingLeave.id ? { 
          ...l, 
          decisionStatus: decisionData.status, 
          decisionReference: decisionData.status === 'مصادقة' ? decisionData.note : undefined,
          rejectionReference: decisionData.status === 'عدم مصادقة' ? decisionData.rejectionReference : undefined,
          administrativeAction: decisionData.status === 'عدم مصادقة' ? decisionData.administrativeAction : undefined
      } : l
    );

    saveEmployee({ ...selectedEmployee, leaves: updatedLeaves });
    setEmployees([...getEmployees()]);
    setResolvingLeave(null);
    toast.success("تم تحديث القرار بنجاح.");
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 relative">
      <div className="lg:col-span-1 bg-white p-6 rounded-xl shadow-sm border border-slate-100 h-fit">
        <h3 className="text-lg font-bold text-slate-800 mb-6 flex items-center gap-2">
          {editingLeaveId ? <Edit className="text-orange-500" /> : <Plus className="text-accent" />} 
          {editingLeaveId ? 'تحيين / قطع العطلة' : 'إدراج عطلة جديدة'}
        </h3>
        <form onSubmit={handleSaveLeave} className="space-y-4">
          <SmartSelect label="الموظف" employees={employees} selectedId={selectedEmpId} onSelect={(id) => { setSelectedEmpId(id); resetForm(); }} />
          
          <div className="flex flex-col gap-1">
            <label className="text-sm font-semibold text-slate-600">النوع</label>
            <select value={newLeave.type} onChange={e => handleTypeChange(e.target.value as LeaveType)} className="px-3 py-2 rounded-lg border border-slate-300 outline-none bg-white">
              {Object.values(LeaveType).map(t => <option key={t} value={t}>{t}</option>)}
            </select>
          </div>
          
          <div className="grid grid-cols-2 gap-4">
            <div className="flex flex-col gap-1">
                <label className="text-sm font-semibold text-slate-600">تاريخ البداية</label>
                <input type="date" value={newLeave.startDate} onChange={e => setNewLeave({...newLeave, startDate: e.target.value})} className="px-3 py-2 rounded-lg border border-slate-300 w-full" required />
            </div>
            <div className="flex flex-col gap-1">
                <label className="text-sm font-semibold text-slate-600">المدة (أيام)</label>
                <input type="number" min="1" value={newLeave.duration} onChange={e => setNewLeave({...newLeave, duration: Number(e.target.value)})} className="px-3 py-2 rounded-lg border border-slate-300 w-full" required />
            </div>
          </div>

          <div className="flex flex-col gap-1">
            <label className="text-sm font-semibold text-slate-600">المرجع (برقية/مذكرة)</label>
            <input type="text" value={newLeave.decisionReference || ''} onChange={e => setNewLeave({...newLeave, decisionReference: e.target.value})} className="px-3 py-2 rounded-lg border border-slate-300 w-full" placeholder="مثال: برقية عدد..." />
          </div>

          <div className="flex flex-col gap-1">
             <label className="text-sm font-semibold text-slate-600">ملاحظات / تبرير</label>
             <textarea value={newLeave.notes || ''} onChange={e => setNewLeave({...newLeave, notes: e.target.value})} className="px-3 py-2 rounded-lg border border-slate-300 w-full resize-none h-20" placeholder={editingLeaveId ? "سبب التحيين أو القطع..." : "ملاحظات إضافية..."}></textarea>
          </div>
          
          {newLeave.type === LeaveType.SICK && (
            <div className="bg-red-50 p-4 rounded-lg space-y-3 border border-red-100 animate-fade-in">
              <div className="flex flex-col gap-1">
                 <label className="text-sm font-bold text-red-800">تصنيف المرض *</label>
                 <div className="flex gap-2">
                    {['عادي', 'نفسي', 'حادث شغل'].map((type) => (
                      <label key={type} className={`flex-1 cursor-pointer border rounded-lg p-2 text-center text-sm font-bold transition-all ${newLeave.sickType === type ? 'bg-red-600 text-white border-red-600 shadow-md' : 'bg-white text-slate-600 border-red-200 hover:bg-red-50'}`}>
                        <input 
                          type="radio" 
                          name="sickType" 
                          value={type} 
                          checked={newLeave.sickType === type} 
                          onChange={() => setNewLeave({...newLeave, sickType: type as any})} 
                          className="hidden"
                        />
                        {type}
                      </label>
                    ))}
                 </div>
              </div>
              
              <div className="grid grid-cols-2 gap-2 pt-2 border-t border-red-200">
                 <label className="flex items-center gap-2 text-sm bg-white p-2.5 rounded-lg border border-red-100 cursor-pointer hover:bg-red-50 transition-colors">
                    <input type="checkbox" checked={newLeave.isHospitalized} onChange={e => setNewLeave({...newLeave, isHospitalized: e.target.checked})} className="accent-red-600 w-4 h-4" /> 
                    <span className="font-medium text-slate-700">إيواء بالمستشفى</span>
                 </label>
                 <label className="flex items-center gap-2 text-sm bg-white p-2.5 rounded-lg border border-red-100 cursor-pointer hover:bg-red-50 transition-colors">
                    <input type="checkbox" checked={newLeave.needsMedicalCheck} onChange={e => setNewLeave({...newLeave, needsMedicalCheck: e.target.checked})} className="accent-red-600 w-4 h-4" /> 
                    <span className="font-medium text-slate-700">عرض على طبيب</span>
                 </label>
              </div>

              {/* Hospitalization Dates (Conditional) */}
              {newLeave.isHospitalized && (
                  <div className="grid grid-cols-2 gap-2 mt-2 bg-white p-3 rounded-lg border border-red-200 animate-fade-in">
                      <div className="flex flex-col gap-1 col-span-2">
                          <label className="text-xs font-bold text-red-800 flex items-center gap-1"><BedDouble size={12}/> فترة الإيواء (من - إلى)</label>
                      </div>
                      <input 
                         type="date" 
                         value={newLeave.hospitalizationStartDate || ''} 
                         onChange={e => setNewLeave({...newLeave, hospitalizationStartDate: e.target.value})} 
                         className="px-2 py-1.5 rounded border text-sm" 
                      />
                      <input 
                         type="date" 
                         value={newLeave.hospitalizationEndDate || ''} 
                         onChange={e => setNewLeave({...newLeave, hospitalizationEndDate: e.target.value})} 
                         className="px-2 py-1.5 rounded border text-sm" 
                      />
                  </div>
              )}
            </div>
          )}
          
          <div className="flex gap-2">
            <button type="submit" disabled={!selectedEmpId} className={`btn flex-1 font-bold text-white transition-colors ${editingLeaveId ? 'btn-warning' : 'btn-primary'}`}>
                {editingLeaveId ? 'حفظ التحيين' : 'إدراج ومصادقة'}
            </button>
            {editingLeaveId && (
                <button type="button" onClick={resetForm} className="btn btn-secondary p-2" title="إلغاء">
                    <RefreshCw size={20} />
                </button>
            )}
          </div>
        </form>
      </div>

      <div className="lg:col-span-2 space-y-6">
        {selectedEmployee ? (
          <div className="bg-white p-6 rounded-xl shadow-sm border border-slate-100 min-h-[500px]">
            {/* Stats Summary */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
               <div className="bg-slate-50 p-5 rounded-xl border border-slate-200">
                  <p className="text-slate-500 text-xs font-bold mb-1">الرصيد السنوي المتبقي</p>
                  <span className={`text-4xl font-extrabold ${balanceColor}`}>{remainingBalance}</span>
                  <span className="text-slate-400 text-xs mr-2">/ {totalAnnualBalance} يوم</span>
               </div>
               
               {/* Total Sick & Maternity Days Indicator */}
               <div className="bg-red-50 p-5 rounded-xl border border-red-100 relative overflow-hidden group">
                  <Activity className="absolute left-[-10px] bottom-[-10px] text-red-200 w-24 h-24 opacity-50" />
                  <p className="text-red-800 text-xs font-bold mb-1 flex items-center gap-1 relative z-10"><Stethoscope size={14}/> إجمالي أيام المرض والأمومة</p>
                  <div className="flex items-baseline gap-2 relative z-10">
                    <span className="text-4xl font-extrabold text-red-600">{totalHealthDays}</span>
                    <span className="text-red-400 text-xs font-medium">يوم (على {totalHealthCount} مرات)</span>
                  </div>
                  {pendingHealthDays > 0 && (
                     <div className="relative z-10 mt-2 bg-white/60 p-1.5 rounded-lg border border-red-200 text-[10px] font-bold text-red-700 flex items-center gap-1 animate-pulse">
                        <AlertOctagon size={12} />
                        يوجد {pendingHealthDays} يوم في انتظار المصادقة
                     </div>
                  )}
               </div>

               <div className="bg-slate-50 p-5 rounded-xl border border-slate-200">
                  <p className="text-slate-500 text-xs font-bold mb-1">إجمالي المستهلك</p>
                  <span className="text-4xl font-extrabold text-slate-700">{usedBalance}</span>
                  <span className="text-slate-400 text-xs mr-2">يوم (سنوي)</span>
               </div>
            </div>

            <div className="space-y-4">
              {selectedEmployee.leaves.map(leave => (
                <div key={leave.id} className={`flex items-center justify-between p-4 rounded-lg border-r-4 group relative ${editingLeaveId === leave.id ? 'bg-orange-50 border-orange-500 ring-2 ring-orange-100' : 'bg-slate-50 border-accent'}`}>
                  <div className="flex-1">
                    <div className="flex items-center gap-2">
                      <span className="font-bold text-slate-800">{leave.type}</span>
                      {leave.type === LeaveType.SICK && leave.sickType && (
                        <span className={`text-[10px] px-2 py-0.5 rounded-full font-bold ${leave.sickType === 'نفسي' ? 'bg-purple-100 text-purple-700' : leave.sickType === 'حادث شغل' ? 'bg-orange-100 text-orange-700' : 'bg-red-100 text-red-700'}`}>
                           {leave.sickType}
                        </span>
                      )}
                      {leave.decisionStatus === 'في الانتظار' && <span className="text-[10px] bg-yellow-200 text-yellow-800 px-2 py-0.5 rounded-full animate-pulse">في الانتظار</span>}
                      {leave.decisionStatus === 'عدم مصادقة' && <span className="text-[10px] bg-red-200 text-red-800 px-2 py-0.5 rounded-full">مرفوضة</span>}
                    </div>
                    <p className="text-xs text-slate-500">من {leave.startDate} إلى {leave.endDate} ({leave.duration} يوم)</p>
                    {/* Display Hospitalization Period */}
                    {leave.isHospitalized && leave.hospitalizationStartDate && (
                        <p className="text-[10px] text-red-600 mt-1 font-bold flex items-center gap-1">
                            <BedDouble size={12}/> فترة الإيواء: من {leave.hospitalizationStartDate} إلى {leave.hospitalizationEndDate}
                        </p>
                    )}
                    {leave.decisionReference && <p className="text-[10px] text-green-600 mt-1 font-bold">برقية: {leave.decisionReference}</p>}
                    {leave.rejectionReference && <p className="text-[10px] text-red-600 mt-1 font-bold">برقية الرفض: {leave.rejectionReference}</p>}
                    {leave.administrativeAction && <p className="text-[10px] text-slate-600 mt-0.5">الإجراء: {leave.administrativeAction}</p>}
                    {leave.notes && <p className="text-[10px] text-slate-400 mt-0.5">ملاحظة: {leave.notes}</p>}
                  </div>
                  <div className="flex items-center gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
                    {leave.decisionStatus === 'في الانتظار' && (
                      <button onClick={() => openDecisionModal(leave)} className="btn btn-primary text-xs px-3 py-1.5 flex items-center gap-1"><FileSignature size={14}/> القرار</button>
                    )}
                    <button onClick={(e) => handleEditLeave(e, leave)} className="btn btn-ghost text-blue-500 p-2" title="تعديل / قطع"><Edit size={16}/></button>
                    <button onClick={(e) => confirmDelete(e, leave.id)} className="btn btn-ghost text-red-500 p-2" title="حذف"><Trash2 size={16}/></button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        ) : <div className="bg-white p-12 text-center text-slate-400 border border-slate-100 rounded-xl">اختر موظفاً للمتابعة</div>}
      </div>

      <ConfirmModal 
        isOpen={!!deleteId}
        onClose={() => setDeleteId(null)}
        onConfirm={executeDelete}
        title="تأكيد الحذف"
        message="هل أنت متأكد من حذف هذه العطلة وتصحيح الرصيد؟ لا يمكن التراجع عن هذه العملية."
        confirmText="حذف"
        cancelText="إلغاء"
        type="danger"
      />

      {resolvingLeave && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white w-full max-w-md rounded-2xl shadow-2xl overflow-hidden">
            <div className="bg-slate-900 text-white p-4 flex justify-between items-center">
              <h3 className="font-bold flex items-center gap-2"><FileSignature size={20}/> القرار الإداري</h3>
              <button onClick={() => setResolvingLeave(null)} className="btn btn-ghost text-white hover:bg-white/10 rounded-full p-1"><X size={20}/></button>
            </div>
            <div className="p-6 space-y-4 text-right">
              <div className="flex gap-2">
                <button onClick={() => setDecisionData({...decisionData, status: 'مصادقة'})} className={`btn flex-1 font-bold ${decisionData.status === 'مصادقة' ? 'btn-success' : 'btn-secondary'}`}>مصادقة</button>
                <button onClick={() => setDecisionData({...decisionData, status: 'عدم مصادقة'})} className={`btn flex-1 font-bold ${decisionData.status === 'عدم مصادقة' ? 'btn-danger' : 'btn-secondary'}`}>رفض</button>
              </div>
              
              {decisionData.status === 'مصادقة' ? (
                  <div className="flex flex-col gap-1 animate-in fade-in slide-in-from-top-2">
                    <label className="text-sm font-bold text-slate-700">رقم وتاريخ البرقية (إجباري)</label>
                    <input type="text" value={decisionData.note} onChange={e => setDecisionData({...decisionData, note: e.target.value})} className="px-3 py-2 rounded-lg border border-slate-300 outline-none w-full" placeholder="مثال: برقية عدد 1234 بتاريخ 2024/01/01" />
                  </div>
              ) : (
                  <div className="space-y-3 animate-in fade-in slide-in-from-top-2">
                      <div className="flex flex-col gap-1">
                        <label className="text-sm font-bold text-slate-700">رقم وتاريخ برقية الرفض (إجباري)</label>
                        <input type="text" value={decisionData.rejectionReference} onChange={e => setDecisionData({...decisionData, rejectionReference: e.target.value})} className="px-3 py-2 rounded-lg border border-slate-300 outline-none w-full" placeholder="مثال: برقية عدد... بتاريخ..." />
                      </div>
                      <div className="flex flex-col gap-1">
                        <label className="text-sm font-bold text-slate-700">الإجراء الإداري المتخذ (إجباري)</label>
                        <input type="text" value={decisionData.administrativeAction} onChange={e => setDecisionData({...decisionData, administrativeAction: e.target.value})} className="px-3 py-2 rounded-lg border border-slate-300 outline-none w-full" placeholder="مثال: إعلام المعني بالأمر..." />
                      </div>
                  </div>
              )}

              <button onClick={handleSaveDecision} disabled={decisionData.status === 'مصادقة' ? !decisionData.note : (!decisionData.rejectionReference || !decisionData.administrativeAction)} className="btn btn-primary w-full py-3 shadow-md">حفظ القرار النهائي</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default LeaveManager;
