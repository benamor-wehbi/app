import React, { useState, useEffect, useRef } from 'react';
import { useLocation } from 'react-router-dom';
import { Employee, Rank, EmployeeStatus, Sanction, Training, Medal, ORGANIZATION_STRUCTURE } from '../types';
import { getEmployees, saveEmployee, deleteEmployee } from '../services/storageService';
import { Search, Plus, Edit, Trash2, Eye, User, FileText, X, Building2, Gavel, GraduationCap, Filter, RotateCcw, Upload, Download, Archive, Camera, Trash, Medal as MedalIcon, Save, ShieldAlert, Calendar, AlertCircle, AlertTriangle, Printer } from 'lucide-react';
import * as XLSX from 'xlsx';
import { useToast } from '../contexts/ToastContext';
import ConfirmModal from './ConfirmModal';

const Input = ({ label, value, onChange, type = "text", disabled = false, required = false, span = "col-span-1" }: any) => (
  <div className={`flex flex-col gap-1 ${span}`}>
    <label className="text-sm font-semibold text-slate-600">{label} {required && '*'}</label>
    <input type={type} value={value || ''} onChange={e => onChange(e.target.value)} disabled={disabled} className="px-3 py-2 rounded-lg border border-slate-300 focus:border-accent outline-none disabled:bg-slate-100" required={required} />
  </div>
);

const Select = ({ label, value, onChange, options, disabled = false, span = "col-span-1" }: any) => (
  <div className={`flex flex-col gap-1 ${span}`}>
    <label className="text-sm font-semibold text-slate-600">{label}</label>
    <select value={value || ''} onChange={e => onChange(e.target.value)} disabled={disabled} className="px-3 py-2 rounded-lg border border-slate-300 bg-white">
      <option value="">-- اختر --</option>
      {options.map((opt: string) => <option key={opt} value={opt}>{opt}</option>)}
    </select>
  </div>
);

