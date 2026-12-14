
import React, { useContext } from 'react';
import { UserRole } from '../types';
import { AppContext } from '../App';

const StatCard: React.FC<{ title: string; value: string | number; icon: React.ReactNode; color: string }> = ({ title, value, icon, color }) => (
    <div className="bg-white p-6 rounded-xl shadow-lg flex items-center space-x-4 dark:bg-gray-800">
        <div className={`p-3 rounded-full ${color}`}>
            {icon}
        </div>
        <div>
            <p className="text-sm font-medium text-gray-500 dark:text-gray-400">{title}</p>
            <p className="text-2xl font-bold text-gray-800 dark:text-gray-100">{value}</p>
        </div>
    </div>
);

const DashboardStats: React.FC = () => {
    const context = useContext(AppContext);
    const users = context ? context.users : [];
    const reports = context ? context.reports : [];

    const totalInstitutions = users.filter(u => u.role === UserRole.INSTITUTION).length;
    
    // Calculate Last Month logic
    const now = new Date();
    const lastMonthDate = new Date(now.getFullYear(), now.getMonth() - 1, 1);
    const targetMonth = lastMonthDate.getMonth() + 1;
    const targetYear = lastMonthDate.getFullYear();
    
    const reportsLastMonth = reports.filter(r => r.month === targetMonth && r.year === targetYear).length;
    const totalReports = reports.length;

    return (
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-6">
             <StatCard 
                title="Total Institutions" 
                value={totalInstitutions} 
                color="bg-purple-100 text-purple-600 dark:bg-purple-900 dark:text-purple-300"
                icon={<svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-10V4a1 1 0 011-1h2a1 1 0 011 1v3M12 4v16" /></svg>} 
            />
            <StatCard 
                title="Reports Last Month" 
                value={reportsLastMonth} 
                color="bg-green-100 text-green-600 dark:bg-green-900 dark:text-green-300"
                icon={<svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2m-6 9l2 2 4-4" /></svg>} 
            />
            <StatCard 
                title="Total Recorded Reports" 
                value={totalReports} 
                color="bg-blue-100 text-blue-600 dark:bg-blue-900 dark:text-blue-300"
                icon={<svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 17v-2m3 2v-4m3 4v-6m2 10H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" /></svg>} 
            />
        </div>
    );
};

export default DashboardStats;
