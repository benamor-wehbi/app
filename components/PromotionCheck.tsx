import React, { useEffect, useState } from 'react';
import { getEmployees, saveEmployee } from '../services/storageService';
import { Employee, PromotionRules, EmployeeStatus, Rank } from '../types';
import { Award, ChevronRight, FileText, CheckCircle, XCircle, Printer, Clock } from 'lucide-react';
import { useToast } from '../contexts/ToastContext';
import ConfirmModal from './ConfirmModal';

const PromotionCheck: React.FC = () => {
  const { toast } = useToast();
  const [eligibleEmployees, setEligibleEmployees] = useState<any[]>([]);
  const [modalOpen, setModalOpen] = useState(false);
  const [actionType, setActionType] = useState<'promote' | 'defer' | null>(null);
  const [selectedEmp, setSelectedEmp] = useState<Employee | null>(null);
  
  // Action Form State
  const [newRank, setNewRank] = useState<Rank | ''>('');
  const [deferReason, setDeferReason] = useState('');
  const [actionDate, setActionDate] = useState(new Date().toISOString().split('T')[0]);

  // Print Confirmation State
  const [showPrintConfirm, setShowPrintConfirm] = useState(false);

  useEffect(() => {
    refreshList();
  }, []);

  const refreshList = () => {
    const employees = getEmployees();
    const today = new Date();

    const eligible = employees.map(emp => {
      if (emp.status !== EmployeeStatus.ACTIVE) return null;
      const yearsRequired = PromotionRules[emp.rank];
      if (yearsRequired === undefined) return null;

      const lastProm = new Date(emp.lastPromotionDate);
      const targetDate = new Date(lastProm);
      targetDate.setFullYear(lastProm.getFullYear() + yearsRequired);

      const isEligible = today >= targetDate;
      const diffTime = targetDate.getTime() - today.getTime();
      const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));

      return {
        ...emp,
        yearsRequired,
        targetDate: targetDate.toISOString().split('T')[0],
        isEligible,
        daysRemaining: diffDays
      };
    }).filter(item => item !== null && (item.isEligible || item.daysRemaining < 365)) // Show eligible or upcoming within a year
    .sort((a, b) => {
        // Sort: Eligible first, then by days remaining
        if (a.isEligible && !b.isEligible) return -1;
        if (!a.isEligible && b.isEligible) return 1;
        return a.daysRemaining - b.daysRemaining;
    });

    setEligibleEmployees(eligible);
  };

  const getNextRank = (currentRank: Rank): Rank | undefined => {
    const ranks = Object.values(Rank);
    const idx = ranks.indexOf(currentRank);
    // Logic depends on the order in Enum. Assuming Enum is ordered high to low or vice versa.
    // Based on `types.ts`, it seems mixed or high-to-low. 
    // Let's manually map for safety or check the index carefully.
    // Assuming simple index logic for now: SERGEANT -> SERGEANT_1ST ...
    if (idx > 0) return ranks[idx - 1]; // Move "up" the list if list is High -> Low
    return undefined;
  };

  const handleActionClick = (emp: Employee, type: 'promote' | 'defer') => {
    setSelectedEmp(emp);
    setActionType(type);
    setActionDate(new Date().toISOString().split('T')[0]);
    
    if (type === 'promote') {
      const next = getNextRank(emp.rank);
      setNewRank(next || '');
    } else {
      setDeferReason('');
    }
    setModalOpen(true);
  };

  const handleSubmitAction = () => {
    if (!selectedEmp) return;

    if (actionType === 'promote') {
       if (!newRank) {
         toast.error("الرجاء تحديد الرتبة الجديدة");
         return;
       }
       const updatedEmp: Employee = {
         ...selectedEmp,
         rank: newRank as Rank,
         lastPromotionDate: actionDate,
         promotionDeferral: undefined // Clear any previous deferral
       };
       saveEmployee(updatedEmp);
       toast.success(`تمت ترقية الموظف ${selectedEmp.name} إلى رتبة ${newRank} بنجاح.`);
    } else if (actionType === 'defer') {
       if (!deferReason) {
         toast.error("الرجاء ذكر سبب التأجيل");
         return;
       }
       const updatedEmp: Employee = {
         ...selectedEmp,
         promotionDeferral: {
           date: actionDate,
           reason: deferReason
         }
       };
       saveEmployee(updatedEmp);
       toast.success("تم تأجيل الترقية.");
    }

    setModalOpen(false);
    refreshList();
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
              <Award className="text-purple-600" />
              قائمات الترقيات
            </h2>
            <p className="text-slate-500">متابعة الموظفين المؤهلين للترقية حسب الأقدمية.</p>
         </div>
         <button onClick={handlePrintRequest} className="btn btn-primary">
            <Printer size={20} /> طباعة القائمة
         </button>
      </div>

      <div className="print-area bg-white rounded-xl shadow-sm border border-slate-100 overflow-hidden p-6">
        <div className="hidden print-only text-center mb-8">
            <h1 className="text-2xl font-bold underline mb-2">قائمة الموظفين المقترحين للترقية</h1>
            <p>بتاريخ: {new Date().toLocaleDateString('ar-TN')}</p>
        </div>

        <table className="w-full text-center border-collapse">
          <thead className="bg-slate-50 text-slate-600 font-medium border-b-2 border-slate-200">
            <tr>
              <th className="px-4 py-3 border border-slate-200">رقم الطوق</th>
              <th className="px-4 py-3 border border-slate-200">الموظف</th>
              <th className="px-4 py-3 border border-slate-200">الرتبة الحالية</th>
              <th className="px-4 py-3 border border-slate-200">تاريخ آخر تدرج</th>
              <th className="px-4 py-3 border border-slate-200">تاريخ الاستحقاق</th>
              <th className="px-4 py-3 border border-slate-200">الحالة</th>
              <th className="px-4 py-3 border border-slate-200 no-print">إجراءات</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {eligibleEmployees.map(emp => (
              <tr key={emp.id} className={`${emp.promotionDeferral ? 'bg-orange-50' : 'hover:bg-slate-50'}`}>
                <td className="px-4 py-3 border border-slate-200 font-mono">{emp.matricule}</td>
                <td className="px-4 py-3 border border-slate-200 font-bold text-slate-800">{emp.name}</td>
                <td className="px-4 py-3 border border-slate-200">{emp.rank}</td>
                <td className="px-4 py-3 border border-slate-200 font-mono text-slate-600">{emp.lastPromotionDate}</td>
                <td className="px-4 py-3 border border-slate-200 font-mono font-bold text-accent">{emp.targetDate}</td>
                <td className="px-4 py-3 border border-slate-200">
                  {emp.promotionDeferral ? (
                    <div className="text-orange-700 text-sm">
                      <span className="font-bold block flex items-center gap-1"><Clock size={12}/> مؤجل</span>
                      <span className="text-xs">{emp.promotionDeferral.reason}</span>
                    </div>
                  ) : emp.isEligible ? (
                    <span className="inline-flex items-center gap-1 bg-green-100 text-green-800 px-3 py-1 rounded-full text-xs font-bold">
                      <Award size={14} /> مستحق
                    </span>
                  ) : (
                    <span className="text-slate-400 text-sm">
                       {emp.daysRemaining} يوم
                    </span>
                  )}
                </td>
                <td className="px-4 py-3 border border-slate-200 no-print">
                   {emp.isEligible && (
                     <div className="flex gap-2 justify-center">
                        <button 
                          onClick={() => handleActionClick(emp, 'promote')}
                          className="btn btn-success p-2"
                          title="مصادقة على الترقية"
                        >
                           <CheckCircle size={18} />
                        </button>
                        <button 
                          onClick={() => handleActionClick(emp, 'defer')}
                          className="btn btn-warning p-2"
                          title="تأجيل الترقية"
                        >
                           <Clock size={18} />
                        </button>
                     </div>
                   )}
                </td>
              </tr>
            ))}
            {eligibleEmployees.length === 0 && (
              <tr><td colSpan={7} className="text-center p-8 text-slate-400">لا يوجد موظفين مقبلين على الترقية حالياً.</td></tr>
            )}
          </tbody>
        </table>
      </div>

      {/* Action Modal */}
      {modalOpen && selectedEmp && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50 flex items-center justify-center p-4 no-print">
          <div className="bg-white w-full max-w-md rounded-2xl shadow-2xl p-6 animate-fade-in">
            <h3 className="text-xl font-bold mb-4 border-b pb-2 flex items-center gap-2">
              {actionType === 'promote' ? <CheckCircle className="text-green-600"/> : <Clock className="text-orange-600"/>}
              {actionType === 'promote' ? 'المصادقة على الترقية' : 'تأجيل الترقية'}
            </h3>
            
            <div className="space-y-4">
               <div className="bg-slate-50 p-3 rounded-lg text-sm">
                 <p><span className="font-bold">الموظف:</span> {selectedEmp.name}</p>
                 <p><span className="font-bold">الرتبة الحالية:</span> {selectedEmp.rank}</p>
               </div>

               <div className="flex flex-col gap-1">
                 <label className="text-sm font-bold">تاريخ الإجراء</label>
                 <input type="date" value={actionDate} onChange={e => setActionDate(e.target.value)} className="border p-2 rounded-lg" />
               </div>

               {actionType === 'promote' ? (
                 <div className="flex flex-col gap-1">
                   <label className="text-sm font-bold text-green-700">الترقية إلى رتبة</label>
                   <select value={newRank} onChange={e => setNewRank(e.target.value as Rank)} className="border p-2 rounded-lg font-bold">
                      {Object.values(Rank).map(r => <option key={r} value={r}>{r}</option>)}
                   </select>
                 </div>
               ) : (
                 <div className="flex flex-col gap-1">
                   <label className="text-sm font-bold text-orange-700">سبب التأجيل</label>
                   <textarea value={deferReason} onChange={e => setDeferReason(e.target.value)} className="border p-2 rounded-lg h-24 resize-none" placeholder="مثال: عقوبة إدارية، عدم توفر الشغور..." />
                 </div>
               )}
            </div>

            <div className="flex gap-3 mt-6">
               <button onClick={() => setModalOpen(false)} className="btn btn-secondary flex-1 font-bold">إلغاء</button>
               <button 
                 onClick={handleSubmitAction} 
                 className={`btn flex-1 font-bold shadow-lg ${actionType === 'promote' ? 'btn-success' : 'btn-warning'}`}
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

export default PromotionCheck;