const EmployeeManager: React.FC = () => {
  const { toast } = useToast();
  const location = useLocation();
  const [employees, setEmployees] = useState<Employee[]>([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [showFilters, setShowFilters] = useState(false);
  const [filters, setFilters] = useState({ rank: '', status: '', department: '' });
  const [showArchive, setShowArchive] = useState(false);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [currentEmployee, setCurrentEmployee] = useState<Partial<Employee>>({});
  const [viewMode, setViewMode] = useState(false);
  const [activeTab, setActiveTab] = useState<'info' | 'sanctions' | 'training' | 'medals'>('info');
  const [newMedal, setNewMedal] = useState<Partial<Medal>>({});
  
  // Custom Delete Modal State
  const [deleteId, setDeleteId] = useState<string | null>(null);

  const photoInputRef = useRef<HTMLInputElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => { 
      const loadedEmployees = getEmployees();
      setEmployees(loadedEmployees);
      
      // Handle Navigation State
      if (location.state && location.state.employeeId) {
          const emp = loadedEmployees.find(e => e.id === location.state.employeeId);
          if (emp) {
              setCurrentEmployee(JSON.parse(JSON.stringify(emp)));
              setViewMode(true);
              setIsModalOpen(true);
          }
      }
  }, [location.state]);

  const refreshData = () => { setEmployees([...getEmployees()]); };

  const filteredEmployees = employees.filter(emp => {
    const isArchiveStatus = [EmployeeStatus.ATTACHED, EmployeeStatus.TRANSFERRED, EmployeeStatus.RETIRED, EmployeeStatus.ARCHIVED].includes(emp.status);
    if (showArchive && !isArchiveStatus) return false;
    if (!showArchive && isArchiveStatus) return false;
    const matchesSearch = emp.name.includes(searchTerm) || emp.matricule.includes(searchTerm);
    const matchesRank = filters.rank ? emp.rank === filters.rank : true;
    const matchesStatus = filters.status ? emp.status === filters.status : true;
    return matchesSearch && matchesRank && matchesStatus;
  });

  const confirmDelete = (e: React.MouseEvent, id: string) => {
    e.preventDefault();
    e.stopPropagation();
    setDeleteId(id);
  };

  const executeDelete = () => {
    if (deleteId) {
      deleteEmployee(deleteId);
      setDeleteId(null);
      refreshData();
      toast.success("تم حذف الموظف بنجاح");
    }
  };

  const openEdit = (e: React.MouseEvent, emp: Employee) => {
    e.stopPropagation();
    setCurrentEmployee(JSON.parse(JSON.stringify(emp)));
    setViewMode(false);
    setIsModalOpen(true);
  };

  const openView = (e: React.MouseEvent, emp: Employee) => {
    e.stopPropagation();
    setCurrentEmployee(JSON.parse(JSON.stringify(emp)));
    setViewMode(true);
    setIsModalOpen(true);
  };

  const openNew = () => {
    setCurrentEmployee({ 
      status: EmployeeStatus.ACTIVE, 
      unitCategory: ORGANIZATION_STRUCTURE.SERVICES_COMPANIES.name, 
      department: ORGANIZATION_STRUCTURE.SERVICES_COMPANIES.sections[0], 
      leaves: [], sanctions: [], trainings: [], medals: [],
      healthExemptions: [],
      securityUnit: ''
    });
    setViewMode(false);
    setIsModalOpen(true);
  };

  const handlePhotoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      if (file.size > 1024 * 1024 * 2) {
        toast.error("حجم الصورة كبير جداً. الرجاء اختيار صورة أقل من 2 ميغابايت.");
        return;
      }
      const reader = new FileReader();
      reader.onloadend = () => {
        setCurrentEmployee(prev => ({ ...prev, photoUrl: reader.result as string }));
      };
      reader.readAsDataURL(file);
    }
  };

  const removePhoto = () => {
    setCurrentEmployee(prev => ({ ...prev, photoUrl: undefined }));
    if (photoInputRef.current) photoInputRef.current.value = '';
  };

  const handleSubmit = (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    
    if (!currentEmployee.name || !currentEmployee.matricule) {
      toast.error("الرجاء تعمئة البيانات الأساسية (الاسم ورقم الطوق)");
      setActiveTab('info');
      return;
    }

    saveEmployee({ 
      ...currentEmployee, 
      id: currentEmployee.id || Date.now().toString(), 
      leaves: currentEmployee.leaves || [], 
      sanctions: currentEmployee.sanctions || [], 
      trainings: currentEmployee.trainings || [],
      medals: currentEmployee.medals || [],
      healthExemptions: currentEmployee.healthExemptions || []
    } as Employee);
    setIsModalOpen(false);
    refreshData();
    toast.success(currentEmployee.id ? "تم تحديث بيانات الموظف بنجاح" : "تم إضافة الموظف بنجاح");
  };

  // --- Import/Export Logic ---
  const downloadTemplate = () => {
    const ws = XLSX.utils.json_to_sheet([{
      matricule: '12345', name: 'الاسم واللقب', rank: 'نقيب', status: 'مباشر', 
      unitCategory: 'سرايا الخدمات', department: 'السريّة الأولى', 
      joinDate: '2020-01-01', cnrps: '123456', cin: '09876543', cooperativeNumber: '55555', weaponType: '', weaponSerialNumber: ''
    }]);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, "نموذج الموظفين");
    XLSX.writeFile(wb, "نموذج_استيراد_الموظفين.xlsx");
  };

  const handleExcelImport = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (evt) => {
      const bstr = evt.target?.result;
      const wb = XLSX.read(bstr, {type: 'binary'});
      const wsname = wb.SheetNames[0];
      const ws = wb.Sheets[wsname];
      const data = XLSX.utils.sheet_to_json(ws) as any[];
      
      let importedCount = 0;
      data.forEach((row: any) => {
        if(row.name && row.matricule) {
          const newEmp: Employee = {
            id: Date.now().toString() + Math.random().toString(36).substr(2, 5),
            matricule: row.matricule?.toString() || '',
            name: row.name,
            rank: row.rank || Rank.STAFF_SERGEANT,
            status: row.status || EmployeeStatus.ACTIVE,
            unitCategory: row.unitCategory || '',
            department: row.department || '',
            joinDate: row.joinDate || new Date().toISOString().split('T')[0],
            lastPromotionDate: row.lastPromotionDate || new Date().toISOString().split('T')[0],
            cnrps: row.cnrps?.toString() || '',
            cin: row.cin?.toString() || '',
            cooperativeNumber: row.cooperativeNumber?.toString() || '',
            weaponType: row.weaponType || '',
            weaponSerialNumber: row.weaponSerialNumber?.toString() || '',
            birthDate: '', birthPlace: '', maritalStatus: 'أعزب', address: '', phone1: '',
            leaves: [], sanctions: [], trainings: [], medals: [], healthExemptions: []
          };
          saveEmployee(newEmp);
          importedCount++;
        }
      });
      toast.success(`تم استيراد ${importedCount} موظف بنجاح.`);
      refreshData();
    };
    reader.readAsBinaryString(file);
  };

  const backupData = () => {
    const dataStr = "data:text/json;charset=utf-8," + encodeURIComponent(JSON.stringify(employees));
    const downloadAnchorNode = document.createElement('a');
    downloadAnchorNode.setAttribute("href", dataStr);
    downloadAnchorNode.setAttribute("download", "نسخة_احتياطية_hr_system.json");
    document.body.appendChild(downloadAnchorNode);
    downloadAnchorNode.click();
    downloadAnchorNode.remove();
  };

  // --- Medal Handlers ---
  const addMedal = () => {
    if(!newMedal.type || !newMedal.date) return;
    const medal: Medal = {
      id: Date.now().toString(),
      type: newMedal.type as any,
      date: newMedal.date!,
      notes: newMedal.notes
    };
    const updatedMedals = [medal, ...(currentEmployee.medals || [])];
    setCurrentEmployee({...currentEmployee, medals: updatedMedals});
    setNewMedal({});
  };

  const removeMedal = (id: string) => {
    const updatedMedals = (currentEmployee.medals || []).filter(m => m.id !== id);
    setCurrentEmployee({...currentEmployee, medals: updatedMedals});
  };

  // Helper to check pending status
  const hasPendingRequests = (emp: Employee) => {
    return emp.leaves.some(l => l.decisionStatus === 'في الانتظار');
  };

  // Helper for Unit/Dept Options
  const getUnitOptions = () => Object.values(ORGANIZATION_STRUCTURE).map(u => u.name);
  
  const getDepartmentOptions = () => {
    if (!currentEmployee.unitCategory) return [];
    const unit = Object.values(ORGANIZATION_STRUCTURE).find(u => u.name === currentEmployee.unitCategory);
    return unit ? unit.sections : [];
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col xl:flex-row justify-between items-center gap-4 bg-white p-4 rounded-xl shadow-sm">
        <div className="relative flex-1 w-full xl:max-w-md">
          <Search className="absolute right-3 top-2.5 text-slate-400" size={20} />
          <input type="text" placeholder="بحث بالاسم أو رقم الطوق..." className="w-full pr-10 pl-4 py-2 bg-slate-50 border border-slate-200 rounded-lg outline-none focus:ring-2 focus:ring-accent" value={searchTerm} onChange={e => setSearchTerm(e.target.value)} />
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {/* Data Tools */}
          <div className="flex gap-2 border-l pl-2 ml-2">
            <button onClick={backupData} className="btn btn-secondary p-2" title="نسخة احتياطية"><Save size={18}/></button>
            <button onClick={() => fileInputRef.current?.click()} className="btn btn-secondary p-2" title="استيراد من Excel"><Upload size={18}/></button>
            <button onClick={downloadTemplate} className="btn btn-secondary p-2" title="تحميل نموذج Excel"><Download size={18}/></button>
            <input type="file" ref={fileInputRef} onChange={handleExcelImport} accept=".xlsx, .xls" className="hidden" />
          </div>
          
          <button onClick={() => setShowArchive(!showArchive)} className={`btn ${showArchive ? 'bg-slate-800 text-white border-slate-800 hover:bg-slate-900' : 'btn-secondary'}`}>
            <Archive size={18} /> {showArchive ? 'عرض المباشرين' : 'عرض الأرشيف'}
          </button>
          <button onClick={openNew} className="btn btn-primary">
            <Plus size={18} /> إضافة موظف جديد
          </button>
        </div>
      </div>

      <div className="bg-white rounded-xl shadow-sm border border-slate-100 overflow-hidden">
        <table className="w-full text-right">
          <thead className="bg-slate-50 text-slate-600 text-sm font-bold">
            <tr>
              <th className="px-6 py-4">الموظف</th>
              <th className="px-6 py-4">الرتبة</th>
              <th className="px-6 py-4">رقم الطوق</th>
              <th className="px-6 py-4">القسم / المنظومة</th>
              <th className="px-6 py-4">الحالة الإدارية</th>
              <th className="px-6 py-4 text-center">إجراءات</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {filteredEmployees.map(emp => {
              const pending = hasPendingRequests(emp);
              return (
              <tr key={emp.id} className={`hover:bg-slate-50 transition-colors group ${pending ? 'bg-orange-50' : ''}`}>
                <td className="px-6 py-4">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-full bg-slate-100 border border-slate-200 overflow-hidden flex-shrink-0 flex items-center justify-center relative">
                      {emp.photoUrl ? (
                        <img src={emp.photoUrl} alt="" className="w-full h-full object-cover" />
                      ) : (
                        <User size={20} className="text-slate-400" />
                      )}
                      {pending && (
                        <div className="absolute -top-1 -right-1 bg-red-500 rounded-full p-0.5 border-2 border-white animate-pulse" title="يوجد طلب في الانتظار">
                           <div className="w-2 h-2 bg-white rounded-full"></div>
                        </div>
                      )}
                    </div>
                    <div>
                      <p className="font-bold text-slate-900 flex items-center gap-2">
                         {emp.name}
                         {pending && <span className="text-[10px] bg-red-100 text-red-600 px-2 py-0.5 rounded-full border border-red-200">مطلوب مصادقة</span>}
                      </p>
                      <p className="text-xs text-slate-500">{emp.cin || '---'}</p>
                    </div>
                  </div>
                </td>
                <td className="px-6 py-4 text-slate-700">{emp.rank}</td>
                <td className="px-6 py-4 font-mono text-slate-600">{emp.matricule}</td>
                <td className="px-6 py-4 text-slate-600 text-sm">{emp.department}</td>
                <td className="px-6 py-4">
                  <span className={`px-2 py-1 rounded-full text-[10px] font-bold ${emp.status === EmployeeStatus.ACTIVE ? 'bg-green-100 text-green-700' : 'bg-slate-100 text-slate-600'}`}>
                    {emp.status}
                  </span>
                </td>
                <td className="px-6 py-4">
                  <div className="flex justify-center gap-2 opacity-100 sm:opacity-0 group-hover:opacity-100 transition-opacity">
                   <button onClick={(e) => openView(e, emp)} className="btn btn-ghost text-blue-600 p-2" title="تفاصيل"><Eye size={18}/></button>
                   <button onClick={(e) => openEdit(e, emp)} className="btn btn-ghost text-green-600 p-2" title="تعديل"><Edit size={18}/></button>
                   <button onClick={(e) => confirmDelete(e, emp.id)} className="btn btn-ghost text-red-600 p-2" title="حذف"><Trash2 size={18}/></button>
                  </div>
                </td>
              </tr>
            )})}
            {filteredEmployees.length === 0 && (
              <tr>
                <td colSpan={6} className="px-6 py-12 text-center text-slate-400">لا توجد بيانات مطابقة للبحث</td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      <ConfirmModal 
        isOpen={!!deleteId}
        onClose={() => setDeleteId(null)}
        onConfirm={executeDelete}
        title="تأكيد الحذف"
        message="هل أنت متأكد من حذف هذا الموظف نهائياً؟ لا يمكن التراجع عن هذه العملية."
        confirmText="حذف"
        cancelText="إلغاء"
        type="danger"
      />

      {isModalOpen && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50 flex items-center justify-center p-4 animate-fade-in">
          <div className="bg-white w-full max-w-4xl rounded-2xl h-[90vh] flex flex-col shadow-2xl overflow-hidden">
            <div className="p-6 border-b flex justify-between items-center flex-shrink-0 no-print">
              <h2 className="text-xl font-bold flex items-center gap-2">
                <User className="text-accent" />
                {viewMode ? 'بطاقة إرشادات الموظف' : (currentEmployee.id ? 'تحيين بيانات الموظف' : 'إضافة موظف جديد')}
              </h2>
              <div className="flex items-center gap-2">
                {viewMode && (
                  <button onClick={() => window.print()} className="btn btn-ghost rounded-full p-2" title="طباعة">
                    <Printer size={20} />
                  </button>
                )}
                <button onClick={() => setIsModalOpen(false)} className="btn btn-ghost rounded-full p-2"><X size={24}/></button>
              </div>
            </div>
            
            {/* Printable Content */}
            <div className="hidden print-only p-8">
               <div className="text-center mb-8 border-b-2 border-black pb-4">
                  <h1 className="text-2xl font-bold mb-2">الجمهورية التونسية</h1>
                  <h2 className="text-xl font-bold mb-2">وزارة الداخلية</h2>
                  <h3 className="text-lg font-bold">بطاقة إرشادات موظف</h3>
               </div>
               
               <div className="flex gap-6 mb-8">
                  <div className="w-32 h-32 border border-black flex items-center justify-center overflow-hidden">
                     {currentEmployee.photoUrl ? <img src={currentEmployee.photoUrl} className="w-full h-full object-cover" /> : <User size={48}/>}
                  </div>
                  <div className="flex-1 grid grid-cols-2 gap-4 text-sm">
                     <div><span className="font-bold">الاسم واللقب:</span> {currentEmployee.name}</div>
                     <div><span className="font-bold">رقم الطوق:</span> {currentEmployee.matricule}</div>
                     <div><span className="font-bold">الرتبة:</span> {currentEmployee.rank}</div>
                     <div><span className="font-bold">القسم:</span> {currentEmployee.department}</div>
                     <div><span className="font-bold">تاريخ الإنتداب:</span> {currentEmployee.joinDate}</div>
                     <div><span className="font-bold">رقم ب.ت.و:</span> {currentEmployee.cin}</div>
                     <div><span className="font-bold">المعرف الوحيد:</span> {currentEmployee.cnrps}</div>
                     <div><span className="font-bold">العنوان:</span> {currentEmployee.address}</div>
                  </div>
               </div>

               <div className="mb-6">
                  <h3 className="font-bold text-lg border-b border-black mb-2">المسار المهني</h3>
                  <div className="grid grid-cols-2 gap-4 text-sm">
                     <div><span className="font-bold">تاريخ آخر تدرج:</span> {currentEmployee.lastPromotionDate}</div>
                     <div><span className="font-bold">الحالة الإدارية:</span> {currentEmployee.status}</div>
                     {currentEmployee.status !== EmployeeStatus.ACTIVE && (
                        <div className="col-span-2"><span className="font-bold text-red-600">تفاصيل الحالة:</span> {currentEmployee.statusChangeReference} بتاريخ {currentEmployee.statusChangeDate}</div>
                     )}
                  </div>
               </div>

               <div className="mb-6">
                  <h3 className="font-bold text-lg border-b border-black mb-2">العقوبات والتأديب</h3>
                  {currentEmployee.sanctions && currentEmployee.sanctions.length > 0 ? (
                    <table className="w-full text-sm border border-black text-center border-collapse">
                       <thead><tr className="bg-gray-100"><th className="border border-black p-1">النوع</th><th className="border border-black p-1">التاريخ</th><th className="border border-black p-1">السبب</th></tr></thead>
                       <tbody>
                          {currentEmployee.sanctions.map(s => <tr key={s.id}><td className="border border-black p-1">{s.type}</td><td className="border border-black p-1">{s.date}</td><td className="border border-black p-1">{s.reason}</td></tr>)}
                       </tbody>
                    </table>
                  ) : <p className="text-sm">لا توجد عقوبات مسجلة.</p>}
               </div>

               <div className="mb-6">
                  <h3 className="font-bold text-lg border-b border-black mb-2">الأوسمة والتشريفات</h3>
                  {((currentEmployee.medals && currentEmployee.medals.length > 0) || currentEmployee.medal2ndClassDate || currentEmployee.medal1stClassDate) ? (
                    <ul className="list-disc list-inside text-sm">
                       {currentEmployee.medal2ndClassDate && <li>وسام الشرف (صنف 2) بتاريخ {currentEmployee.medal2ndClassDate}</li>}
                       {currentEmployee.medal1stClassDate && <li>وسام الشرف (صنف 1) بتاريخ {currentEmployee.medal1stClassDate}</li>}
                       {currentEmployee.medals?.map(m => <li key={m.id}>{m.type} بتاريخ {m.date}</li>)}
                    </ul>
                  ) : <p className="text-sm">لا توجد أوسمة مسجلة.</p>}
               </div>
            </div>

            {/* Tabs */}
            <div className="flex border-b border-slate-100 px-6 flex-shrink-0 overflow-x-auto no-print">
              <button onClick={() => setActiveTab('info')} className={`px-4 py-3 font-medium text-sm border-b-2 transition-colors flex items-center gap-2 whitespace-nowrap ${activeTab === 'info' ? 'border-accent text-accent' : 'border-transparent text-slate-500'}`}><FileText size={16} /> البيانات الشخصية</button>
              <button onClick={() => setActiveTab('sanctions')} className={`px-4 py-3 font-medium text-sm border-b-2 transition-colors flex items-center gap-2 whitespace-nowrap ${activeTab === 'sanctions' ? 'border-red-500 text-red-600' : 'border-transparent text-slate-500'}`}><Gavel size={16} /> العقوبات</button>
              <button onClick={() => setActiveTab('training')} className={`px-4 py-3 font-medium text-sm border-b-2 transition-colors flex items-center gap-2 whitespace-nowrap ${activeTab === 'training' ? 'border-blue-500 text-blue-600' : 'border-transparent text-slate-500'}`}><GraduationCap size={16} /> التكوين</button>
              <button onClick={() => setActiveTab('medals')} className={`px-4 py-3 font-medium text-sm border-b-2 transition-colors flex items-center gap-2 whitespace-nowrap ${activeTab === 'medals' ? 'border-yellow-500 text-yellow-600' : 'border-transparent text-slate-500'}`}><MedalIcon size={16} /> الأوسمة</button>
            </div>

            <div className="flex-1 p-8 overflow-y-auto">
              {activeTab === 'info' && (
                <div className="flex flex-col md:flex-row gap-8 mb-8">
                  <div className="flex flex-col items-center gap-4 flex-shrink-0">
                    <div className="w-40 h-40 rounded-2xl bg-slate-50 border-2 border-dashed border-slate-300 flex items-center justify-center overflow-hidden relative group">
                      {currentEmployee.photoUrl ? (
                        <>
                          <img src={currentEmployee.photoUrl} alt="Employee" className="w-full h-full object-cover" />
                          {!viewMode && (
                            <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center gap-2">
                              <button onClick={() => photoInputRef.current?.click()} className="btn bg-white text-blue-600 hover:bg-blue-50 rounded-full p-2 shadow-lg hover:scale-110 transition-transform"><Camera size={18}/></button>
                              <button onClick={removePhoto} className="btn bg-white text-red-600 hover:bg-red-50 rounded-full p-2 shadow-lg hover:scale-110 transition-transform"><Trash size={18}/></button>
                            </div>
                          )}
                        </>
                      ) : (
                        <div className="flex flex-col items-center gap-2 text-slate-400">
                          <User size={48} strokeWidth={1} />
                          {!viewMode && <span className="text-xs">لا توجد صورة</span>}
                        </div>
                      )}
                    </div>
                    {!viewMode && <button type="button" onClick={() => photoInputRef.current?.click()} className="flex items-center gap-2 text-sm font-bold text-accent hover:text-sky-700 transition-colors"><Camera size={16} />{currentEmployee.photoUrl ? 'تغيير الصورة' : 'تحميل صورة'}</button>}
                    <input type="file" ref={photoInputRef} onChange={handlePhotoUpload} accept="image/*" className="hidden" />
                  </div>

                  <div className="flex-1 grid grid-cols-1 md:grid-cols-2 gap-6 h-fit">
                    <Input label="الاسم واللقب" value={currentEmployee.name} onChange={(v:any)=>setCurrentEmployee({...currentEmployee, name:v})} disabled={viewMode} required />
                    <Input label="رقم الطوق" value={currentEmployee.matricule} onChange={(v:any)=>setCurrentEmployee({...currentEmployee, matricule:v})} disabled={viewMode} required />
                    
                    <Select label="الوحدة" value={currentEmployee.unitCategory} onChange={(v:any)=>setCurrentEmployee({...currentEmployee, unitCategory:v, department: ''})} options={getUnitOptions()} disabled={viewMode} />
                    <Select label="القسم / المنظومة" value={currentEmployee.department} onChange={(v:any)=>setCurrentEmployee({...currentEmployee, department:v})} options={getDepartmentOptions()} disabled={viewMode || !currentEmployee.unitCategory} />
                    
                    <Select label="الرتبة" value={currentEmployee.rank} onChange={(v:any)=>setCurrentEmployee({...currentEmployee, rank:v})} options={Object.values(Rank)} disabled={viewMode} />
                    <Select label="الحالة الإدارية" value={currentEmployee.status} onChange={(v:any)=>setCurrentEmployee({...currentEmployee, status:v})} options={Object.values(EmployeeStatus)} disabled={viewMode} />
                    
                    {/* Security Unit (Only if Transferred or Attached) */}
                    {(currentEmployee.status === EmployeeStatus.TRANSFERRED || currentEmployee.status === EmployeeStatus.ATTACHED) && (
                      <Input label="الوحدة الأمنية" value={currentEmployee.securityUnit} onChange={(v:any)=>setCurrentEmployee({...currentEmployee, securityUnit:v})} disabled={viewMode} required />
                    )}

                    {/* Status Change Details (Only if Not Active) */}
                    {currentEmployee.status !== EmployeeStatus.ACTIVE && (
                      <div className="col-span-1 md:col-span-2 bg-orange-50 p-4 rounded-lg border border-orange-200 grid grid-cols-1 md:grid-cols-3 gap-4">
                         <div className="col-span-3 text-orange-800 font-bold text-sm flex items-center gap-2"><AlertCircle size={16}/> تفاصيل تغيير الحالة (من مباشر إلى {currentEmployee.status})</div>
                         <Input type="date" label="بداية من تاريخ" value={currentEmployee.statusChangeDate} onChange={(v:any)=>setCurrentEmployee({...currentEmployee, statusChangeDate:v})} disabled={viewMode} required />
                         <Input label="المرجع (برقية/مذكرة)" value={currentEmployee.statusChangeReference} onChange={(v:any)=>setCurrentEmployee({...currentEmployee, statusChangeReference:v})} disabled={viewMode} required />
                         <Input type="date" label="تاريخ المرجع" value={currentEmployee.statusChangeReferenceDate} onChange={(v:any)=>setCurrentEmployee({...currentEmployee, statusChangeReferenceDate:v})} disabled={viewMode} required />
                      </div>
                    )}

                    <div className="col-span-1 md:col-span-2 grid grid-cols-1 md:grid-cols-3 gap-6 pt-4 border-t border-slate-100">
                      <Input label="رقم ب.ت.و" value={currentEmployee.cin} onChange={(v:any)=>setCurrentEmployee({...currentEmployee, cin:v})} disabled={viewMode} />
                      <Input type="date" label="تاريخ الولادة" value={currentEmployee.birthDate} onChange={(v:any)=>setCurrentEmployee({...currentEmployee, birthDate:v})} disabled={viewMode} />
                      <Input label="مكان الولادة" value={currentEmployee.birthPlace} onChange={(v:any)=>setCurrentEmployee({...currentEmployee, birthPlace:v})} disabled={viewMode} />
                      <Input label="الهاتف" value={currentEmployee.phone1} onChange={(v:any)=>setCurrentEmployee({...currentEmployee, phone1:v})} disabled={viewMode} />
                      <Input label="المعرف الوحيد (CNRPS)" value={currentEmployee.cnrps} onChange={(v:any)=>setCurrentEmployee({...currentEmployee, cnrps:v})} disabled={viewMode} />
                      <Input label="رقم التعاونية" value={currentEmployee.cooperativeNumber} onChange={(v:any)=>setCurrentEmployee({...currentEmployee, cooperativeNumber:v})} disabled={viewMode} />
                      
                      <div className="col-span-1 md:col-span-3 grid grid-cols-1 md:grid-cols-2 gap-6 pt-2">
                        <Input label="نوع السلاح الفردي" value={currentEmployee.weaponType} onChange={(v:any)=>setCurrentEmployee({...currentEmployee, weaponType:v})} disabled={viewMode} />
                        <Input label="رقم السلاح التسلسلي" value={currentEmployee.weaponSerialNumber} onChange={(v:any)=>setCurrentEmployee({...currentEmployee, weaponSerialNumber:v})} disabled={viewMode} />
                      </div>

                      <div className="col-span-1 md:col-span-3 grid grid-cols-1 md:grid-cols-3 gap-6 pt-2 border-t border-slate-100">
                         <Select label="الحالة العائلية" value={currentEmployee.maritalStatus} onChange={(v:any)=>setCurrentEmployee({...currentEmployee, maritalStatus:v})} options={['أعزب', 'متزوج', 'مطلق', 'أرمل']} disabled={viewMode} />
                         <Input type="date" label="تاريخ الإنتداب" value={currentEmployee.joinDate} onChange={(v:any)=>setCurrentEmployee({...currentEmployee, joinDate:v})} disabled={viewMode} />
                         <Input type="date" label="تاريخ آخر تدرج بالرتبة" value={currentEmployee.lastPromotionDate} onChange={(v:any)=>setCurrentEmployee({...currentEmployee, lastPromotionDate:v})} disabled={viewMode} />
                      </div>
                      
                      <Input label="العنوان الشخصي" value={currentEmployee.address} onChange={(v:any)=>setCurrentEmployee({...currentEmployee, address:v})} disabled={viewMode} span="col-span-2" />
                      
                      {/* New Fields */}
                      <Input label="الولاية" value={currentEmployee.governorate} onChange={(v:any)=>setCurrentEmployee({...currentEmployee, governorate:v})} disabled={viewMode} />
                      <Input label="مركز شرطة / حرس مرجع النظر (إسم المركز)" value={currentEmployee.policeStation} onChange={(v:any)=>setCurrentEmployee({...currentEmployee, policeStation:v})} disabled={viewMode} span="col-span-2" />
                    </div>
                  </div>
                </div>
              )}

              {/* Other tabs content (Sanctions, Training) simplified for display, assuming full impl in main components, but here we show read-only or basic add */}
              {activeTab === 'sanctions' && (
                  <div>
                      <table className="w-full text-right border-collapse">
                          <thead className="bg-slate-100"><tr className="text-sm"><th className="p-3">النوع</th><th className="p-3">التاريخ</th><th className="p-3">السبب</th><th className="p-3">المدة</th></tr></thead>
                          <tbody>
                              {currentEmployee.sanctions?.map(s => <tr key={s.id} className="border-b"><td className="p-3 text-red-600 font-bold">{s.type}</td><td className="p-3">{s.date}</td><td className="p-3">{s.reason}</td><td className="p-3">{s.duration}</td></tr>)}
                          </tbody>
                      </table>
                      {!viewMode && <p className="text-sm text-slate-500 mt-4">* للإضافة والتعديل، يرجى استخدام صفحة "العقوبات والتأديب".</p>}
                  </div>
              )}

              {activeTab === 'training' && (
                  <div>
                     <table className="w-full text-right border-collapse">
                          <thead className="bg-slate-100"><tr className="text-sm"><th className="p-3">النوع</th><th className="p-3">المركز</th><th className="p-3">التاريخ</th><th className="p-3">النتيجة</th></tr></thead>
                          <tbody>
                              {currentEmployee.trainings?.map(t => <tr key={t.id} className="border-b"><td className="p-3 font-bold">{t.type}</td><td className="p-3">{t.center}</td><td className="p-3">{t.startDate}</td><td className="p-3">{t.result}</td></tr>)}
                          </tbody>
                      </table>
                      {!viewMode && <p className="text-sm text-slate-500 mt-4">* للإضافة والتعديل، يرجى استخدام صفحة "التكوين والرسكلة".</p>}
                  </div>
              )}

              {activeTab === 'medals' && (
                <div className="space-y-6">
                   <div className="grid grid-cols-1 md:grid-cols-2 gap-6 bg-yellow-50 p-4 rounded-xl border border-yellow-200 mb-6">
                      <div className="flex flex-col gap-1">
                        <label className="text-sm font-bold text-yellow-800 flex items-center gap-2"><MedalIcon size={16}/> تاريخ وسام الشرف (صنف 2)</label>
                        <input 
                           type="date" 
                           value={currentEmployee.medal2ndClassDate || ''} 
                           onChange={(e) => setCurrentEmployee({...currentEmployee, medal2ndClassDate: e.target.value})} 
                           className="border border-yellow-300 rounded-lg p-2 focus:ring-2 focus:ring-yellow-500 outline-none"
                           disabled={viewMode}
                        />
                        <p className="text-[10px] text-slate-500">* اتركه فارغاً إذا لم يتحصل عليه بعد</p>
                      </div>
                      <div className="flex flex-col gap-1">
                        <label className="text-sm font-bold text-yellow-800 flex items-center gap-2"><MedalIcon size={16}/> تاريخ وسام الشرف (صنف 1)</label>
                        <input 
                           type="date" 
                           value={currentEmployee.medal1stClassDate || ''} 
                           onChange={(e) => setCurrentEmployee({...currentEmployee, medal1stClassDate: e.target.value})} 
                           className="border border-yellow-300 rounded-lg p-2 focus:ring-2 focus:ring-yellow-500 outline-none"
                           disabled={viewMode}
                        />
                        <p className="text-[10px] text-slate-500">* اتركه فارغاً إذا لم يتحصل عليه بعد</p>
                      </div>
                   </div>

                   {!viewMode && (
                    <div className="bg-slate-50 p-4 rounded-lg border border-slate-200">
                      <h4 className="font-bold text-sm mb-3 text-slate-700">أوسمة وتشريفات أخرى</h4>
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-3 mb-3">
                         <Select label="نوع الوسام" value={newMedal.type} onChange={(v: any) => setNewMedal({...newMedal, type: v})} options={['أخرى']} />
                         <Input type="date" label="تاريخ الإسناد" value={newMedal.date} onChange={(v: any) => setNewMedal({...newMedal, date: v})} />
                      </div>
                      <Input label="ملاحظات / اسم الوسام" value={newMedal.notes} onChange={(v: any) => setNewMedal({...newMedal, notes: v})} />
                      <button onClick={addMedal} className="btn btn-primary mt-3 w-full md:w-auto">
                        <Plus size={16} /> إضافة للقائمة
                      </button>
                    </div>
                  )}

                  <table className="w-full text-right border-collapse">
                    <thead className="bg-slate-100 text-slate-600 text-sm">
                      <tr>
                        <th className="p-3">نوع الوسام</th>
                        <th className="p-3">تاريخ الإسناد</th>
                        <th className="p-3">ملاحظات</th>
                        {!viewMode && <th className="p-3">حذف</th>}
                      </tr>
                    </thead>
                    <tbody>
                      {/* Display Main Medals if dates exist */}
                      {currentEmployee.medal2ndClassDate && (
                         <tr className="bg-yellow-50 border-b border-yellow-100">
                            <td className="p-3 font-bold text-yellow-800 flex items-center gap-2"><MedalIcon size={14}/> وسام الشرف (صنف 2)</td>
                            <td className="p-3 font-mono font-bold">{currentEmployee.medal2ndClassDate}</td>
                            <td className="p-3 text-xs">إسناد رسمي</td>
                            {!viewMode && <td className="p-3 text-center">-</td>}
                         </tr>
                      )}
                      {currentEmployee.medal1stClassDate && (
                         <tr className="bg-yellow-50 border-b border-yellow-100">
                            <td className="p-3 font-bold text-yellow-800 flex items-center gap-2"><MedalIcon size={14}/> وسام الشرف (صنف 1)</td>
                            <td className="p-3 font-mono font-bold">{currentEmployee.medal1stClassDate}</td>
                            <td className="p-3 text-xs">إسناد رسمي</td>
                            {!viewMode && <td className="p-3 text-center">-</td>}
                         </tr>
                      )}

                      {/* Other Medals */}
                      {currentEmployee.medals?.map(m => (
                        <tr key={m.id} className="border-b border-slate-100">
                          <td className="p-3 font-bold text-slate-700">{m.type === 'أخرى' ? 'وسام آخر' : m.type}</td>
                          <td className="p-3">{m.date}</td>
                          <td className="p-3">{m.notes}</td>
                          {!viewMode && (
                            <td className="p-3">
                              <button onClick={() => removeMedal(m.id)} className="btn btn-ghost text-red-500 hover:text-red-700 p-1"><Trash2 size={16}/></button>
                            </td>
                          )}
                        </tr>
                      ))}
                      
                    </tbody>
                  </table>
                </div>
              )}
            </div>

            {!viewMode && (
              <div className="p-6 bg-slate-50 border-t flex justify-end gap-3 flex-shrink-0">
                <button type="button" onClick={() => setIsModalOpen(false)} className="btn btn-secondary px-8">إلغاء</button>
                <button type="button" onClick={handleSubmit} className="btn btn-primary px-8 shadow-lg">حفظ البيانات</button>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};

export default EmployeeManager;
