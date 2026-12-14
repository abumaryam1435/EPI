
import React, { useContext, useMemo, useState, useRef, useEffect } from 'react';
import { AppContext } from '../App';
import { UserRole } from '../types';
import { MONTHS_AR } from '../constants';
import { ChevronDown, Search, Check, CalendarDays } from 'lucide-react';

export const OverviewTable: React.FC = () => {
  const context = useContext(AppContext);
  if (!context) return null;

  const { users, reports } = context;
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedCheckMonth, setSelectedCheckMonth] = useState('');
  const [submissionFilter, setSubmissionFilter] = useState<'all' | 'submitted' | 'missed'>('all');
  const [isDropdownOpen, setIsDropdownOpen] = useState(false);
  const [monthSearchTerm, setMonthSearchTerm] = useState('');
  const dropdownRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
      const handleClickOutside = (event: MouseEvent) => {
          if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
              setIsDropdownOpen(false);
          }
      };
      document.addEventListener('mousedown', handleClickOutside);
      return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const availablePeriods = useMemo(() => {
    const set = new Set<string>();
    reports.forEach(r => set.add(`${r.year}-${r.month}`));
    const arr = Array.from(set).map(s => {
      const [y, m] = s.split('-');
      return { year: parseInt(y), month: parseInt(m) };
    });
    arr.sort((a,b) => b.year - a.year || b.month - a.month);
    return arr;
  }, [reports]);

  const overviewData = useMemo(() => {
    const institutions = users.filter(u => u.role === UserRole.INSTITUTION);
    const term = searchTerm.toLowerCase().trim();

    let data = institutions.map(inst => {
      const instReports = reports.filter(r => r.institutionId === inst.id);
      const latest = instReports.sort((a,b) => b.year - a.year || b.month - a.month)[0];
      
      const latestReportRaw = latest ? `${latest.year}-${latest.month}` : '';
      const latestReportLabel = latest ? `${MONTHS_AR[latest.month - 1]} ${latest.year}` : 'None';
      
      let submittedTargetMonth = false;
      if (selectedCheckMonth) {
          const [checkYear, checkMonth] = selectedCheckMonth.split('-');
          submittedTargetMonth = instReports.some(r => r.year === parseInt(checkYear) && r.month === parseInt(checkMonth));
      }

      return {
        id: inst.id,
        name: inst.name,
        reportCount: instReports.length,
        latestReportRaw,
        latestReport: latestReportLabel,
        latestEntryPerson: latest ? latest.entryPerson : '—',
        submittedTargetMonth
      };
    }).filter(item => {
        // Filter by submission status if month is selected
        if (selectedCheckMonth) {
            if (submissionFilter === 'submitted' && !item.submittedTargetMonth) return false;
            if (submissionFilter === 'missed' && item.submittedTargetMonth) return false;
        }

        if (!term) return true;
        return (
            item.name.toLowerCase().includes(term) ||
            item.reportCount.toString().includes(term) ||
            item.latestReport.toLowerCase().includes(term) ||
            item.latestEntryPerson.toLowerCase().includes(term)
        );
    });

    return data;
  }, [users, reports, searchTerm, selectedCheckMonth, submissionFilter]);

  const stats = useMemo(() => {
      const institutions = users.filter(u => u.role === UserRole.INSTITUTION);
      const total = institutions.length;
      
      if (!selectedCheckMonth) return { total, submitted: 0, missed: 0 };
      
      const [checkYear, checkMonth] = selectedCheckMonth.split('-');
      const submittedIds = new Set(
          reports
            .filter(r => r.year === parseInt(checkYear) && r.month === parseInt(checkMonth))
            .map(r => r.institutionId)
      );
      
      const submitted = submittedIds.size;
      const missed = total - submitted;
      
      return { total, submitted, missed };
  }, [users, reports, selectedCheckMonth]);

  const getPeriodLabel = (val: string) => {
      if (!val) return '';
      const [y, m] = val.split('-');
      return `${MONTHS_AR[parseInt(m) - 1]} ${y}`;
  };

  return (
    <div className="bg-white p-6 sm:p-8 rounded-xl shadow-lg dark:bg-gray-800">
      <h3 className="text-2xl font-bold text-green-900 dark:text-green-300 mb-4">Institutions Overview</h3>
      
      <div className="flex flex-col sm:flex-row gap-4 mb-6 no-print">
          <div className="relative sm:w-1/2">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 w-5 h-5" />
              <input 
                  type="text" 
                  placeholder="Search institutions..." 
                  value={searchTerm} 
                  onChange={e => setSearchTerm(e.target.value)} 
                  className="input-style pl-10 w-full bg-white dark:bg-gray-900 border-gray-200" 
              />
          </div>
          
          <div className="relative sm:w-1/2" ref={dropdownRef}>
              <button 
                  onClick={() => setIsDropdownOpen(!isDropdownOpen)}
                  className="input-style w-full flex items-center justify-between text-left bg-white dark:bg-gray-900 border-gray-200 hover:border-green-400 transition-all font-semibold"
              >
                  <div className="flex items-center gap-2 text-gray-700 dark:text-gray-200 truncate">
                      <CalendarDays className="w-5 h-5 text-green-600 dark:text-green-400 shrink-0" />
                      <span className="truncate">
                          {selectedCheckMonth ? getPeriodLabel(selectedCheckMonth) : 'Check Submission for Month...'}
                      </span>
                  </div>
                  <ChevronDown className={`w-5 h-5 text-gray-400 transition-transform ${isDropdownOpen ? 'rotate-180' : ''}`} />
              </button>

              {isDropdownOpen && (
                  <div className="absolute z-50 w-full mt-2 bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-xl shadow-2xl overflow-hidden animate-in fade-in zoom-in duration-150">
                      <div className="p-3 border-b border-gray-100 dark:border-gray-700 bg-gray-50/50 dark:bg-gray-900/50">
                          <div className="relative">
                              <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 w-4 h-4" />
                              <input 
                                  type="text" 
                                  placeholder="Search month or year..." 
                                  value={monthSearchTerm} 
                                  onChange={e => setMonthSearchTerm(e.target.value)} 
                                  className="w-full pl-9 pr-3 py-2 text-sm bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-700 rounded-lg focus:ring-2 focus:ring-green-500/50 focus:border-green-500 outline-none dark:text-white transition-all"
                                  autoFocus
                              />
                          </div>
                      </div>
                      <div className="max-h-64 overflow-y-auto p-1 custom-scrollbar">
                          <button
                              onClick={() => {
                                  setSelectedCheckMonth('');
                                  setSubmissionFilter('all');
                                  setIsDropdownOpen(false);
                                  setMonthSearchTerm('');
                              }}
                              className={`w-full flex items-center justify-between px-3 py-2 text-sm rounded-lg transition-colors ${!selectedCheckMonth ? 'bg-green-50 text-green-700 dark:bg-green-900/40 dark:text-green-400 font-bold' : 'text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-700/80 font-medium'}`}
                          >
                              <span>Clear Selection</span>
                              {!selectedCheckMonth && <Check className="w-4 h-4" />}
                          </button>
                          
                          {availablePeriods.filter(p => {
                              const label = `${MONTHS_AR[p.month-1]} ${p.year}`;
                              return label.toLowerCase().includes(monthSearchTerm.toLowerCase());
                          }).map(p => {
                              const val = `${p.year}-${p.month}`;
                              const isSelected = selectedCheckMonth === val;
                              return (
                                  <button
                                      key={`check-${val}`}
                                      onClick={() => {
                                          setSelectedCheckMonth(val);
                                          setIsDropdownOpen(false);
                                          setMonthSearchTerm('');
                                      }}
                                      className={`w-full flex items-center justify-between px-3 py-2 text-sm rounded-lg transition-colors mt-0.5 ${isSelected ? 'bg-green-50 text-green-700 dark:bg-green-900/40 dark:text-green-400 font-bold' : 'text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-700/80 font-medium'}`}
                                  >
                                      <span>{MONTHS_AR[p.month-1]} {p.year}</span>
                                      {isSelected && <Check className="w-4 h-4" />}
                                  </button>
                              );
                          })}
                          
                          {availablePeriods.length === 0 && (
                              <div className="px-3 py-4 text-center text-sm text-gray-500 italic">No reports found</div>
                          )}
                      </div>
                  </div>
              )}
          </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-6">
          <div className="bg-blue-50 dark:bg-blue-900/20 border-2 border-blue-100 dark:border-blue-800 p-4 rounded-2xl transition-all hover:shadow-md">
              <p className="text-sm font-medium text-blue-600 dark:text-blue-400 uppercase tracking-wider mb-1">Total Institutions</p>
              <p className="text-3xl font-black text-blue-900 dark:text-blue-100">{stats.total}</p>
          </div>
          
          {selectedCheckMonth ? (
              <>
                <button 
                    onClick={() => setSubmissionFilter('submitted')}
                    className={`p-4 rounded-2xl border-2 transition-all hover:shadow-md text-left ${submissionFilter === 'submitted' ? 'bg-green-100 border-green-500 shadow-sm' : 'bg-green-50 dark:bg-green-900/20 border-green-100 dark:border-green-800 shadow-none'}`}
                >
                    <p className={`text-sm font-medium uppercase tracking-wider mb-1 ${submissionFilter === 'submitted' ? 'text-green-700 dark:text-green-300' : 'text-green-600 dark:text-green-400'}`}>Submitted</p>
                    <div className="flex items-end justify-between">
                        <p className={`text-3xl font-black ${submissionFilter === 'submitted' ? 'text-green-900 dark:text-green-100' : 'text-green-800 dark:text-green-200'}`}>{stats.submitted}</p>
                        {submissionFilter === 'submitted' && <Check className="w-6 h-6 text-green-600" />}
                    </div>
                </button>
                
                <button 
                    onClick={() => setSubmissionFilter('missed')}
                    className={`p-4 rounded-2xl border-2 transition-all hover:shadow-md text-left ${submissionFilter === 'missed' ? 'bg-red-100 border-red-500 shadow-sm' : 'bg-red-50 dark:bg-red-900/20 border-red-100 dark:border-red-800 shadow-none'}`}
                >
                    <p className={`text-sm font-medium uppercase tracking-wider mb-1 ${submissionFilter === 'missed' ? 'text-red-700 dark:text-red-300' : 'text-red-600 dark:text-red-400'}`}>Missed</p>
                    <div className="flex items-end justify-between">
                        <p className={`text-3xl font-black ${submissionFilter === 'missed' ? 'text-red-900 dark:text-red-100' : 'text-red-800 dark:text-red-200'}`}>{stats.missed}</p>
                        {submissionFilter === 'missed' && <Check className="w-6 h-6 text-red-600" />}
                    </div>
                </button>
              </>
          ) : (
            <div className="sm:col-span-2 bg-gray-50 dark:bg-gray-700/30 p-4 rounded-2xl border-2 border-dashed border-gray-200 dark:border-gray-700 flex items-center justify-center text-gray-500 dark:text-gray-400 font-medium">
                Select a month to see submission details
            </div>
          )}
      </div>

      {selectedCheckMonth && (
          <div className="flex items-center gap-2 mb-4 bg-green-50 dark:bg-green-900/20 p-2 rounded-xl border border-green-100 dark:border-green-800 w-fit">
              <button 
                onClick={() => setSubmissionFilter('all')}
                className={`px-4 py-1.5 rounded-lg text-sm font-bold transition-all ${submissionFilter === 'all' ? 'bg-white dark:bg-gray-800 text-green-700 dark:text-green-400 shadow-sm' : 'text-gray-600 dark:text-gray-400 hover:bg-white/50 dark:hover:bg-gray-800/50'}`}
              >
                  Show All
              </button>
              <button 
                onClick={() => setSubmissionFilter('submitted')}
                className={`px-4 py-1.5 rounded-lg text-sm font-bold transition-all ${submissionFilter === 'submitted' ? 'bg-green-600 text-white shadow-sm' : 'text-gray-600 dark:text-gray-400 hover:bg-green-600/10'}`}
              >
                  Submitted
              </button>
              <button 
                onClick={() => setSubmissionFilter('missed')}
                className={`px-4 py-1.5 rounded-lg text-sm font-bold transition-all ${submissionFilter === 'missed' ? 'bg-red-600 text-white shadow-sm' : 'text-gray-600 dark:text-gray-400 hover:bg-red-600/10'}`}
              >
                  Missed
              </button>
          </div>
      )}

      <div className="overflow-x-auto rounded-lg border border-gray-200 dark:border-gray-700">
        <table className="min-w-full divide-y divide-gray-200 dark:divide-gray-700">
          <thead className="bg-green-100 dark:bg-gray-700">
            <tr>
              <th className="px-4 py-3 text-left font-bold text-gray-700 dark:text-gray-200">Institution</th>
              <th className="px-4 py-3 text-center font-bold text-gray-700 dark:text-gray-200"># of Reports</th>
              <th className="px-4 py-3 text-center font-bold text-gray-700 dark:text-gray-200">
                {selectedCheckMonth ? getPeriodLabel(selectedCheckMonth) : 'Last Report'}
              </th>
              <th className="px-4 py-3 text-center font-bold text-gray-700 dark:text-gray-200">Last Entry By</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-200 dark:divide-gray-700">
            {overviewData.map((item, index) => (
              <tr key={item.id} className={index % 2 === 0 ? "bg-white dark:bg-gray-800" : "bg-green-50 dark:bg-gray-900"}>
                <td className="px-4 py-3 text-sm sm:text-base font-medium text-gray-900 dark:text-white">{item.name}</td>
                <td className="px-4 py-3 text-sm sm:text-base text-center text-gray-700 dark:text-gray-300">
                    <span className="inline-flex items-center justify-center px-2 py-1 rounded-full bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-200 text-xs font-bold">
                        {item.reportCount}
                    </span>
                </td>
                <td className="px-4 py-3 text-sm sm:text-base text-center text-gray-700 dark:text-gray-300 font-semibold">
                  {selectedCheckMonth ? (
                    <div className="flex justify-center">
                        {item.submittedTargetMonth ? (
                            <span className="inline-flex items-center gap-1 text-green-700 dark:text-green-400 font-bold bg-green-100 dark:bg-green-900/10 px-3 py-1 rounded-full text-sm">
                                ✅ Yes
                            </span>
                        ) : (
                            <span className="inline-flex items-center gap-1 text-red-600 dark:text-red-400 font-bold bg-red-100 dark:bg-red-900/10 px-3 py-1 rounded-full text-sm">
                                ❌ No
                            </span>
                        )}
                    </div>
                  ) : (
                    item.latestReport
                  )}
                </td>
                <td className="px-4 py-3 text-sm sm:text-base text-center text-gray-500 dark:text-gray-400">{item.latestEntryPerson}</td>
              </tr>
            ))}
             {overviewData.length === 0 && (
              <tr>
                <td colSpan={4} className="text-center py-10 text-gray-500 dark:text-gray-400 font-medium">
                    No matching records found.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
};
