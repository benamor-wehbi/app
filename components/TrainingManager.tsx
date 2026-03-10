import React, { useState, useEffect } from 'react';
import { useLocation } from 'react-router-dom';
import { Employee, Training } from '../types';
import { getEmployees, saveEmployee } from '../services/storageService';
import { GraduationCap, CheckCircle, Info, Edit, Trash2, RefreshCw, Clock, AlertTriangle } from 'lucide-react';
import SmartSelect from './SmartSelect';
import { useToast } from '../contexts/ToastContext';
import ConfirmModal from './ConfirmModal';

const TrainingManager: React.FC = () => {
  const { toast } = useToast();
  const location = useLocation();
  const [employees, setEmployees] = useState<Employee[]>([]);
  const [selectedEmpId, setSelectedEmpId] = useState<string>('');
  const [editingTrainingId, setEditingTrainingId] = useState<string | null>(null);
  
  // Custom Delete Modal State
  const [deleteId, setDeleteId] = useState<string | null>(null);

  const [newTraining, setNewTraining] = useState<Partial<Training>>({
    type: '',
    center: '',
    duration: '',
    result: 'قيد الإنجاز',
    startDate: new Date().toISOString().split('T')[0]
  });

  useEffect(() => {
    const loadedEmployees = getEmployees();
    setEmployees(loadedEmployees);

    // Handle Navigation State
    if (location.state && location.state.employeeId) {
        setSelectedEmpId(location.state.employeeId);
    }
  }, [location.state]);

  const selectedEmployee = employees.find(e => e.id === selectedEmpId);

  const handleSaveTraining = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedEmployee || !newTraining.type) return;

    let updatedTrainings = [...(selectedEmployee.trainings || [])];

    if (editingTrainingId) {
      updatedTrainings = updatedTrainings.map(t => 
        t.id === editingTrainingId ? { ...t, ...newTraining } as Training : t
      );
      toast.success("تم التحيين بنجاح.");
    } else {
      const trainingEntry: Training = {
        id: Date.now().toString(),
        employeeId: selectedEmployee.id,
        type: newTraining.type!,
        center: newTraining.center!,
        startDate: newTraining.startDate!,
        duration: newTraining.duration!,
        result: newTraining.result as any
      };
      updatedTrainings.unshift(trainingEntry);
      toast.success("تم الإدراج بنجاح.");
    }

    saveEmployee({ ...selectedEmployee, trainings: updatedTrainings });
    setEmployees([...getEmployees()]);
    resetForm();
  };

  const handleEdit = (e: React.MouseEvent, training: Training) => {
    e.stopPropagation();
    setNewTraining({ ...training });
    setEditingTrainingId(training.id);
  };

  const confirmDelete = (e: React.MouseEvent, id: string) => {
    e.stopPropagation();
    setDeleteId(id);
  };

  const executeDelete = () => {
    if (!selectedEmployee || !deleteId) return;

    saveEmployee({
      ...selectedEmployee,
      trainings: selectedEmployee.trainings.filter(t => t.id !== deleteId)
    });
    setEmployees([...getEmployees()]);
    toast.success("تم الحذف بنجاح.");
    if (editingTrainingId === deleteId) resetForm();
    setDeleteId(null);
  };

  const resetForm = () => {
    setEditingTrainingId(null);
    setNewTraining({ result: 'قيد الإنجاز', startDate: new Date().toISOString().split('T')[0], type: '', center: '', duration: '' });
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
      <div className="lg:col-span-1 bg-white p-6 rounded-xl shadow-sm border border-slate-100 h-fit">
        <h3 className="text-lg font-bold text-slate-800 mb-6 flex items-center gap-2">
          <GraduationCap className="text-blue-600" /> {editingTrainingId ? 'تحيين نتيجة التربص' : 'تسجيل تربص'}
        </h3>
        <form onSubmit={handleSaveTraining} className="space-y-4">
          <SmartSelect label="الموظف" employees={employees} selectedId={selectedEmpId} onSelect={(id) => { setSelectedEmpId(id); resetForm(); }} />
          <input type="text" value={newTraining.type || ''} onChange={e => setNewTraining({...newTraining, type: e.target.value})} className="w-full px-3 py-2 rounded-lg border border-slate-300" placeholder="نوع التربص" required />
          <input type="text" value={newTraining.center || ''} onChange={e => setNewTraining({...newTraining, center: e.target.value})} className="w-full px-3 py-2 rounded-lg border border-slate-300" placeholder="المدرسة / المركز" required />
          <div className="grid grid-cols-2 gap-4">
            <input type="date" value={newTraining.startDate || ''} onChange={e => setNewTraining({...newTraining, startDate: e.target.value})} className="px-3 py-2 rounded-lg border border-slate-300" required />
            <input type="text" value={newTraining.duration || ''} onChange={e => setNewTraining({...newTraining, duration: e.target.value})} className="px-3 py-2 rounded-lg border border-slate-300" placeholder="المدة" required />
          </div>
          <select value={newTraining.result} onChange={e => setNewTraining({...newTraining, result: e.target.value as any})} className="w-full px-3 py-2 rounded-lg border border-slate-300 bg-white">
            <option value="قيد الإنجاز">قيد الإنجاز (جاري)</option>
            <option value="بنجاح">بنجاح</option>
            <option value="وضع حد للتربص">وضع حد للتربص</option>
            <option value="عدم اجتياز">عدم اجتياز</option>
          </select>
          <div className="flex gap-2">
            <button type="submit" disabled={!selectedEmpId} className={`btn flex-1 ${editingTrainingId ? 'btn-warning' : 'btn-primary'}`}>{editingTrainingId ? 'حفظ التعديل' : 'حفظ'}</button>
            {editingTrainingId && <button type="button" onClick={resetForm} className="btn btn-secondary p-2"><RefreshCw size={20}/></button>}
          </div>
        </form>
      </div>

      <div className="lg:col-span-2 space-y-6">
        {selectedEmployee ? (
          <div className="bg-white p-6 rounded-xl shadow-sm border border-slate-100 min-h-[500px]">
            <h3 className="text-lg font-bold text-slate-800 mb-6">سجل التربصات</h3>
            <div className="space-y-4">
              {selectedEmployee.trainings.length > 0 ? selectedEmployee.trainings.map(training => (
                <div key={training.id} className={`flex items-center gap-4 p-4 rounded-lg bg-slate-50 border-r-4 border-blue-500 group transition-all ${editingTrainingId === training.id ? 'ring-2 ring-blue-100 bg-blue-50' : ''}`}>
                  <div className="flex-1">
                    <h4 className="font-bold text-slate-800">{training.type}</h4>
                    <p className="text-xs text-slate-500">{training.center} | {training.startDate} ({training.duration})</p>
                    <span className={`text-[10px] px-2 py-0.5 rounded font-bold inline-block mt-1 ${training.result === 'قيد الإنجاز' ? 'bg-yellow-100 text-yellow-800' : training.result === 'بنجاح' ? 'bg-green-100 text-green-800' : 'bg-red-100 text-red-800'}`}>{training.result}</span>
                  </div>
                  <div className="flex gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
                    <button onClick={(e) => handleEdit(e, training)} className="btn btn-ghost text-blue-500 p-1.5"><Edit size={16}/></button>
                    <button onClick={(e) => confirmDelete(e, training.id)} className="btn btn-ghost text-red-500 p-1.5"><Trash2 size={16}/></button>
                  </div>
                </div>
              )) : <div className="text-center py-10 text-slate-400 border border-dashed rounded-lg">لا توجد تربصات مسجلة لهذا الموظف.</div>}
            </div>
          </div>
        ) : <div className="bg-white p-12 text-center text-slate-400 rounded-xl border border-slate-100">اختر موظفاً لعرض سجله التكويني</div>}
      </div>

      <ConfirmModal 
        isOpen={!!deleteId}
        onClose={() => setDeleteId(null)}
        onConfirm={executeDelete}
        title="تأكيد الحذف"
        message="هل أنت متأكد من حذف سجل التكوين هذا؟ لا يمكن التراجع عن هذه العملية."
        confirmText="حذف"
        cancelText="إلغاء"
        type="danger"
      />
    </div>
  );
};

export default TrainingManager;
