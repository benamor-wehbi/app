import React, { useState, useEffect } from 'react';
import { Employee, Sanction } from '../types';
import { getEmployees, saveEmployee } from '../services/storageService';
import { Gavel, AlertOctagon, Edit, Trash2, RefreshCw } from 'lucide-react';
import SmartSelect from './SmartSelect';
import { useToast } from '../contexts/ToastContext';
import ConfirmModal from './ConfirmModal';

const SanctionsManager: React.FC = () => {
  const { toast } = useToast();
  const [employees, setEmployees] = useState<Employee[]>([]);
  const [selectedEmpId, setSelectedEmpId] = useState<string>('');
  
  // Edit Mode State
  const [editingSanctionId, setEditingSanctionId] = useState<string | null>(null);

  // Delete State
  const [deleteId, setDeleteId] = useState<string | null>(null);

  const [newSanction, setNewSanction] = useState<Partial<Sanction>>({
    type: 'إنذار',
    source: 'الرئيس المباشر',
    date: new Date().toISOString().split('T')[0],
    reason: '',
    duration: undefined
  });

  useEffect(() => {
    setEmployees(getEmployees());
  }, []);

  const selectedEmployee = employees.find(e => e.id === selectedEmpId);

  const handleSaveSanction = (e: React.FormEvent) => {
    e.preventDefault();

    if (!selectedEmployee || !newSanction.reason) return;

    let updatedSanctions = [...(selectedEmployee.sanctions || [])];

    if (editingSanctionId) {
      // Update existing (Correction Mode)
      updatedSanctions = updatedSanctions.map(s => 
        s.id === editingSanctionId 
        ? { 
            ...s, 
            type: newSanction.type as any,
            source: newSanction.source as any,
            date: newSanction.date!,
            reason: newSanction.reason!,
            duration: (newSanction.type === 'إيقاف عن العمل' || newSanction.type === 'خصم من المرتب') ? newSanction.duration : undefined
          } 
        : s
      );
      toast.success("تم تحيين بيانات العقوبة بنجاح.");
    } else {
      // Create new
      const sanctionEntry: Sanction = {
        id: Date.now().toString(),
        employeeId: selectedEmployee.id,
        type: newSanction.type as any,
        source: newSanction.source as any,
        date: newSanction.date!,
        reason: newSanction.reason!,
        duration: (newSanction.type === 'إيقاف عن العمل' || newSanction.type === 'خصم من المرتب') ? newSanction.duration : undefined
      };
      updatedSanctions.unshift(sanctionEntry);
      toast.success("تم إدراج العقوبة بنجاح.");
    }

    const updatedEmployee = {
      ...selectedEmployee,
      sanctions: updatedSanctions
    };

    saveEmployee(updatedEmployee);
    // Force refresh the list
    setEmployees(getEmployees());
    resetForm();
  };

  const handleEdit = (sanction: Sanction) => {
    setNewSanction({
      type: sanction.type,
      source: sanction.source,
      date: sanction.date,
      reason: sanction.reason,
      duration: sanction.duration
    });
    setEditingSanctionId(sanction.id);
    // Scroll to top to see form
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const confirmDelete = (e: React.MouseEvent, id: string) => {
    e.stopPropagation();
    setDeleteId(id);
  };

  const executeDelete = () => {
    if (!selectedEmployee || !deleteId) return;

    const updatedSanctions = selectedEmployee.sanctions.filter(s => s.id !== deleteId);
    const updatedEmployee = { ...selectedEmployee, sanctions: updatedSanctions };
    
    saveEmployee(updatedEmployee);
    setEmployees(getEmployees());
    
    toast.success("تم محو العقوبة من السجل.");
    if (editingSanctionId === deleteId) resetForm();
    setDeleteId(null);
  };

  const resetForm = () => {
    setEditingSanctionId(null);
    setNewSanction({
      type: 'إنذار',
      source: 'الرئيس المباشر',
      date: new Date().toISOString().split('T')[0],
      reason: '',
      duration: undefined
    });
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
      {/* Form Section */}
      <div className="lg:col-span-1 bg-white p-6 rounded-xl shadow-sm border border-slate-100 h-fit">
        <h3 className="text-lg font-bold text-slate-800 mb-6 flex items-center gap-2">
          <Gavel className="text-red-600" />
          {editingSanctionId ? 'تحيين / إصلاح عقوبة' : 'إدراج عقوبة إدارية'}
        </h3>
        
        <form onSubmit={handleSaveSanction} className="space-y-4">
          <SmartSelect 
            label="الموظف المعني"
            employees={employees}
            selectedId={selectedEmpId}
            onSelect={(id) => { setSelectedEmpId(id); resetForm(); }}
          />

          <div className="flex flex-col gap-1">
            <label className="text-sm font-semibold text-slate-600">نوع العقوبة</label>
            <select 
              value={newSanction.type} 
              onChange={e => setNewSanction({...newSanction, type: e.target.value as any})}
              className="px-3 py-2 rounded-lg border border-slate-300 focus:ring-2 focus:ring-red-200 outline-none"
            >
              <option value="إنذار">إنذار</option>
              <option value="توبيخ">توبيخ</option>
              <option value="خصم من المرتب">خصم من المرتب</option>
              <option value="إيقاف عن العمل">إيقاف عن العمل</option>
            </select>
          </div>

          <div className="flex flex-col gap-1">
            <label className="text-sm font-semibold text-slate-600">المصدر</label>
            <select 
              value={newSanction.source} 
              onChange={e => setNewSanction({...newSanction, source: e.target.value as any})}
              className="px-3 py-2 rounded-lg border border-slate-300 focus:ring-2 focus:ring-red-200 outline-none"
            >
              <option value="الرئيس المباشر">الرئيس المباشر</option>
              <option value="المجلس">المجلس التأديبي</option>
              <option value="المدير العام">المدير العام</option>
              <option value="التفقدية العامة">التفقدية العامة</option>
            </select>
          </div>

          <div className="grid grid-cols-2 gap-4">
             <div className="flex flex-col gap-1 col-span-2">
              <label className="text-sm font-semibold text-slate-600">تاريخ الإدراج</label>
              <input 
                type="date" 
                value={newSanction.date}
                onChange={e => setNewSanction({...newSanction, date: e.target.value})}
                className="px-3 py-2 rounded-lg border border-slate-300 outline-none"
                required
              />
            </div>
          </div>

          <div className="flex flex-col gap-1">
            <label className="text-sm font-semibold text-slate-600">الموجب (السبب) *</label>
            <textarea 
              value={newSanction.reason || ''}
              onChange={e => setNewSanction({...newSanction, reason: e.target.value})}
              className="px-3 py-2 rounded-lg border border-slate-300 h-24 resize-none outline-none"
              placeholder="وصف المخالفة الموجبة للعقوبة..."
              required
            />
          </div>

          {(newSanction.type === 'إيقاف عن العمل' || newSanction.type === 'خصم من المرتب') && (
            <div className="flex flex-col gap-1 bg-red-50 p-3 rounded-lg border border-red-100 animate-fade-in">
              <label className="text-sm font-bold text-red-800">
                {newSanction.type === 'إيقاف عن العمل' ? 'مدة الإيقاف (أيام)' : 'مدة الخصم (أيام)'}
              </label>
              <input 
                type="number" 
                min="1"
                value={newSanction.duration || ''}
                onChange={e => setNewSanction({...newSanction, duration: Number(e.target.value)})}
                className="px-3 py-2 rounded-lg border border-red-200 outline-none bg-white"
                required
              />
            </div>
          )}

          <div className="flex gap-2">
            <button 
              type="submit" 
              disabled={!selectedEmpId}
              className={`btn flex-1 ${editingSanctionId ? 'btn-warning' : 'btn-danger'}`}
            >
              {editingSanctionId ? 'حفظ التحيين' : 'إدراج العقوبة'}
            </button>
            
            {editingSanctionId && (
              <button 
                type="button" 
                onClick={resetForm}
                className="btn btn-secondary px-3 py-2"
                title="إلغاء التعديل"
              >
                <RefreshCw size={20} />
              </button>
            )}
          </div>
        </form>
      </div>

      {/* List Section */}
      <div className="lg:col-span-2 space-y-6">
        {selectedEmployee ? (
          <div className="bg-white p-6 rounded-xl shadow-sm border border-slate-100 min-h-[500px]">
            <div className="flex justify-between items-center mb-6">
              <h3 className="text-lg font-bold text-slate-800">السجل التأديبي: {selectedEmployee.name}</h3>
              <div className="text-sm font-mono text-slate-500">#{selectedEmployee.matricule}</div>
            </div>

            {(!selectedEmployee.sanctions || selectedEmployee.sanctions.length === 0) ? (
              <div className="text-center text-slate-400 py-20 flex flex-col items-center">
                <Gavel size={48} className="mb-2 text-slate-300 opacity-50" />
                <p>السجل نظيف. لا توجد عقوبات مسجلة.</p>
              </div>
            ) : (
              <div className="space-y-4">
                {selectedEmployee.sanctions.map(sanction => (
                  <div key={sanction.id} className={`flex items-start gap-4 p-4 rounded-lg border-r-4 transition-all group relative ${editingSanctionId === sanction.id ? 'bg-orange-50 border-orange-500 ring-2 ring-orange-200' : 'bg-slate-50 border-red-500 hover:bg-white hover:shadow-md'}`}>
                    <div className="mt-1 bg-red-100 p-2 rounded-full text-red-600">
                      <AlertOctagon size={20} />
                    </div>
                    <div className="flex-1">
                      <div className="flex justify-between items-start">
                        <div>
                           <h4 className="font-bold text-slate-800">{sanction.type}</h4>
                           <p className="text-xs text-slate-500 mt-1">المصدر: {sanction.source}</p>
                        </div>
                        <span className="text-sm font-mono bg-white px-2 py-1 rounded border">{sanction.date}</span>
                      </div>
                      <p className="text-slate-700 mt-2 text-sm bg-white p-2 rounded border border-slate-200">
                        {sanction.reason}
                      </p>
                      {sanction.duration && (
                        <div className="mt-2 inline-block bg-red-100 text-red-800 text-xs px-2 py-1 rounded font-bold">
                          {sanction.type === 'خصم من المرتب' ? `مدة الخصم: ${sanction.duration} يوم` : `مدة الإيقاف: ${sanction.duration} يوم`}
                        </div>
                      )}
                    </div>
                    
                    {/* Action Buttons for Correction/Deletion */}
                    <div className="flex flex-col gap-2 ml-2 opacity-0 group-hover:opacity-100 transition-opacity">
                      <button 
                        onClick={() => handleEdit(sanction)}
                        className="btn btn-ghost text-blue-600 p-2 shadow-sm"
                        title="تحيين / تعديل"
                      >
                        <Edit size={16} />
                      </button>
                      <button 
                        onClick={(e) => confirmDelete(e, sanction.id)}
                        className="btn btn-ghost text-red-600 p-2 shadow-sm"
                        title="محو (إصلاح خطأ)"
                      >
                        <Trash2 size={16} />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        ) : (
          <div className="bg-white p-12 rounded-xl shadow-sm border border-slate-100 text-center flex flex-col items-center justify-center h-full text-slate-400">
             <Gavel size={48} className="mb-4 opacity-50 text-slate-300" />
             <p className="text-lg">الرجاء اختيار موظف لعرض السجل التأديبي.</p>
          </div>
        )}
      </div>

      <ConfirmModal 
        isOpen={!!deleteId}
        onClose={() => setDeleteId(null)}
        onConfirm={executeDelete}
        title="تأكيد الحذف"
        message="هل أنت متأكد من محو هذه العقوبة نهائياً؟ لا يمكن التراجع عن هذه العملية."
        confirmText="حذف"
        cancelText="إلغاء"
        type="danger"
      />
    </div>
  );
};

export default SanctionsManager;
