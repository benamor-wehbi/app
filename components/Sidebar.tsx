import React from 'react';
import { NavLink } from 'react-router-dom';
import { LayoutDashboard, Users, CalendarDays, Award, Settings, FileText, Gavel, GraduationCap, Medal, Stethoscope } from 'lucide-react';

import TunisianEmblem from './TunisianEmblem';

const Sidebar: React.FC = () => {
  const linkClass = ({ isActive }: { isActive: boolean }) =>
    `flex items-center gap-3 px-4 py-3 rounded-lg transition-all duration-200 ${
      isActive
        ? 'bg-accent text-white shadow-md'
        : 'text-slate-400 hover:bg-slate-800 hover:text-white'
    }`;

  return (
    <aside className="w-64 bg-slate-900 text-white h-screen fixed right-0 top-0 flex flex-col shadow-2xl z-50 no-print">
      <div className="p-6 border-b border-slate-800 flex flex-col items-center">
        <div className="mb-4 relative w-24 h-24 mx-auto">
          <TunisianEmblem className="w-full h-full" />
        </div>
        <h1 className="text-lg font-bold text-center leading-tight">الجمهورية التونسية</h1>
        <h2 className="text-sm font-semibold text-accent text-center mt-1">وزارة الداخلية</h2>
        <h3 className="text-xs font-medium text-slate-300 text-center mt-0.5">كتابة الدولة للأمن</h3>
        <h3 className="text-xs font-medium text-slate-300 text-center mt-0.5">الإدارة العامة للأمن الوطني</h3>
        <h3 className="text-xs font-medium text-slate-300 text-center mt-0.5">الإدارة العامة لوحدات التدخل</h3>
        <p className="text-[10px] text-slate-400 text-center mt-2 px-2">الفوج الجهوي لحفظ النظام بالمنستير</p>
      </div>

      <nav className="flex-1 overflow-y-auto py-6 px-3 space-y-2">
        <NavLink to="/" className={linkClass}>
          <LayoutDashboard size={20} />
          <span>لوحة القيادة</span>
        </NavLink>
        <NavLink to="/employees" className={linkClass}>
          <Users size={20} />
          <span>إدارة الموظفين</span>
        </NavLink>
        <NavLink to="/leaves" className={linkClass}>
          <CalendarDays size={20} />
          <span>العطل والرخص</span>
        </NavLink>
        <NavLink to="/health-exemptions" className={linkClass}>
          <Stethoscope size={20} />
          <span>الإعفاءات الصحيّة</span>
        </NavLink>
        <NavLink to="/sanctions" className={linkClass}>
          <Gavel size={20} />
          <span>العقوبات والتأديب</span>
        </NavLink>
        <NavLink to="/training" className={linkClass}>
          <GraduationCap size={20} />
          <span>التكوين والرسكلة</span>
        </NavLink>
        <NavLink to="/promotions" className={linkClass}>
          <Award size={20} />
          <span>الترقيات</span>
        </NavLink>
        <NavLink to="/medals" className={linkClass}>
          <Medal size={20} />
          <span>الأوسمة والتشريفات</span>
        </NavLink>
        <NavLink to="/reports" className={linkClass}>
          <FileText size={20} />
          <span>التقارير والإحصائيات</span>
        </NavLink>
        <NavLink to="/settings" className={linkClass}>
          <Settings size={20} />
          <span>النسخ الاحتياطي والإعدادات</span>
        </NavLink>
      </nav>

      <div className="p-4 border-t border-slate-800 text-center text-xs text-slate-500">
        <p>نسخة محمية 2024</p>
      </div>
    </aside>
  );
};

export default Sidebar;