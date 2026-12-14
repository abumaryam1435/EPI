
import React, { useContext } from 'react';
import { User } from '../types';
import Logo from './Logo';
import { AppContext } from '../App';

interface SupervisorChoiceScreenProps {
  user: User;
  onSelectDashboard: () => void;
  onLogout: () => void;
}

const SupervisorChoiceScreen: React.FC<SupervisorChoiceScreenProps> = ({ user, onSelectDashboard, onLogout }) => {
  const context = useContext(AppContext);
  if (!context) return null;
  const { appName } = context;

  return (
    <div className="flex flex-col items-center justify-center min-h-screen bg-green-50 dark:bg-gray-900 p-4">
      <div className="w-full max-w-2xl text-center bg-white dark:bg-gray-800 p-10 rounded-3xl golden-frame">
        <div className="flex justify-center mb-6">
          <Logo className="h-28 w-28" />
        </div>
        <h1 className="text-4xl font-bold text-green-800 dark:text-green-300 mb-6">{appName}</h1>
        
        <p className="text-xl text-gray-600 dark:text-gray-400 mb-10 border-t pt-4">مرحباً بك، {user.name}<br/>الرجاء اختيار الواجهة المطلوبة</p>
        
        <div className="flex justify-center">
          <button
            onClick={onSelectDashboard}
            className="group flex flex-col items-center justify-center p-8 bg-gray-50 dark:bg-gray-700 rounded-2xl border-2 border-transparent hover:border-green-600 hover:bg-green-50 transition-all duration-300"
          >
            <svg xmlns="http://www.w3.org/2000/svg" className="h-16 w-16 text-green-600 dark:text-green-400 mb-4 transition-transform group-hover:scale-110" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" /></svg>
            <h2 className="text-2xl font-bold text-gray-800 dark:text-gray-200">لوحة التحكم</h2>
            <p className="text-gray-500 dark:text-gray-400 mt-1">إدارة التقارير والطلاب</p>
          </button>
        </div>

        <div className="mt-12">
          <button onClick={onLogout} className="px-6 py-3 text-lg font-semibold text-red-700 bg-red-50 rounded-lg hover:bg-red-100 transition-colors duration-300 dark:bg-red-900 dark:text-red-200">
            تسجيل الخروج
          </button>
        </div>
      </div>
    </div>
  );
};

export default SupervisorChoiceScreen;
