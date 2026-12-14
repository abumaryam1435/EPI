
import React, { useContext } from 'react';
import { User, UserRole } from '../types';
import Logo from './Logo';
import { AppContext } from '../App';

interface HeaderProps {
  user: User;
  onShowHelp: () => void;
  onInitiateLogoutCheck: () => void;
  onShowMobileInstallModal: () => void;
  onShowChangePassword: () => void;
  onGoToChoiceScreen?: () => void; 
  onShowDbHelp?: () => void;
}

const roleMap = {
  [UserRole.SUPERVISOR]: 'Supervisor',
  [UserRole.INSTITUTION]: 'Institution',
  [UserRole.IMMUNIZATION]: 'Immunization Dept.',
};

const Header: React.FC<HeaderProps> = ({ user, onShowHelp, onInitiateLogoutCheck, onShowMobileInstallModal, onShowChangePassword, onGoToChoiceScreen, onShowDbHelp }) => {
  const context = useContext(AppContext);
  if (!context) return null;
  const { appName, darkMode, toggleDarkMode, firebaseConnectionStatus } = context;

  const isSupervisor = user.role === UserRole.SUPERVISOR;

  const buttonBaseClass = "flex items-center justify-center p-2 text-sm font-medium text-green-800 bg-white rounded-full hover:bg-gray-200 focus:outline-none transition-colors dark:bg-gray-700 dark:text-gray-200 dark:hover:bg-gray-600 sm:rounded-md sm:px-4 sm:py-2 sm:w-auto sm:gap-2";

  return (
    <header className="bg-green-800 text-white shadow-md dark:bg-gray-900 dark:text-gray-100">
      <div className="container mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col sm:flex-row items-center justify-between py-2 sm:h-16 gap-2 sm:gap-0">
          <div className="flex items-center space-x-4">
             <Logo className="h-10 w-10" />
            <div className="flex flex-col">
                <h1 className="text-lg sm:text-xl font-bold text-center sm:text-left flex items-center gap-2">
                    {appName}
                </h1>
            </div>
          </div>
          <div className="flex items-center space-x-2 sm:space-x-4">
            {isSupervisor && onGoToChoiceScreen && (
                 <button
                  onClick={onGoToChoiceScreen}
                  className="flex items-center justify-center p-2 text-sm font-medium text-green-800 bg-yellow-100 rounded-full hover:bg-yellow-200 transition-colors dark:bg-yellow-700 dark:text-yellow-100 sm:rounded-md sm:px-4 sm:py-2 sm:w-auto sm:gap-2"
                >
                  <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" viewBox="0 0 20 20" fill="currentColor"><path d="M10.707 2.293a1 1 0 00-1.414 0l-7 7a1 1 0 001.414 1.414L4 10.414V17a1 1 0 001 1h2a1 1 0 001-1v-2a1 1 0 011-1h2a1 1 0 011 1v2a1 1 0 001 1h2a1 1 0 001-1v-6.586l.293.293a1 1 0 001.414-1.414l-7-7z" /></svg>
                  <span className="hidden sm:inline">Main Menu</span>
                </button>
            )}

            <div className="flex items-center gap-2">
                {/* Connection Indicator pulse */}
                {firebaseConnectionStatus === 'connected' && (
                    <div className="w-3 h-3 rounded-full bg-green-400 animate-pulse shadow-[0_0_10px_rgba(74,222,128,0.5)]" title="Connected: Cloud Sync Active"></div>
                )}
                
                <button
                    onClick={toggleDarkMode}
                    className={buttonBaseClass}
                    aria-label={darkMode ? "Day Mode" : "Night Mode"}
                >
                    {darkMode ? (
                        <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M12 3v1m0 16v1m9-9h1M3 12H2m15.364 6.364l-.707.707M6.343 6.343l-.707-.707m12.728 0l-.707-.707M6.343 17.657l-.707.707M16 12a4 4 0 11-8 0 4 4 0 018 0z" /></svg>
                    ) : (
                        <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M20.354 15.354A9 9 0 018.646 3.646 9.003 9.003 0 0012 21a9.003 9.003 0 008.354-5.646z" /></svg>
                    )}
                    <span className="hidden sm:inline">{darkMode ? "Day Mode" : "Night Mode"}</span>
                </button>
            </div>
            
            <button
              onClick={onShowChangePassword}
              className={buttonBaseClass}
            >
              <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M15 7a2 2 0 012 2m4 0a6 6 0 01-7.743 5.743L11 17H9v2H7v2H4a1 1 0 01-1-1v-2.586a1 1 0 01.293-.707l5.964-5.964A6 6 0 1121 9z" />
              </svg>
              <span className="hidden sm:inline">Password</span>
            </button>

            {isSupervisor && (
                <button
                  onClick={onShowHelp}
                  className={buttonBaseClass}
                >
                  <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                    <path strokeLinecap="round" strokeLinejoin="round" d="M8.228 9c.549-1.165 2.03-2 3.772-2 2.21 0 4 1.343 4 3 0 1.4-1.278 2.575-3.006 2.907-.542.104-.994.54-.994 1.093m0 3h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                  </svg>
                  <span className="hidden sm:inline">Help</span>
                </button>
            )}
            
            <div className="text-left px-2">
              <div className="font-medium">{user.name}</div>
              <div className="text-sm text-green-300 dark:text-gray-400">{roleMap[user.role as keyof typeof roleMap]}</div>
            </div>
            <button
              onClick={onInitiateLogoutCheck}
              className={buttonBaseClass}
            >
              <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1" />
              </svg>
              <span className="hidden sm:inline">Logout</span>
            </button>
          </div>
        </div>
      </div>
    </header>
  );
};

export default Header;
