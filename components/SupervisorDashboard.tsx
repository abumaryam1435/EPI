import React, { useContext, useState } from 'react';
import { AppContext } from '../App';
import { ReportsTable } from './ReportsTable';
import DashboardStats from './DashboardStats';
import StudentManagement from './InstitutionManagement';
import { Settings } from './Settings'; 
import { OverviewTable } from './OverviewTable';
import PasswordManagement from './PasswordManagement';

type View = 'reports' | 'management' | 'settings' | 'overview' | 'passwords';

const NavButton: React.FC<{
  view: View; 
  label: string; 
  isActive: boolean; 
  onClick: (view: View) => void 
}> = ({view, label, isActive, onClick}) => {
    return (
        <button
          onClick={() => onClick(view)}
          className={`px-4 py-2 text-sm font-bold rounded-lg transition-all whitespace-nowrap ${
              isActive 
              ? 'bg-green-700 text-white shadow-md transform scale-105' 
              : 'bg-white text-gray-700 hover:bg-gray-100 border border-gray-200 dark:bg-gray-700 dark:text-gray-200 dark:border-gray-600 dark:hover:bg-gray-600'
          }`}
        >
            {label}
        </button>
    )
}

export const SupervisorDashboard: React.FC = () => {
  const context = useContext(AppContext);
  const [activeView, setActiveView] = useState<View>('reports');

  if (!context) {
    return <div className="dark:text-gray-200 text-center py-20 font-bold">Loading data...</div>;
  }
  
  return (
    <div>
      {/* Sticky Dashboard Header Section */}
      {/* Negative margins exactly counteract the parent 'main' padding to touch the edges. */}
      <div className="sticky top-0 z-30 bg-green-50 dark:bg-slate-950 -mx-4 -mt-4 sm:-mx-6 sm:-mt-6 lg:-mx-8 lg:-mt-8 border-b border-green-200 dark:border-gray-800 shadow-sm no-print mb-6">
        
        {/* Inner Content Container - Optimized padding for tighter layout */}
        <div className="px-4 sm:px-6 lg:px-8 pt-2 pb-2">
            {/* Nav Tabs moved to the top */}
            <nav className="flex flex-nowrap overflow-x-auto scrollbar-hidden gap-3 pb-2 pt-1">
                <NavButton view="reports" label="Primary Reports" isActive={activeView === 'reports'} onClick={setActiveView} />
                <NavButton view="management" label="Management" isActive={activeView === 'management'} onClick={setActiveView} />
                <NavButton view="passwords" label="Passwords" isActive={activeView === 'passwords'} onClick={setActiveView} />
                <NavButton view="settings" label="Settings" isActive={activeView === 'settings'} onClick={setActiveView} />
                <NavButton view="overview" label="Data Overview" isActive={activeView === 'overview'} onClick={setActiveView} />
            </nav>

            <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-2 mb-1 border-t border-green-200/50 dark:border-gray-700/50 pt-2 mt-1">
                <div>
                    <h2 className="text-xl sm:text-2xl font-extrabold text-green-900 dark:text-green-400">Supervisor Dashboard</h2>
                    <p className="text-xs sm:text-sm font-medium text-gray-600 dark:text-gray-400">Overview of reports and management.</p>
                </div>
            </div>
        </div>
      </div>
      
      {/* Scrollable Content Area */}
      <div className="space-y-8 pb-12 px-1">
        {activeView === 'reports' && (
            <div className="space-y-8 animate-fade-in">
              <div className="no-print">
                <DashboardStats />
              </div>
              <ReportsTable />
            </div>
        )}

        {activeView === 'management' && (
          <div className="animate-fade-in">
            <StudentManagement />
          </div>
        )}

        {activeView === 'passwords' && (
          <div className="animate-fade-in">
            <PasswordManagement />
          </div>
        )}

        {activeView === 'settings' && (
          <div className="animate-fade-in">
            <Settings />
          </div>
        )}

        {activeView === 'overview' && (
          <div className="animate-fade-in">
            <OverviewTable />
          </div>
        )}
      </div>
    </div>
  );
};

export default SupervisorDashboard;