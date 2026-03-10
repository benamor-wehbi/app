import React, { useEffect, useState } from 'react';
import { getEmployees, saveEmployee } from '../services/storageService';
import { Employee, EmployeeStatus, Sanction, Medal } from '../types';
import { Medal as MedalIcon, Star, Shield, Info, AlertOctagon, CheckCircle, Clock, Printer } from 'lucide-react';
import { useToast } from '../contexts/ToastContext';
import ConfirmModal from './ConfirmModal';

interface MedalEligibility {
  employee: Employee;
  eligibleFor: string;
  reason: string;
  dueDate: string;
  hasSanction: boolean; // Running sanction warning
}

const MedalCheck: React.FC = () => {
  const { toast } = useToast();
  const [eligibleList, setEligibleList] = useState<MedalEligibility[]>([]);
  
  // Action Modal State
  const [modalOpen, setModalOpen] = useState(false);
  const [selectedItem, setSelectedItem] = useState<MedalEligibility | null>(null);
  const [actionType, setActionType] = useState<'grant' | 'defer' | null>(null);
  const [actionDate, setActionDate] = useState(new Date().toISOString().split('T')[0]);
  const [notes, setNotes] = useState('');

  // Print Confirmation State
  const [showPrintConfirm, setShowPrintConfirm] = useState(false);

  useEffect(() => {
    refreshData();
  }, []);

  const hasRunningSanction = (emp: Employee): boolean => {
    // Check for any sanction that has a duration and might still be active
    // OR simply check if there's a recent severe sanction.
    // Logic: If sanction duration is specified, check if today is within start + duration.
    const today = new Date();
    return emp.sanctions.some(s => {
       if (s.duration) {
          const start = new Date(s.date);
          const end = new Date(start);
          end.setDate(start.getDate() + s.duration);
          return today <= end;
       }
       // If no duration (like Warning), it doesn't block "running" state usually, 
       // but user requested "Runnning Sanction". Assume duration based sanctions (suspension/deduction).
       return false;
    });
  };

  const refreshData = () => {
    const employees = getEmployees();
    const today = new Date();
    const results: MedalEligibility[] = [];

    employees.forEach(emp => {
      if (emp.status !== EmployeeStatus.ACTIVE) return;

      const joinDate = new Date(emp.joinDate);
      
      const hasMedal2 = !!emp.medal2ndClassDate; // Check explicit date field
      const hasMedal1 = !!emp.medal1stClassDate; // Check explicit date field
      
      const hasSanction = hasRunningSanction(emp);

      // 1. Check for Medal 2nd Class (10 years service)
      if (!hasMedal2) {
        const targetDate2 = new Date(joinDate);
        targetDate2.setFullYear(joinDate.getFullYear() + 10);
        
        if (today >= targetDate2) {
           results.push({
            employee: emp,
            eligibleFor: 'وسام الشرف (صنف 2)',
            reason: 'إتمام 10 سنوات عمل فعلي',
            dueDate: targetDate2.toISOString().split('T')[0],
            hasSanction
          });
        }
      }

      // 2. Check for Medal 1st Class (8 years after 2nd Class)
      if (hasMedal2 && !hasMedal1) {
        // We use the date from the field
        const dateMedal2 = new Date(emp.medal2ndClassDate!);
        const targetDate1 = new Date(dateMedal2);
        targetDate1.setFullYear(dateMedal2.getFullYear() + 8);

        if (today >= targetDate1) {
          results.push({
            employee: emp,
            eligibleFor: 'وسام الشرف (صنف 1)',
            reason: 'إتمام 08 سنوات بعد الحصول على الصنف 2',
            dueDate: targetDate1.toISOString().split('T')[0],
            hasSanction
          });
        }
      }
    });

    setEligibleList(results);
  };

  const handleAction = (item: MedalEligibility, type: 'grant' | 'defer') => {
     setSelectedItem(item);
     setActionType(type);
     setActionDate(new Date().toISOString().split('T')[0]);
     setNotes('');
     setModalOpen(true);
  };

  const submitAction = () => {
    if (!selectedItem || !actionType) return;
    
    const emp = selectedItem.employee;
    const updatedEmp = { ...emp };

    if (actionType === 'grant') {
       if (selectedItem.eligibleFor === 'وسام الشرف (صنف 2)') {
          updatedEmp.medal2ndClassDate = actionDate;
       } else if (selectedItem.eligibleFor === 'وسام الشرف (صنف 1)') {
          updatedEmp.medal1stClassDate = actionDate;
       } else {
          // Fallback for other medals (not likely in this logic path but good safety)
          const newMedal: Medal = {
            id: Date.now().toString(),
            type: selectedItem.eligibleFor as any,
            date: actionDate,
            notes: notes || 'إسناد آلي'
          };
          updatedEmp.medals = [newMedal, ...(updatedEmp.medals || [])];
       }

       // Clear deferral if exists for this type
       if (updatedEmp.medalDeferral?.type === selectedItem.eligibleFor) {
          updatedEmp.medalDeferral = undefined;
       }
       toast.success(`تم إسناد ${selectedItem.eligibleFor} للموظف بنجاح.`);
    } else {
       // Defer
       if (!notes) {
         toast.error("الرجاء ذكر سبب التأجيل.");
         return;
       }
       updatedEmp.medalDeferral = {
         type: selectedItem.eligibleFor,
         date: actionDate,
         reason: notes
       };
       toast.success("تم تأجيل إسناد الوسام.");
    }

    saveEmployee(updatedEmp);
    setModalOpen(false);
    refreshData();
  };

  const handlePrintRequest = () => {
    setShowPrintConfirm(true);
  };

  const executePrint = () => {
    window.print();
    setShowPrintConfirm(false);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row justify-between items-center gap-4 bg-white p-6 rounded-xl shadow-sm border border-slate-100 no-print">
         <div>
            <h2 className="text-2xl font-bold flex items-center gap-2 text-slate-800">
               <MedalIcon className="text-yellow-600" />
               قائمات الأوسمة والتشريفات
            </h2>
            <p className="text-slate-500">الموظفين المستحقين للأوسمة (صنف 1 و 2) مع التنبيه للعقوبات الجارية.</p>
         </div>
         <button onClick={handlePrintRequest} className="btn btn-primary">
            <Printer size={20} /> طباعة القائمة
         </button>
      </div>

      <div className="print-area bg-white rounded-xl shadow-sm border border-slate-100 overflow-hidden p-6">
        <div className="hidden print-only text-center mb-8">
            <h1 className="text-2xl font-bold underline mb-2">قائمة الموظفين المقترحين للأوسمة</h1>
            <p>بتاريخ: {new Date().toLocaleDateString('ar-TN')}</p>
        </div>

        {eligibleList.length === 0 ? (
          <div className="p-12 text-center text-slate-400">
             <Star size={48} className="mx-auto mb-4 opacity-50" />
             <p>لا يوجد موظفين مستحقين للأوسمة حالياً.</p>
          </div>
        ) : (
          <table className="w-full text-center border-collapse">
            <thead className="bg-slate-50 text-slate-600 font-medium border-b border-slate-200">
              <tr>
                <th className="px-4 py-3 border border-slate-200">الموظف</th>
                <th className="px-4 py-3 border border-slate-200">الرتبة</th>
                <th className="px-4 py-3 border border-slate-200">تاريخ الانتداب</th>
                <th className="px-4 py-3 border border-slate-200">الوسام المستحق</th>
                <th className="px-4 py-3 border border-slate-200">تاريخ الاستحقاق</th>
                <th className="px-4 py-3 border border-slate-200">وضعية الملف</th>
                <th className="px-4 py-3 border border-slate-200 no-print">إجراءات</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {eligibleList.map((item, idx) => {
                const isDeferred = item.employee.medalDeferral?.type === item.eligibleFor;
                return (
                  <tr key={idx} className={`${item.hasSanction ? 'bg-red-50' : isDeferred ? 'bg-orange-50' : 'hover:bg-slate-50'}`}>
                    <td className="px-4 py-3 border border-slate-200 font-bold text-slate-800">{item.employee.name}</td>
                    <td className="px-4 py-3 border border-slate-200">{item.employee.rank}</td>
                    <td className="px-4 py-3 border border-slate-200 font-mono text-slate-600">{item.employee.joinDate}</td>
                    <td className="px-4 py-3 border border-slate-200">
                      <span className="inline-flex items-center gap-1 bg-yellow-100 text-yellow-800 px-3 py-1 rounded-full text-xs font-bold border border-yellow-200">
                        <MedalIcon size={14} /> {item.eligibleFor}
                      </span>
                    </td>
                    <td className="px-4 py-3 border border-slate-200 font-mono font-bold text-slate-800">{item.dueDate}</td>
                    <td className="px-4 py-3 border border-slate-200">
                       {item.hasSanction && (
                         <div className="flex items-center gap-1 text-red-600 font-bold text-xs mb-1">
                           <AlertOctagon size={14} /> عقوبة جارية
                         </div>
                       )}
                       {isDeferred ? (
                          <div className="text-orange-700 text-xs">
                             <span className="font-bold block">مؤجل</span>
                             {item.employee.medalDeferral?.reason}
                          </div>
                       ) : (
                          <span className="text-green-600 font-bold text-xs">مستوفي الشروط</span>
                       )}
                    </td>
                    <td className="px-4 py-3 border border-slate-200 no-print">
                      <div className="flex gap-2 justify-center">
                        <button 
                          onClick={() => handleAction(item, 'grant')}
                          className="btn btn-success p-2"
                          title="إسناد الوسام"
                        >
                           <CheckCircle size={18} />
                        </button>
                        <button 
                          onClick={() => handleAction(item, 'defer')}
                          className="btn btn-warning p-2"
                          title="تأجيل"
                        >
                           <Clock size={18} />
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        )}
      </div>

      {/* Action Modal */}
      {modalOpen && selectedItem && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50 flex items-center justify-center p-4 no-print">
          <div className="bg-white w-full max-w-md rounded-2xl shadow-2xl p-6 animate-fade-in">
            <h3 className="text-xl font-bold mb-4 border-b pb-2 flex items-center gap-2">
              {actionType === 'grant' ? <MedalIcon className="text-yellow-600"/> : <Clock className="text-orange-600"/>}
              {actionType === 'grant' ? 'إسناد الوسام' : 'تأجيل الوسام'}
            </h3>
            
            <div className="space-y-4">
               {selectedItem.hasSanction && actionType === 'grant' && (
                 <div className="bg-red-100 text-red-800 p-3 rounded-lg flex items-start gap-2 text-sm border border-red-200">
                    <AlertOctagon size={20} className="flex-shrink-0 mt-0.5" />
                    <p><strong>تنبيه:</strong> هذا الموظف لديه عقوبة جارية. هل أنت متأكد من إسناد الوسام؟</p>
                 </div>
               )}

               <div className="bg-slate-50 p-3 rounded-lg text-sm">
                 <p><span className="font-bold">الموظف:</span> {selectedItem.employee.name}</p>
                 <p><span className="font-bold">الوسام:</span> {selectedItem.eligibleFor}</p>
               </div>

               <div className="flex flex-col gap-1">
                 <label className="text-sm font-bold">تاريخ الإجراء</label>
                 <input type="date" value={actionDate} onChange={e => setActionDate(e.target.value)} className="border p-2 rounded-lg" />
               </div>

               <div className="flex flex-col gap-1">
                 <label className="text-sm font-bold">{actionType === 'grant' ? 'ملاحظات (اختياري)' : 'سبب التأجيل (إجباري)'}</label>
                 <textarea 
                    value={notes} 
                    onChange={e => setNotes(e.target.value)} 
                    className="border p-2 rounded-lg h-24 resize-none" 
                    placeholder={actionType === 'defer' ? "مثال: وجود عقوبة تأديبية..." : "ملاحظات إضافية..."}
                 />
               </div>
            </div>

            <div className="flex gap-3 mt-6">
               <button onClick={() => setModalOpen(false)} className="btn btn-secondary flex-1 font-bold">إلغاء</button>
               <button 
                 onClick={submitAction} 
                 className={`btn flex-1 font-bold shadow-lg ${actionType === 'grant' ? 'btn-warning' : 'btn-danger'}`}
               >
                 تأكيد
               </button>
            </div>
          </div>
        </div>
      )}

      <ConfirmModal 
        isOpen={showPrintConfirm}
        onClose={() => setShowPrintConfirm(false)}
        onConfirm={executePrint}
        title="تأكيد الطباعة"
        message="هل أنت متأكد من طباعة هذا التقرير؟ يرجى التأكد من إعدادات الطابعة."
        confirmText="طباعة"
        cancelText="إلغاء"
        type="info"
        icon={<Printer size={24} />}
      />
    </div>
  );
};

export default MedalCheck;
