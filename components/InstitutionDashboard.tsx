
import React, { useState } from 'react';
import { MonthlyEntryForm } from './MonthlyEntryForm';
import { ReportsTable } from './ReportsTable';

interface InstitutionDashboardProps {
  institutionId: number;
}

export const InstitutionDashboard: React.FC<InstitutionDashboardProps> = ({ institutionId }) => {
  const [activeTab, setActiveTab] = useState<'entry' | 'reports'>('entry');

  return (
    <div className="container mx-auto">
      <div className="flex flex-col sm:flex-row justify-between items-center gap-4 border-b pb-4 dark:border-gray-700 mb-6">
          <h2 className="text-3xl font-bold text-green-800 dark:text-green-300">Institution Dashboard</h2>
          <div className="flex bg-gray-200 dark:bg-gray-700 p-1 rounded-xl">
              <button 
                onClick={() => setActiveTab('entry')} 
                className={`px-6 py-2 rounded-lg font-bold transition-all text-sm ${activeTab === 'entry' ? 'bg-white text-green-800 shadow-md dark:bg-gray-800 dark:text-green-400' : 'text-gray-600 hover:text-green-700 dark:text-gray-400 dark:hover:text-gray-200'}`}
              >
                Data Entry
              </button>
              <button 
                onClick={() => setActiveTab('reports')} 
                className={`px-6 py-2 rounded-lg font-bold transition-all text-sm ${activeTab === 'reports' ? 'bg-white text-green-800 shadow-md dark:bg-gray-800 dark:text-green-400' : 'text-gray-600 hover:text-green-700 dark:text-gray-400 dark:hover:text-gray-200'}`}
              >
                Reports
              </button>
          </div>
      </div>

      <div className={activeTab === 'entry' ? 'animate-fade-in' : 'hidden'}>
        <MonthlyEntryForm institutionId={institutionId} />
      </div>
      {activeTab === 'reports' && (
        <div className="animate-fade-in">
          <ReportsTable />
        </div>
      )}
    </div>
  );
};

export default InstitutionDashboard;
