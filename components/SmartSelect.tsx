import React, { useState, useEffect, useRef } from 'react';
import { Search, X, Check, User } from 'lucide-react';
import { Employee } from '../types';

interface SmartSelectProps {
  employees: Employee[];
  selectedId: string;
  onSelect: (id: string) => void;
  label: string;
  placeholder?: string;
}

const SmartSelect: React.FC<SmartSelectProps> = ({ 
  employees, 
  selectedId, 
  onSelect, 
  label, 
  placeholder = "ابحث بالاسم أو رقم الطوق..." 
}) => {
  const [isOpen, setIsOpen] = useState(false);
  const [query, setQuery] = useState('');
  const wrapperRef = useRef<HTMLDivElement>(null);

  // Find selected employee object
  const selectedEmployee = employees.find(e => e.id === selectedId);

  // Filter employees based on query
  const filteredEmployees = employees.filter(emp => 
    emp.name.includes(query) || 
    emp.matricule.includes(query) || 
    (emp.cnrps && emp.cnrps.includes(query)) // Updated from cnss
  );

  // Close dropdown when clicking outside
  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (wrapperRef.current && !wrapperRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, [wrapperRef]);

  // Reset query when selection changes externally
  useEffect(() => {
    if (selectedEmployee) {
      setQuery('');
    }
  }, [selectedEmployee]);

  const handleSelect = (id: string) => {
    onSelect(id);
    setIsOpen(false);
    setQuery('');
  };

  const clearSelection = (e: React.MouseEvent) => {
    e.stopPropagation();
    onSelect('');
    setQuery('');
    setIsOpen(true);
  };

  return (
    <div className="flex flex-col gap-1 w-full" ref={wrapperRef}>
      <label className="text-sm font-semibold text-slate-600">{label}</label>
      <div className="relative">
        <div 
          className={`flex items-center border rounded-lg bg-white transition-all ${isOpen ? 'ring-2 ring-accent/20 border-accent' : 'border-slate-300 hover:border-slate-400'}`}
        >
          <div className="pl-3 text-slate-400">
            <Search size={18} />
          </div>
          
          {selectedEmployee && !isOpen ? (
             <div 
               className="flex-1 px-3 py-2.5 cursor-pointer flex items-center justify-between"
               onClick={() => setIsOpen(true)}
             >
               <div className="flex items-center gap-2">
                 <span className="font-bold text-slate-800">{selectedEmployee.name}</span>
                 <span className="text-xs bg-slate-100 text-slate-500 px-2 py-0.5 rounded-full font-mono">{selectedEmployee.matricule}</span>
               </div>
               <button onClick={clearSelection} className="btn btn-ghost btn-xs rounded-full text-slate-500 p-1 h-auto w-auto">
                 <X size={16} />
               </button>
             </div>
          ) : (
            <input
              type="text"
              className="w-full px-3 py-2.5 outline-none bg-transparent text-slate-800 placeholder:text-slate-400"
              placeholder={selectedEmployee ? "ابحث لتغيير الموظف..." : placeholder}
              value={query}
              onChange={(e) => {
                setQuery(e.target.value);
                setIsOpen(true);
              }}
              onFocus={() => setIsOpen(true)}
              autoFocus={isOpen}
            />
          )}
        </div>

        {/* Dropdown Results */}
        {isOpen && (
          <div className="absolute top-full left-0 right-0 mt-1 bg-white border border-slate-200 rounded-lg shadow-xl max-h-60 overflow-y-auto z-50">
            {filteredEmployees.length > 0 ? (
              <ul className="py-1">
                {filteredEmployees.map(emp => (
                  <li 
                    key={emp.id}
                    onClick={() => handleSelect(emp.id)}
                    className={`px-4 py-3 cursor-pointer hover:bg-slate-50 flex items-center justify-between group border-b border-slate-50 last:border-0 ${selectedId === emp.id ? 'bg-blue-50' : ''}`}
                  >
                    <div className="flex items-center gap-3">
                      <div className={`w-8 h-8 rounded-full flex items-center justify-center text-white text-xs font-bold ${selectedId === emp.id ? 'bg-accent' : 'bg-slate-300'}`}>
                        {emp.photoUrl ? <img src={emp.photoUrl} className="w-full h-full rounded-full object-cover" /> : <User size={14} />}
                      </div>
                      <div>
                        <p className={`text-sm font-bold ${selectedId === emp.id ? 'text-accent' : 'text-slate-800'}`}>{emp.name}</p>
                        <p className="text-xs text-slate-500 flex gap-2">
                           <span>{emp.rank}</span>
                           <span className="font-mono text-slate-400">#{emp.matricule}</span>
                        </p>
                      </div>
                    </div>
                    {selectedId === emp.id && <Check size={16} className="text-accent" />}
                  </li>
                ))}
              </ul>
            ) : (
              <div className="p-4 text-center text-slate-400 text-sm">
                لا توجد نتائج مطابقة لـ "{query}"
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
};

export default SmartSelect;