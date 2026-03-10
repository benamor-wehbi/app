import React, { useState, useEffect } from 'react';
import { Search, Plus, Save, X, CheckCircle, XCircle, Clock, FileText, Users, Edit, Trash2, AlertTriangle } from 'lucide-react';
import { Employee, HealthExemption } from '../types';
import { getEmployees, saveEmployee, calculateEndDate } from '../services/storageService';
import { useToast } from '../contexts/ToastContext';
import ConfirmModal from './ConfirmModal';

const HealthExemptionManager: React.FC = () => {
  const { toast } = useToast();
  const [employees, setEmployees] = useState<Employee[]>([]);
  const [selectedEmployee, setSelectedEmployee] = useState<Employee | null>(null);
  const [showForm, setShowForm] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');

  // Form State
  const [exemptionType, setExemptionType] = useState('');
  const [customExemptionType, setCustomExemptionType] = useState('');
  const [duration, setDuration] = useState<number>(1);
  const [startDate, setStartDate] = useState(new Date().toISOString().split('T')[0]);
  const [endDate, setEndDate] = useState('');
  const [doctorNotes, setDoctorNotes] = useState('');

  const [editingExemptionId, setEditingExemptionId] = useState<string | null>(null);
  const [deleteId, setDeleteId] = useState<string | null>(null);

  // Approval Modal State
  const [resolvingExemption, setResolvingExemption] = useState<HealthExemption | null>(null);
  const [decisionType, setDecisionType] = useState<'approve' | 'reject'>('approve');
  const [approvalReference, setApprovalReference] = useState('');
  const [rejectionReason, setRejectionReason] = useState('');
  const [rejectionReference, setRejectionReference] = useState('');
  const [administrativeAction, setAdministrativeAction] = useState('');

  useEffect(() => {
    setEmployees(getEmployees());
  }, []);

  useEffect(() => {
    // Auto-calculate end date whenever start date or duration changes
    if (startDate && duration) {
      setEndDate(calculateEndDate(startDate, duration));
    }
  }, [startDate, duration]);

  const handleEmployeeSelect = (employee: Employee) => {
    setSelectedEmployee(employee);
    setShowForm(false);
    resetForm();
  };

  const resetForm = () => {
    setExemptionType('');
    setCustomExemptionType('');
    setDuration(1);
    setStartDate(new Date().toISOString().split('T')[0]);
    setDoctorNotes('');
    setEditingExemptionId(null);
  };

  const handleEditExemption = (exemption: HealthExemption) => {
    setExemptionType(['إعفاء من حمل السلاح', 'إعفاء من ارتداء الزي النظامي', 'إعفاء من الوقوف المطول', 'إعفاء من العمل الليلي', 'إعفاء من الأنشطة الرياضية', 'إعفاء من إرتداء الرونجارس', 'إعفاء من حلاقة الذقن'].includes(exemption.type) ? exemption.type : 'أخرى');
    if (!['إعفاء من حمل السلاح', 'إعفاء من ارتداء الزي النظامي', 'إعفاء من الوقوف المطول', 'إعفاء من العمل الليلي', 'إعفاء من الأنشطة الرياضية', 'إعفاء من إرتداء الرونجارس', 'إعفاء من حلاقة الذقن'].includes(exemption.type)) {
      setCustomExemptionType(exemption.type);
    } else {
      setCustomExemptionType('');
    }
    setDuration(exemption.duration);
    setStartDate(exemption.startDate);
    setDoctorNotes(exemption.doctorNotes || '');
    setEditingExemptionId(exemption.id);
    setShowForm(true);
  };

  const handleDeleteExemption = (exemptionId: string) => {
    setDeleteId(exemptionId);
  };

  const executeDelete = () => {
    if (!selectedEmployee || !deleteId) return;

    const updatedExemptions = (selectedEmployee.healthExemptions || []).filter(ex => ex.id !== deleteId);
    
    const updatedEmployee = {
      ...selectedEmployee,
      healthExemptions: updatedExemptions
    };

    saveEmployee(updatedEmployee);
    updateLocalState(updatedEmployee);
    toast.success("تم حذف الإعفاء بنجاح");
    setDeleteId(null);
  };

  const handleSave = () => {
    if (!selectedEmployee) return;

    const finalType = exemptionType === 'أخرى' ? customExemptionType : exemptionType;

    if (!finalType) {
      toast.error("الرجاء تحديد نوع الإعفاء");
      return;
    }

    const exemptionData: HealthExemption = {
      id: editingExemptionId || Date.now().toString(),
      employeeId: selectedEmployee.id,
      type: finalType,
      duration: duration,
      startDate: startDate,
      endDate: endDate,
      status: editingExemptionId ? (selectedEmployee.healthExemptions?.find(e => e.id === editingExemptionId)?.status || 'في الانتظار') : 'في الانتظار',
      doctorNotes: doctorNotes,
      approvalReference: editingExemptionId ? (selectedEmployee.healthExemptions?.find(e => e.id === editingExemptionId)?.approvalReference) : undefined,
      rejectionReason: editingExemptionId ? (selectedEmployee.healthExemptions?.find(e => e.id === editingExemptionId)?.rejectionReason) : undefined,
      rejectionReference: editingExemptionId ? (selectedEmployee.healthExemptions?.find(e => e.id === editingExemptionId)?.rejectionReference) : undefined,
      administrativeAction: editingExemptionId ? (selectedEmployee.healthExemptions?.find(e => e.id === editingExemptionId)?.administrativeAction) : undefined
    };

    let updatedExemptions;
    if (editingExemptionId) {
      updatedExemptions = (selectedEmployee.healthExemptions || []).map(ex => 
        ex.id === editingExemptionId ? exemptionData : ex
      );
      toast.success("تم تحديث الإعفاء بنجاح");
    } else {
      updatedExemptions = [...(selectedEmployee.healthExemptions || []), exemptionData];
      toast.success("تم إضافة الإعفاء بنجاح");
    }

    const updatedEmployee = {
      ...selectedEmployee,
      healthExemptions: updatedExemptions
    };

    saveEmployee(updatedEmployee);
    updateLocalState(updatedEmployee);
    setShowForm(false);
    resetForm();
  };

  const handleOpenDecisionModal = (exemption: HealthExemption) => {
    setResolvingExemption(exemption);
    setDecisionType('approve');
    setApprovalReference('');
    setRejectionReason('');
    setRejectionReference('');
    setAdministrativeAction('');
  };

  const handleSaveDecision = () => {
    if (!resolvingExemption || !selectedEmployee) return;

    let updatedExemption: HealthExemption;

    if (decisionType === 'approve') {
      if (!approvalReference) {
        toast.error("الرجاء إدخال رقم وتاريخ البرقية");
        return;
      }
      updatedExemption = { 
        ...resolvingExemption, 
        status: 'مصادق عليه', 
        approvalReference: approvalReference,
        rejectionReason: undefined,
        rejectionReference: undefined,
        administrativeAction: undefined
      };
    } else {
      if (!rejectionReference) {
         toast.error("الرجاء إدخال رقم وتاريخ برقية الرفض");
         return;
      }
      if (!administrativeAction) {
         toast.error("الرجاء إدخال الإجراء الإداري المتخذ");
         return;
      }
      updatedExemption = { 
        ...resolvingExemption, 
        status: 'مرفوض', 
        rejectionReason: rejectionReason || undefined,
        rejectionReference: rejectionReference,
        administrativeAction: administrativeAction,
        approvalReference: undefined
      };
    }

    const updatedExemptions = (selectedEmployee.healthExemptions || []).map(ex => 
      ex.id === resolvingExemption.id ? updatedExemption : ex
    );

    const updatedEmployee = {
      ...selectedEmployee,
      healthExemptions: updatedExemptions
    };

    saveEmployee(updatedEmployee);
    updateLocalState(updatedEmployee);
    toast.success(decisionType === 'approve' ? "تمت المصادقة على الإعفاء" : "تم رفض الإعفاء");
    setResolvingExemption(null);
    setApprovalReference('');
    setRejectionReason('');
    setRejectionReference('');
    setAdministrativeAction('');
  };

  const updateLocalState = (updatedEmployee: Employee) => {
    const updatedEmployees = employees.map(e => 
      e.id === updatedEmployee.id ? updatedEmployee : e
    );
    setEmployees(updatedEmployees);
    setSelectedEmployee(updatedEmployee);
  };

  const filteredEmployees = employees.filter(emp =>
    emp.name.includes(searchTerm) ||
    emp.matricule.includes(searchTerm) ||
    emp.cnrps.includes(searchTerm)
  );

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'مصادق عليه': return 'bg-green-100 text-green-800';
      case 'مرفوض': return 'bg-red-100 text-red-800';
      default: return 'bg-yellow-100 text-yellow-800';
    }
  };

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'مصادق عليه': return <CheckCircle size={16} />;
      case 'مرفوض': return <XCircle size={16} />;
      default: return <Clock size={16} />;
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h2 className="text-2xl font-bold text-slate-800">الإعفاءات الصحيّة</h2>
          <p className="text-slate-500">إدارة ومتابعة الإعفاءات الصحية للموظفين</p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
        {/* Employee List */}
        <div className="lg:col-span-1 bg-white rounded-xl shadow-sm border border-slate-200 p-4 h-[calc(100vh-200px)] flex flex-col">
          <div className="relative mb-4">
            <Search className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400" size={20} />
            <input
              type="text"
              placeholder="بحث عن موظف..."
              className="w-full pr-10 pl-4 py-2 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-accent/20"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
            />
          </div>
          
          <div className="flex-1 overflow-y-auto space-y-2">
            {filteredEmployees.map(employee => (
              <div
                key={employee.id}
                onClick={() => handleEmployeeSelect(employee)}
                className={`p-3 rounded-lg cursor-pointer transition-colors ${
                  selectedEmployee?.id === employee.id
                    ? 'bg-accent/10 border-accent border'
                    : 'hover:bg-slate-50 border border-transparent'
                }`}
              >
                <div className="font-bold text-slate-800">{employee.name}</div>
                <div className="text-xs text-slate-500 flex justify-between mt-1">
                  <span>{employee.rank}</span>
                  <span>{employee.matricule}</span>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Main Content */}
        <div className="lg:col-span-3 space-y-6">
          {selectedEmployee ? (
            <>
              {/* Employee Header */}
              <div className="bg-white p-6 rounded-xl shadow-sm border border-slate-200 flex justify-between items-center">
                <div className="flex items-center gap-4">
                  <div className="w-12 h-12 bg-slate-100 rounded-full flex items-center justify-center text-xl font-bold text-slate-600">
                    {selectedEmployee.name.charAt(0)}
                  </div>
                  <div>
                    <h3 className="text-lg font-bold text-slate-800">{selectedEmployee.name}</h3>
                    <p className="text-slate-500 text-sm">{selectedEmployee.rank} - {selectedEmployee.matricule}</p>
                  </div>
                </div>
                <button
                  onClick={() => setShowForm(true)}
                  className="btn btn-primary flex items-center gap-2"
                >
                  <Plus size={20} />
                  <span>إضافة إعفاء</span>
                </button>
              </div>

              {/* Add/Edit Form */}
              {showForm && (
                <div className="bg-white p-6 rounded-xl shadow-md border border-accent/20 animate-in fade-in slide-in-from-top-4">
                  <div className="flex justify-between items-center mb-6">
                    <h3 className="font-bold text-lg text-slate-800">{editingExemptionId ? 'تعديل إعفاء صحي' : 'تسجيل إعفاء صحي جديد'}</h3>
                    <button onClick={() => setShowForm(false)} className="btn btn-ghost text-slate-400 hover:text-slate-600 p-1">
                      <X size={24} />
                    </button>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <div>
                      <label className="block text-sm font-medium text-slate-700 mb-2">نوع الإعفاء</label>
                      <select
                        className="w-full p-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-accent/20 outline-none bg-white"
                        value={exemptionType}
                        onChange={(e) => setExemptionType(e.target.value)}
                      >
                        <option value="">اختر نوع الإعفاء</option>
                        {['إعفاء من حمل السلاح', 'إعفاء من ارتداء الزي النظامي', 'إعفاء من الوقوف المطول', 'إعفاء من العمل الليلي', 'إعفاء من الأنشطة الرياضية', 'إعفاء من إرتداء الرونجارس', 'إعفاء من حلاقة الذقن', 'أخرى'].map(opt => (
                          <option key={opt} value={opt}>{opt}</option>
                        ))}
                      </select>
                      {exemptionType === 'أخرى' && (
                        <input
                          type="text"
                          className="w-full mt-2 p-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-accent/20 outline-none"
                          placeholder="أدخل نوع الإعفاء..."
                          value={customExemptionType}
                          onChange={(e) => setCustomExemptionType(e.target.value)}
                        />
                      )}
                    </div>

                    <div>
                      <label className="block text-sm font-medium text-slate-700 mb-2">مدّة الإعفاء (بالأيام)</label>
                      <input
                        type="number"
                        min="1"
                        className="w-full p-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-accent/20 outline-none"
                        value={duration}
                        onChange={(e) => setDuration(parseInt(e.target.value) || 0)}
                      />
                    </div>

                    <div>
                      <label className="block text-sm font-medium text-slate-700 mb-2">بداية من تاريخ</label>
                      <input
                        type="date"
                        className="w-full p-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-accent/20 outline-none"
                        value={startDate}
                        onChange={(e) => setStartDate(e.target.value)}
                      />
                    </div>

                    <div>
                      <label className="block text-sm font-medium text-slate-700 mb-2">تاريخ النهاية (تلقائي)</label>
                      <input
                        type="date"
                        className="w-full p-2 bg-slate-100 border border-slate-300 rounded-lg text-slate-500 cursor-not-allowed"
                        value={endDate}
                        readOnly
                      />
                    </div>

                    <div className="md:col-span-2">
                       <label className="block text-sm font-medium text-slate-700 mb-2">ملاحظات الطبيب المراقب</label>
                       <textarea
                         className="w-full p-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-accent/20 outline-none h-24 resize-none"
                         placeholder="أدخل ملاحظات الطبيب هنا..."
                         value={doctorNotes}
                         onChange={(e) => setDoctorNotes(e.target.value)}
                       />
                    </div>
                  </div>

                  <div className="mt-6 flex justify-end gap-3">
                    <button
                      onClick={() => setShowForm(false)}
                      className="btn btn-secondary px-4 py-2"
                    >
                      إلغاء
                    </button>
                    <button
                      onClick={handleSave}
                      disabled={!exemptionType || !startDate || duration < 1}
                      className="btn btn-primary px-6 py-2 flex items-center gap-2 shadow-sm disabled:opacity-50 disabled:cursor-not-allowed"
                    >
                      <Save size={20} />
                      <span>حفظ وإرسال للمصادقة</span>
                    </button>
                  </div>
                </div>
              )}

              {/* Exemptions List */}
              <div className="bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden">
                <div className="p-4 border-b border-slate-100 bg-slate-50/50 flex justify-between items-center">
                  <h3 className="font-bold text-slate-800 flex items-center gap-2">
                    <FileText size={18} className="text-accent" />
                    سجل الإعفاءات
                  </h3>
                </div>
                
                {(!selectedEmployee.healthExemptions || selectedEmployee.healthExemptions.length === 0) ? (
                  <div className="p-8 text-center text-slate-500">
                    لا توجد إعفاءات مسجلة لهذا الموظف
                  </div>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full">
                      <thead className="bg-slate-50 text-slate-600 text-sm">
                        <tr>
                          <th className="px-6 py-3 text-right font-semibold">النوع</th>
                          <th className="px-6 py-3 text-right font-semibold">المدة</th>
                          <th className="px-6 py-3 text-right font-semibold">من</th>
                          <th className="px-6 py-3 text-right font-semibold">إلى</th>
                          <th className="px-6 py-3 text-right font-semibold">الحالة</th>
                          <th className="px-6 py-3 text-right font-semibold">ملاحظات</th>
                          <th className="px-6 py-3 text-center font-semibold">إجراءات</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {selectedEmployee.healthExemptions.map((exemption) => (
                          <tr key={exemption.id} className="hover:bg-slate-50/50 transition-colors">
                            <td className="px-6 py-4 font-medium text-slate-800">{exemption.type}</td>
                            <td className="px-6 py-4 text-slate-600">{exemption.duration} يوم</td>
                            <td className="px-6 py-4 text-slate-600">{exemption.startDate}</td>
                            <td className="px-6 py-4 text-slate-600">{exemption.endDate}</td>
                            <td className="px-6 py-4">
                              <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium ${getStatusColor(exemption.status)}`}>
                                {getStatusIcon(exemption.status)}
                                {exemption.status}
                              </span>
                            </td>
                            <td className="px-6 py-4 text-slate-500 text-sm max-w-xs truncate">
                              <div title={exemption.doctorNotes}>{exemption.doctorNotes || '-'}</div>
                              {exemption.approvalReference && (
                                <div className="text-xs text-green-600 font-semibold mt-1">
                                  برقية: {exemption.approvalReference}
                                </div>
                              )}
                              {exemption.rejectionReference && (
                                <div className="text-xs text-red-600 font-semibold mt-1">
                                  برقية الرفض: {exemption.rejectionReference}
                                </div>
                              )}
                              {exemption.administrativeAction && (
                                <div className="text-xs text-slate-600 mt-0.5">
                                  الإجراء: {exemption.administrativeAction}
                                </div>
                              )}
                              {exemption.rejectionReason && (
                                <div className="text-xs text-slate-500 mt-0.5 italic">
                                  السبب: {exemption.rejectionReason}
                                </div>
                              )}
                            </td>
                            <td className="px-6 py-4">
                              <div className="flex justify-center gap-2">
                                {exemption.status === 'في الانتظار' && (
                                  <button
                                    onClick={() => handleOpenDecisionModal(exemption)}
                                    className="btn btn-primary px-3 py-1.5 text-xs flex items-center gap-2"
                                  >
                                    <FileText size={14} />
                                    <span>اتخاذ قرار</span>
                                  </button>
                                )}
                                <button
                                  onClick={() => handleEditExemption(exemption)}
                                  className="btn btn-ghost text-blue-600 p-1.5"
                                  title="تعديل"
                                >
                                  <Edit size={16} />
                                </button>
                                <button
                                  onClick={() => handleDeleteExemption(exemption.id)}
                                  className="btn btn-ghost text-red-600 p-1.5"
                                  title="حذف"
                                >
                                  <Trash2 size={16} />
                                </button>
                              </div>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            </>
          ) : (
            <div className="h-full flex flex-col items-center justify-center text-slate-400 p-12 bg-white rounded-xl border border-dashed border-slate-300">
              <div className="w-16 h-16 bg-slate-50 rounded-full flex items-center justify-center mb-4">
                <Users size={32} className="text-slate-300" />
              </div>
              <p className="text-lg font-medium">اختر موظفاً لعرض وإدارة الإعفاءات</p>
            </div>
          )}
        </div>
      </div>

      <ConfirmModal 
        isOpen={!!deleteId}
        onClose={() => setDeleteId(null)}
        onConfirm={executeDelete}
        title="تأكيد الحذف"
        message="هل أنت متأكد من حذف هذا الإعفاء نهائياً؟ لا يمكن التراجع عن هذه العملية."
        confirmText="حذف"
        cancelText="إلغاء"
        type="danger"
      />

      {/* Approval/Rejection Modal */}
      {resolvingExemption && (
        <div className="fixed inset-0 bg-black/50 z-[60] flex items-center justify-center p-4">
          <div className="bg-white rounded-xl p-6 max-w-md w-full shadow-2xl animate-fade-in border border-slate-200">
            <div className="flex justify-between items-center mb-4">
              <h3 className="text-lg font-bold text-slate-900">قرار الإعفاء</h3>
              <button onClick={() => setResolvingExemption(null)} className="btn btn-ghost text-slate-400 hover:text-slate-600 p-1">
                <X size={20} />
              </button>
            </div>
            
            <div className="space-y-4">
              {/* Decision Type Toggle */}
              <div className="flex bg-slate-100 p-1 rounded-lg">
                <button
                  onClick={() => setDecisionType('approve')}
                  className={`btn flex-1 py-2 text-sm font-bold transition-all ${
                    decisionType === 'approve' 
                      ? 'btn-success shadow-sm' 
                      : 'btn-ghost text-slate-500 hover:text-slate-700'
                  }`}
                >
                  <div className="flex items-center justify-center gap-2">
                    <CheckCircle size={16} />
                    <span>مصادقة</span>
                  </div>
                </button>
                <button
                  onClick={() => setDecisionType('reject')}
                  className={`btn flex-1 py-2 text-sm font-bold transition-all ${
                    decisionType === 'reject' 
                      ? 'btn-danger shadow-sm' 
                      : 'btn-ghost text-slate-500 hover:text-slate-700'
                  }`}
                >
                  <div className="flex items-center justify-center gap-2">
                    <XCircle size={16} />
                    <span>عدم مصادقة</span>
                  </div>
                </button>
              </div>

              {decisionType === 'approve' ? (
                <div className="animate-in fade-in slide-in-from-top-2">
                  <label className="block text-sm font-medium text-slate-700 mb-2">رقم وتاريخ البرقية (إجباري)</label>
                  <input
                    type="text"
                    className="w-full p-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-green-500/20 outline-none"
                    placeholder="مثال: برقية عدد 1234 بتاريخ 2024/01/01"
                    value={approvalReference}
                    onChange={(e) => setApprovalReference(e.target.value)}
                    autoFocus
                  />
                </div>
              ) : (
                <div className="animate-in fade-in slide-in-from-top-2 space-y-3">
                  <div>
                    <label className="block text-sm font-medium text-slate-700 mb-2">رقم وتاريخ برقية الرفض (إجباري)</label>
                    <input
                      type="text"
                      className="w-full p-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-red-500/20 outline-none"
                      placeholder="مثال: برقية عدد... بتاريخ..."
                      value={rejectionReference}
                      onChange={(e) => setRejectionReference(e.target.value)}
                      autoFocus
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-slate-700 mb-2">الإجراء الإداري المتخذ (إجباري)</label>
                    <input
                      type="text"
                      className="w-full p-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-red-500/20 outline-none"
                      placeholder="مثال: إعلام المعني بالأمر..."
                      value={administrativeAction}
                      onChange={(e) => setAdministrativeAction(e.target.value)}
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-slate-700 mb-2">سبب الرفض (اختياري)</label>
                    <textarea
                      className="w-full p-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-red-500/20 outline-none h-20 resize-none"
                      placeholder="أدخل سبب عدم المصادقة..."
                      value={rejectionReason}
                      onChange={(e) => setRejectionReason(e.target.value)}
                    />
                  </div>
                </div>
              )}

              <div className="flex gap-3 pt-2">
                <button
                  onClick={() => setResolvingExemption(null)}
                  className="btn btn-secondary flex-1 py-2 font-bold"
                >
                  إلغاء
                </button>
                <button
                  onClick={handleSaveDecision}
                  disabled={decisionType === 'approve' ? !approvalReference : (!rejectionReference || !administrativeAction)}
                  className={`btn flex-1 py-2 font-bold shadow-md transition-colors disabled:opacity-50 disabled:cursor-not-allowed ${
                    decisionType === 'approve' 
                      ? 'btn-success' 
                      : 'btn-danger'
                  }`}
                >
                  {decisionType === 'approve' ? 'تأكيد المصادقة' : 'تأكيد الرفض'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default HealthExemptionManager;
