
import React, { useState, useContext, useMemo, useEffect, useRef } from 'react';
import { User, UserRole } from '../types';
import Logo from './Logo';
import { AppContext } from '../App';
import { isSmartMatch } from '../utils/searchUtils';

interface LoginScreenProps {
  onLogin: (user: User) => void;
}

const REMEMBER_SUPERVISOR_KEY = 'hafiz_rem_sup';
const REMEMBER_IMMUNIZATION_KEY = 'hafiz_rem_imm';
const REMEMBER_INSTITUTION_PREFIX = 'hafiz_rem_inst_';

const LoginScreen: React.FC<LoginScreenProps> = ({ onLogin }) => {
  const context = useContext(AppContext);
  if (!context) return null;

  const { users, supervisorPassword, immunizationPassword, appName, darkMode, toggleDarkMode, firebaseConnectionStatus } = context;

  const [mode, setMode] = useState<'initial' | 'supervisor' | 'institution' | 'immunization'>('initial');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(false);
  const [error, setError] = useState('');
  const [institutionSearchTerm, setInstitutionSearchTerm] = useState('');
  
  // Institution Login State
  const [selectedInstitution, setSelectedInstitution] = useState<User | null>(null);
  const [pinInput, setPinInput] = useState('');
  const [showPin, setShowPin] = useState(false);
  const [rememberPin, setRememberPin] = useState(false);
  
  const [logoClickCount, setLogoClickCount] = useState(0);
  const logoClickTimeoutRef = useRef<NodeJS.Timeout | null>(null);

  const handleLogoClick = () => {
    if (logoClickTimeoutRef.current) {
        clearTimeout(logoClickTimeoutRef.current);
    }
    
    const newCount = logoClickCount + 1;
    setLogoClickCount(newCount);

    if (newCount >= 5) {
        setMode('supervisor');
        setLogoClickCount(0);
    } else {
        logoClickTimeoutRef.current = setTimeout(() => {
            setLogoClickCount(0);
        }, 500); // 500ms window between clicks
    }
  };

  const passwordInputRef = useRef<HTMLInputElement>(null);
  const pinInputRef = useRef<HTMLInputElement>(null);

  // Filter users by INSTITUTION role
  const institutions = users.filter(u => u.role === UserRole.INSTITUTION);

  useEffect(() => {
    if (mode === 'supervisor') {
      const saved = localStorage.getItem(REMEMBER_SUPERVISOR_KEY);
      if (saved) {
        setPassword(saved);
        setRememberMe(true);
      } else {
        setPassword('');
        setRememberMe(false);
        setTimeout(() => passwordInputRef.current?.focus(), 50);
      }
    } else if (mode === 'immunization') {
      const saved = localStorage.getItem(REMEMBER_IMMUNIZATION_KEY);
      if (saved) {
        setPassword(saved);
        setRememberMe(true);
      } else {
        setPassword('');
        setRememberMe(false);
        setTimeout(() => passwordInputRef.current?.focus(), 50);
      }
    }
  }, [mode]);

  useEffect(() => {
    if (selectedInstitution) {
        const savedPin = localStorage.getItem(`${REMEMBER_INSTITUTION_PREFIX}${selectedInstitution.id}`);
        if (savedPin) {
            setPinInput(savedPin);
            setRememberPin(true);
        } else {
            setPinInput('');
            setRememberPin(false);
        }
        setTimeout(() => pinInputRef.current?.focus(), 50);
    }
  }, [selectedInstitution]);

  const handleLoginAttempt = (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    if (mode === 'supervisor') {
      if (password.trim() === supervisorPassword.trim()) {
        if (rememberMe) localStorage.setItem(REMEMBER_SUPERVISOR_KEY, password);
        else localStorage.removeItem(REMEMBER_SUPERVISOR_KEY);
        
        const supervisor = users.find(u => u.role === UserRole.SUPERVISOR);
        onLogin(supervisor || { id: 1, name: 'Main Supervisor', role: UserRole.SUPERVISOR, updatedAt: Date.now() });
      } else setError('Incorrect supervisor password');
    } else if (mode === 'immunization') {
        if (password.trim() === immunizationPassword.trim()) {
            if (rememberMe) localStorage.setItem(REMEMBER_IMMUNIZATION_KEY, password);
            else localStorage.removeItem(REMEMBER_IMMUNIZATION_KEY);
            onLogin({ id: 999, name: 'Immunization Dept.', role: UserRole.IMMUNIZATION, updatedAt: Date.now() });
        } else setError('Incorrect Immunization Dept. password');
    }
  };

  const handleInstitutionPinSubmit = (e: React.FormEvent) => {
      e.preventDefault();
      if (!selectedInstitution) return;
      const userPin = selectedInstitution.pin || '1234';
      if (pinInput.trim() === userPin.trim()) {
          if (rememberPin) localStorage.setItem(`${REMEMBER_INSTITUTION_PREFIX}${selectedInstitution.id}`, pinInput);
          else localStorage.removeItem(`${REMEMBER_INSTITUTION_PREFIX}${selectedInstitution.id}`);
          onLogin(selectedInstitution);
      } else setError('Incorrect PIN');
  };

  const filteredInstitutions = useMemo(() => {
    return institutions
      .filter(t => isSmartMatch(t.name, institutionSearchTerm))
      .sort((a, b) => a.name.localeCompare(b.name, 'en'));
  }, [institutions, institutionSearchTerm]);

  return (
    <div className="flex flex-col items-center justify-center flex-1 p-4">
      {/* Top Left Toolbar */}
      <div className="absolute top-6 left-6 flex items-center gap-3 z-50">
        {/* Pulsing Dot left of the button */}
        {firebaseConnectionStatus === 'connected' && (
            <div className="w-3.5 h-3.5 rounded-full bg-green-500 animate-pulse shadow-[0_0_8px_rgba(34,197,94,0.6)]" title="Connected to Cloud"></div>
        )}
        <button 
            onClick={toggleDarkMode} 
            className="p-3 rounded-full bg-white shadow-xl dark:bg-gray-800 dark:text-yellow-400 border-2 border-gray-200 dark:border-gray-700 transition-all active:scale-90 text-xl"
        >
            {darkMode ? '☀️' : '🌙'}
        </button>
      </div>

      <div className="w-full max-w-md p-10 bg-white rounded-[2.5rem] text-center golden-frame dark:bg-slate-900 animate-fade-in relative">
        <div onClick={handleLogoClick} className="cursor-default select-none touch-manipulation outline-none" style={{ WebkitTapHighlightColor: 'transparent' }}>
          <Logo className="h-28 w-28 mx-auto mb-6 drop-shadow-lg" />
        </div>
        <h1 className="text-4xl font-extrabold text-green-900 dark:text-green-400 mb-8">{appName}</h1>
        
        {mode === 'initial' && (
          <div className="space-y-5">
            <button onClick={() => setMode('institution')} className="w-full py-5 text-xl font-extrabold text-green-800 bg-white rounded-2xl border-4 border-green-700 hover:bg-green-50 transition-all dark:bg-slate-800 dark:text-green-300 dark:border-green-600">Institution</button>
            <button onClick={() => setMode('immunization')} className="w-full py-5 text-xl font-extrabold text-white bg-blue-600 rounded-2xl hover:bg-blue-700 transition-all shadow-md active:translate-y-1 active:shadow-none">Immunization Dept</button>
          </div>
        )}

        {(mode === 'supervisor' || mode === 'immunization') && (
          <form onSubmit={handleLoginAttempt} className="space-y-6">
            <h3 className="text-2xl font-bold text-gray-800 dark:text-white underline decoration-gold-light underline-offset-8 decoration-4">
                {mode === 'supervisor' ? 'Supervisor Login' : 'Immunization Dept. Login'}
            </h3>
            <div className="space-y-4 text-left relative">
              <div className="relative">
                  <input
                    ref={passwordInputRef}
                    type={showPassword ? "text" : "password"}
                    value={password}
                    onChange={e => setPassword(e.target.value)}
                    placeholder="Enter password"
                    className="input-style text-center text-3xl tracking-widest font-bold placeholder:text-xl placeholder:tracking-normal pr-12"
                  />
                  <button type="button" onClick={() => setShowPassword(!showPassword)} className="absolute right-3 top-1/2 transform -translate-y-1/2 text-gray-400">
                    {showPassword ? '👁️' : '👁️‍🗨️'}
                  </button>
              </div>
              <label className="flex items-center gap-3 cursor-pointer p-1 justify-center">
                <input type="checkbox" checked={rememberMe} onChange={e => setRememberMe(e.target.checked)} className="w-5 h-5 rounded border-gray-300 text-green-700" />
                <span className="text-base font-bold text-gray-700 dark:text-gray-300">Remember Password</span>
              </label>
            </div>
            {error && <p className="text-red-600 font-black bg-red-50 p-2 rounded-lg">{error}</p>}
            <div className="flex gap-3">
              <button type="button" onClick={() => {setMode('initial'); setError(''); setPassword('');}} className="flex-1 py-4 text-lg font-bold bg-gray-200 dark:bg-gray-700 rounded-2xl">Back</button>
              <button type="submit" className="flex-[2] py-4 text-lg font-bold text-white bg-green-700 rounded-2xl shadow-lg">Login</button>
            </div>
          </form>
        )}

        {mode === 'institution' && !selectedInstitution && (
          <div className="space-y-4">
            <input type="text" placeholder="Search institution..." value={institutionSearchTerm} onChange={e => setInstitutionSearchTerm(e.target.value)} className="input-style" />
            <div className="max-h-[300px] overflow-y-auto border-2 border-gray-100 rounded-2xl p-1 bg-gray-50 dark:bg-slate-800 custom-scrollbar">
              {filteredInstitutions.map(t => (
                <button key={t.id} onClick={() => setSelectedInstitution(t)} className="w-full text-left p-2.5 px-4 hover:bg-green-600 hover:text-white rounded-xl font-bold text-lg transition-colors truncate">{t.name}</button>
              ))}
            </div>
            <button onClick={() => setMode('initial')} className="w-full py-4 text-lg font-bold bg-gray-200 dark:bg-gray-700 rounded-2xl">Back</button>
          </div>
        )}

        {mode === 'institution' && selectedInstitution && (
             <form onSubmit={handleInstitutionPinSubmit} className="space-y-6">
                <h3 className="text-xl font-bold text-gray-800 dark:text-white">Login: <span className="text-green-700">{selectedInstitution.name}</span></h3>
                <input ref={pinInputRef} type={showPin ? "text" : "password"} value={pinInput} onChange={e => setPinInput(e.target.value)} placeholder="Enter PIN" className="input-style text-center text-xl tracking-widest font-bold" />
                <label className="flex items-center gap-2 cursor-pointer p-1 justify-center">
                    <input type="checkbox" checked={rememberPin} onChange={e => setRememberPin(e.target.checked)} className="w-5 h-5 rounded border-gray-300 text-green-700" />
                    <span className="font-bold text-gray-700 dark:text-gray-300">Remember PIN</span>
                </label>
                {error && <p className="text-red-600 font-black bg-red-50 p-2 rounded-lg">{error}</p>}
                <div className="flex gap-3">
                    <button type="button" onClick={() => setSelectedInstitution(null)} className="flex-1 py-4 text-lg font-bold bg-gray-200 dark:bg-gray-700 rounded-2xl">Change</button>
                    <button type="submit" className="flex-[2] py-4 text-lg font-bold text-white bg-green-700 rounded-2xl shadow-lg">Login</button>
                </div>
             </form>
        )}
      </div>

      <div className="mt-8 text-[11px] font-bold text-gray-400 select-none text-center">
        Designed by: Health Information Management Department - Ad Dhahirah
      </div>
    </div>
  );
};

export default LoginScreen;
