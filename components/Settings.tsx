import React, { useRef } from 'react';
import { Download, Upload, Database, AlertTriangle, CheckCircle2 } from 'lucide-react';
import { useToast } from '../contexts/ToastContext';
import { getEmployees } from '../services/storageService';

const Settings: React.FC = () => {
  const { showToast } = useToast();
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleExport = () => {
    try {
      const data = getEmployees();
      const dataStr = JSON.stringify(data, null, 2);
      const blob = new Blob([dataStr], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      
      const link = document.createElement('a');
      link.href = url;
      link.download = `hr_backup_${new Date().toISOString().split('T')[0]}.json`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(url);
      
      showToast('تم تصدير البيانات بنجاح', 'success');
    } catch (error) {
      console.error('Export error:', error);
      showToast('حدث خطأ أثناء تصدير البيانات', 'error');
    }
  };

  const handleImport = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (e) => {
      try {
        const content = e.target?.result as string;
        const parsedData = JSON.parse(content);
        
        if (!Array.isArray(parsedData)) {
          throw new Error('Invalid data format');
        }

        // Basic validation
        const isValid = parsedData.every(emp => emp.id && emp.matricule && emp.name);
        if (!isValid) {
          throw new Error('Invalid employee data structure');
        }

        localStorage.setItem('hr_sys_employees', JSON.stringify(parsedData));
        showToast('تم استيراد البيانات بنجاح', 'success');
        
        // Reload to apply changes
        setTimeout(() => {
          window.location.reload();
        }, 1500);
      } catch (error) {
        console.error('Import error:', error);
        showToast('ملف غير صالح أو تالف', 'error');
      }
    };
    reader.readAsText(file);
    
    // Reset input
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  return (
    <div className="space-y-6">
      <div className="bg-white p-6 rounded-xl shadow-sm border border-slate-200">
        <div className="flex items-center gap-3 mb-6">
          <div className="p-3 bg-blue-100 text-blue-600 rounded-lg">
            <Database size={24} />
          </div>
          <div>
            <h2 className="text-xl font-bold text-slate-800">إدارة البيانات (النسخ الاحتياطي)</h2>
            <p className="text-sm text-slate-500">بما أن التطبيق يعمل بدون إنترنت، يتم حفظ البيانات في متصفحك. يرجى أخذ نسخ احتياطية بانتظام.</p>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {/* Export Section */}
          <div className="p-6 border border-slate-200 rounded-xl bg-slate-50 flex flex-col items-center text-center">
            <div className="w-16 h-16 bg-blue-100 text-blue-600 rounded-full flex items-center justify-center mb-4">
              <Download size={32} />
            </div>
            <h3 className="text-lg font-bold text-slate-800 mb-2">تصدير البيانات</h3>
            <p className="text-sm text-slate-600 mb-6">
              قم بتحميل نسخة احتياطية من جميع بيانات الموظفين، العطل، والعقوبات إلى جهازك.
            </p>
            <button
              onClick={handleExport}
              className="btn btn-primary w-full mt-auto"
            >
              <Download size={20} />
              <span>تحميل نسخة احتياطية</span>
            </button>
          </div>

          {/* Import Section */}
          <div className="p-6 border border-slate-200 rounded-xl bg-slate-50 flex flex-col items-center text-center">
            <div className="w-16 h-16 bg-green-100 text-green-600 rounded-full flex items-center justify-center mb-4">
              <Upload size={32} />
            </div>
            <h3 className="text-lg font-bold text-slate-800 mb-2">استيراد البيانات</h3>
            <p className="text-sm text-slate-600 mb-6">
              استعادة البيانات من ملف نسخة احتياطية سابق. <span className="text-red-500 font-bold">تحذير: هذا سيمحو البيانات الحالية.</span>
            </p>
            <input
              type="file"
              accept=".json"
              className="hidden"
              ref={fileInputRef}
              onChange={handleImport}
            />
            <button
              onClick={() => fileInputRef.current?.click()}
              className="btn bg-white border border-slate-300 text-slate-700 hover:bg-slate-100 w-full mt-auto shadow-sm"
            >
              <Upload size={20} />
              <span>اختيار ملف واستعادة</span>
            </button>
          </div>
        </div>

        <div className="mt-8 p-4 bg-amber-50 border border-amber-200 rounded-lg flex items-start gap-3">
          <AlertTriangle className="text-amber-600 shrink-0 mt-0.5" size={20} />
          <div>
            <h4 className="font-bold text-amber-800 mb-1">ملاحظة هامة حول العمل بدون إنترنت</h4>
            <p className="text-sm text-amber-700 leading-relaxed">
              هذا التطبيق مصمم للعمل بالكامل بدون اتصال بالإنترنت (Offline-First). يتم تخزين جميع البيانات محلياً في متصفحك. 
              لضمان عدم فقدان بياناتك عند مسح بيانات المتصفح أو تغيير الجهاز، يرجى <strong>تصدير البيانات بانتظام</strong> والاحتفاظ بالملف في مكان آمن.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Settings;
