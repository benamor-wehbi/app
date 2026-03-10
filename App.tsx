import React from 'react';
import { HashRouter, Routes, Route, Navigate } from 'react-router-dom';
import Sidebar from './components/Sidebar';
import Dashboard from './components/Dashboard';
import EmployeeManager from './components/EmployeeManager';
import LeaveManager from './components/LeaveManager';
import PromotionCheck from './components/PromotionCheck';
import Reports from './components/Reports';
import SanctionsManager from './components/SanctionsManager';
import TrainingManager from './components/TrainingManager';
import MedalCheck from './components/MedalCheck';
import HealthExemptionManager from './components/HealthExemptionManager';
import Settings from './components/Settings';
import OfflineIndicator from './components/OfflineIndicator';
import { ToastProvider } from './contexts/ToastContext';

const App: React.FC = () => {
  return (
    <ToastProvider>
      <HashRouter>
        <div className="flex min-h-screen bg-slate-50 text-slate-900 font-sans" dir="rtl">
          <Sidebar />
          <main className="flex-1 mr-64 p-8 overflow-x-hidden">
            <header className="flex justify-between items-center mb-8 no-print">
              <div>
                <h1 className="text-2xl font-extrabold text-slate-900">منظومة الموارد البشرية</h1>
                <p className="text-slate-500">الفوج الجهوي لحفظ النظام بالمنستير</p>
              </div>
              <div className="flex items-center gap-3">
                <span className="text-sm font-bold bg-white px-3 py-1 rounded-full shadow-sm text-slate-600">
                  {new Date().toLocaleDateString('ar-TN', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}
                </span>
                <div className="w-10 h-10 bg-slate-200 rounded-full flex items-center justify-center">
                   <span className="font-bold text-slate-700">A</span>
                </div>
              </div>
            </header>

            <Routes>
              <Route path="/" element={<Dashboard />} />
              <Route path="/employees" element={<EmployeeManager />} />
              <Route path="/leaves" element={<LeaveManager />} />
              <Route path="/health-exemptions" element={<HealthExemptionManager />} />
              <Route path="/sanctions" element={<SanctionsManager />} />
              <Route path="/training" element={<TrainingManager />} />
              <Route path="/promotions" element={<PromotionCheck />} />
              <Route path="/medals" element={<MedalCheck />} />
              <Route path="/reports" element={<Reports />} />
              <Route path="/settings" element={<Settings />} />
              <Route path="*" element={<Navigate to="/" />} />
            </Routes>
          </main>
          <OfflineIndicator />
        </div>
      </HashRouter>
    </ToastProvider>
  );
};

export default App;