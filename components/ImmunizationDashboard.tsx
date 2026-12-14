
import React, { useState, useContext } from 'react';
import { AppContext } from '../App';
import { MonthlyEntryForm } from './MonthlyEntryForm';
import { ReportsTable } from './ReportsTable';
import { OverviewTable } from './OverviewTable';
import DashboardStats from './DashboardStats';
import PasswordManagement from './PasswordManagement';
import { Settings } from './Settings';
import InstitutionManagement from './InstitutionManagement';

export const ImmunizationDashboard: React.FC = () => {
  const context = useContext(AppContext);
  if (!context) return null;

  const [activeTab, setActiveTab] = useState<'entry' | 'reports' | 'overview' | 'passwords' | 'management' | 'settings'>('entry');

  return (
    <div className="container mx-auto space-y-6">
      <div className="flex flex-col sm:flex-row justify-between items-center gap-4 border-b pb-4 dark:border-gray-700">
          <h2 className="text-3xl font-bold text-green-800 dark:text-green-300">Immunization Dept. Dashboard</h2>
          <div className="flex gap-2">
              <button 
                onClick={() => setActiveTab('entry')} 
                className={`px-6 py-2 rounded-xl font-bold transition-all ${activeTab === 'entry' ? 'bg-blue-600 text-white shadow-lg' : 'bg-gray-200 text-gray-700 dark:bg-gray-700 dark:text-gray-200'}`}
              >
                Data Entry
              </button>
              <button 
                onClick={() => setActiveTab('reports')} 
                className={`px-6 py-2 rounded-xl font-bold transition-all ${activeTab === 'reports' ? 'bg-blue-600 text-white shadow-lg' : 'bg-gray-200 text-gray-700 dark:bg-gray-700 dark:text-gray-200'}`}
              >
                Reports
              </button>
              <button 
                onClick={() => setActiveTab('overview')} 
                className={`px-6 py-2 rounded-xl font-bold transition-all ${activeTab === 'overview' ? 'bg-blue-600 text-white shadow-lg' : 'bg-gray-200 text-gray-700 dark:bg-gray-700 dark:text-gray-200'}`}
              >
                Data Overview
              </button>
              <button 
                onClick={() => setActiveTab('passwords')} 
                className={`px-6 py-2 rounded-xl font-bold transition-all ${activeTab === 'passwords' ? 'bg-blue-600 text-white shadow-lg' : 'bg-gray-200 text-gray-700 dark:bg-gray-700 dark:text-gray-200'}`}
              >
                Passwords
              </button>
              <button 
                onClick={() => setActiveTab('management')} 
                className={`px-6 py-2 rounded-xl font-bold transition-all ${activeTab === 'management' ? 'bg-blue-600 text-white shadow-lg' : 'bg-gray-200 text-gray-700 dark:bg-gray-700 dark:text-gray-200'}`}
              >
                Management
              </button>
              <button 
                onClick={() => setActiveTab('settings')} 
                className={`px-6 py-2 rounded-xl font-bold transition-all ${activeTab === 'settings' ? 'bg-blue-600 text-white shadow-lg' : 'bg-gray-200 text-gray-700 dark:bg-gray-700 dark:text-gray-200'}`}
              >
                Settings
              </button>
          </div>
      </div>

      {activeTab === 'entry' && (
          <div className="space-y-6 animate-fade-in">
              <MonthlyEntryForm allowInstitutionSelection={true} />
          </div>
      )}

      {activeTab === 'reports' && (
          <div className="space-y-8 animate-fade-in">
              <div className="no-print">
                  <DashboardStats />
              </div>
              <ReportsTable />
          </div>
      )}

      {activeTab === 'overview' && (
          <div className="animate-fade-in">
              <OverviewTable />
          </div>
      )}

      {activeTab === 'passwords' && (
          <div className="animate-fade-in">
              <PasswordManagement />
          </div>
      )}

      {activeTab === 'management' && (
          <div className="animate-fade-in">
              <InstitutionManagement />
          </div>
      )}

      {activeTab === 'settings' && (
          <div className="animate-fade-in">
              <Settings />
          </div>
      )}
    </div>
  );
};
