
import React, { useState, createContext, useEffect, useCallback } from 'react';
import { User, MonthlyReport, UserRole, FullBackupData, DeletedItem, Student, Halaqa, Evaluation, MaghribAttendance } from './types';
import { INITIAL_USERS, DEFAULT_APP_NAME, CURRENT_USER_KEY, MOCK_USERS, MOCK_REPORTS } from './constants';
import LoginScreen from './components/LoginScreen';
import SupervisorDashboard from './components/SupervisorDashboard';
import InstitutionDashboard from './components/InstitutionDashboard';
import { ImmunizationDashboard } from './components/ImmunizationDashboard';
import Header from './components/Header';
import { HelpModal } from './components/HelpModal';
import { FaviconManager } from './components/FaviconManager';
import MobileInstallModal from './components/MobileInstallModal';
import ChangePasswordModal from './components/ChangePasswordModal';
import Modal from './components/Modal';
import { initializeFirebase, getDb, disconnectFirebase, HARDCODED_FIREBASE_CONFIG } from './utils/firebase';
import { FirebaseSetupWizard } from './components/FirebaseSetupWizard';

declare const JSZip: any;

const base64ToBytes = (base64: string): Uint8Array => {
  const binaryString = atob(base64);
  const len = binaryString.length;
  const bytes = new Uint8Array(len);
  for (let i = 0; i < len; i++) {
    binaryString.charCodeAt(i);
    bytes[i] = binaryString.charCodeAt(i);
  }
  return bytes;
};

function deduplicateById<T extends { id: number | string; updatedAt?: number }>(items: T[]): T[] {
  const map = new Map<number, T>();
  items.forEach((item, index) => {
    let id = Number(item.id);
    if (isNaN(id) || id === 0) {
        id = Date.now() + index;
    }
    const existing = map.get(id);
    if (!existing || (item.updatedAt || 0) >= (existing.updatedAt || 0)) {
      map.set(id, { ...item, id });
    }
  });
  return Array.from(map.values());
}

interface AppContextType {
  users: User[];
  reports: MonthlyReport[];
  addReport: (report: Omit<MonthlyReport, 'id' | 'updatedAt'>) => { id: number; updatedAt: number };
  updateReport: (report: MonthlyReport) => { id: number; updatedAt: number };
  deleteReport: (reportId: number) => void;
  deleteAllReports: () => Promise<void>;
  deleteAllData: () => Promise<void>;
  loadMockData: () => void;
  customLogo: string | null;
  setCustomLogo: (logo: string | null) => void;
  addInstitution: (name: string, state?: string, population?: { [year: number]: number }) => void;
  updateInstitution: (institution: User) => void;
  deleteInstitution: (institutionId: number) => void;
  importFullBackup: (data: FullBackupData) => void;
  supervisorPassword: string;
  setSupervisorPassword: (password: string) => void;
  logout: () => void;
  isLoading: boolean;
  initiateLogoutCheck: () => void;
  appName: string;
  setAppName: (name: string) => void;
  darkMode: boolean;
  toggleDarkMode: () => void;
  firebaseConnectionStatus: 'connected' | 'disconnected' | 'error' | 'connecting' | 'restricted';
  firebaseConfig: any;
  setFirebaseConfig: (config: any) => void;
  isDistributable: boolean;
  isPublishedConnected: boolean;
  currentUser: User | null;
  
  students: Student[];
  halaqas: Halaqa[];
  evaluations: Evaluation[];
  updateEvaluation: (e: any) => void;
  deleteEvaluation: (id: number) => void;
  addEvaluation: (e: any) => void;
  setLastUsedWeek: (week: number | null) => void;

  maghribAttendances: MaghribAttendance[];
  addMaghribAttendance: (att: any) => void;
  deleteMaghribAttendance: (id: number) => void;
  maghribPassword: string;
  setMaghribPassword: (p: string) => void;

  immunizationPassword: string;
  setImmunizationPassword: (p: string) => void;

  hasUnsavedChanges: boolean;
  setHasUnsavedChanges: (hasChanges: boolean) => void;
}

export const AppContext = createContext<AppContextType | null>(null);

const THEME_KEY = 'halaqaTheme_v2';
const LOCAL_STORAGE_DATA_KEY = 'halaqaAppData_local_cache_v4';
const BUILD_ID_KEY = 'app_deployment_build_id';
const PENDING_WRITES_KEY = 'epi_pending_firebase_writes_v1';

interface PendingWriteEntry {
  path: string;
  value: any;
  timestamp: number;
}

const readPendingWrites = (): PendingWriteEntry[] => {
  try {
    const raw = localStorage.getItem(PENDING_WRITES_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
};

const writePendingWrites = (entries: PendingWriteEntry[]) => {
  try {
    if (entries.length === 0) {
      localStorage.removeItem(PENDING_WRITES_KEY);
    } else {
      localStorage.setItem(PENDING_WRITES_KEY, JSON.stringify(entries));
    }
  } catch (e) {
    console.warn('Unable to persist pending writes queue:', e);
  }
};

const upsertPendingWrite = (path: string, value: any, timestamp: number) => {
  const current = readPendingWrites().filter(w => w.path !== path);
  current.push({ path, value, timestamp });
  writePendingWrites(current);
};

const removePendingWriteIfMatches = (path: string, timestamp: number) => {
  const current = readPendingWrites();
  const next = current.filter(w => !(w.path === path && w.timestamp === timestamp));
  if (next.length !== current.length) {
    writePendingWrites(next);
  }
};

const applyPendingWritesToCollection = <T extends { id: number; updatedAt?: number }>(
  remoteItems: T[],
  collectionName: 'reports' | 'users'
): T[] => {
  const pending = readPendingWrites().filter(w => w.path.startsWith(`data/${collectionName}/`));
  if (pending.length === 0) return remoteItems;

  const map = new Map<number, T>();
  remoteItems.forEach(item => map.set(Number(item.id), item));

  pending.forEach(({ path, value, timestamp }) => {
    const parts = path.split('/');
    if (parts.length !== 3) return;
    const itemId = Number(parts[2]);
    if (isNaN(itemId)) return;

    const remoteExisting = map.get(itemId);
    const remoteUpdatedAt = remoteExisting?.updatedAt || 0;

    if (value === null) {
      if (timestamp >= remoteUpdatedAt) {
        map.delete(itemId);
      }
    } else {
      const localUpdatedAt = value.updatedAt || timestamp;
      if (localUpdatedAt >= remoteUpdatedAt) {
        map.set(itemId, { ...value, id: itemId });
      }
    }
  });

  return Array.from(map.values());
};

const App: React.FC = () => {
  const isDistributedEnv = (window as any).__IS_DISTRIBUTED__ === true;

  // --- FLASH CLEAR LOGIC FOR NEW DEPLOYMENTS ---
  useEffect(() => {
    const currentBuildId = (window as any).__BUILD_ID__;
    if (currentBuildId) {
        const lastBuildId = localStorage.getItem(BUILD_ID_KEY);
        if (lastBuildId && lastBuildId !== currentBuildId) {
            console.log("New Build Detected. Clearing local storage for fresh start...");
            const currentTheme = localStorage.getItem(THEME_KEY);
            localStorage.clear();
            if (currentTheme) localStorage.setItem(THEME_KEY, currentTheme);
            localStorage.setItem(BUILD_ID_KEY, currentBuildId);
            // After clearing, we might need a one-time reload to ensure clean state, 
            // but usually React state is empty at this point anyway.
        } else if (!lastBuildId) {
            localStorage.setItem(BUILD_ID_KEY, currentBuildId);
        }
    }
  }, []);

  const [currentUser, setCurrentUser] = useState<User | null>(() => {
      if (isDistributedEnv) return null;
      try {
          const savedUser = localStorage.getItem(CURRENT_USER_KEY);
          if (!savedUser) return null;
          const user = JSON.parse(savedUser);
          return { ...user, id: Number(user.id) }; 
      } catch (e) { return null; }
  });

  const [data, setData] = useState<{
    users: User[];
    reports: MonthlyReport[];
    students: Student[];
    halaqas: Halaqa[];
    evaluations: Evaluation[];
    maghribAttendances: MaghribAttendance[];
    deletedItems: DeletedItem[];
  }>({ 
    users: INITIAL_USERS.map(u => ({ ...u, id: Number(u.id) })), 
    reports: [], 
    students: [], 
    halaqas: [], 
    evaluations: [], 
    maghribAttendances: [],
    deletedItems: [] 
  });
  
  const [supervisorPassword, setSupervisorPasswordState] = useState<string>('123');
  const [maghribPassword, setMaghribPasswordState] = useState<string>('123456');
  const [immunizationPassword, setImmunizationPasswordState] = useState<string>('12345');
  const [customLogo, setCustomLogoState] = useState<string | null>(null);
  const [appName, setAppNameState] = useState<string>(DEFAULT_APP_NAME);
  
  const [darkMode, setDarkMode] = useState<boolean>(() => {
    const saved = localStorage.getItem(THEME_KEY);
    return saved === 'dark';
  });

  const [firebaseConfigState, setFirebaseConfigState] = useState<any>(null);
  const [firebaseConnectionStatus, setFirebaseConnectionStatus] = useState<'connected' | 'disconnected' | 'error' | 'connecting' | 'restricted'>('disconnected');
  const [isDistributable, setIsDistributable] = useState(false);
  const [isPublishedConnected, setIsPublishedConnected] = useState(false);

  const [showHelpModal, setShowHelpModal] = useState(false);
  const [showMobileInstallModal, setShowMobileInstallModal] = useState(false);
  const [showChangePasswordModal, setShowChangePasswordModal] = useState(false);
  const [showDbHelpModal, setShowDbHelpModal] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [hasCompletedInitialSync, setHasCompletedInitialSync] = useState(false);
  const [reconnectAttempt, setReconnectAttempt] = useState(0);
  const [hasUnsavedChanges, setHasUnsavedChanges] = useState(false);
  const [dataLoadError, setDataLoadError] = useState<string | null>(null);
  
  const [deferredPrompt, setDeferredPrompt] = useState<any>(null);
  const [showInstallBanner, setShowInstallBanner] = useState(false);

  useEffect(() => {
    const root = window.document.documentElement;
    if (darkMode) {
      root.classList.add('dark');
      localStorage.setItem(THEME_KEY, 'dark');
    } else {
      root.classList.remove('dark');
      localStorage.setItem(THEME_KEY, 'light');
    }
  }, [darkMode]);

  useEffect(() => {
    const handleBeforeInstallPrompt = (e: any) => {
      e.preventDefault();
      setDeferredPrompt(e);
      const isStandalone = window.matchMedia('(display-mode: standalone)').matches || (navigator as any).standalone;
      const dismissed = localStorage.getItem('pwa_install_banner_dismissed') === 'true';
      if (!isStandalone && !dismissed) {
        setShowInstallBanner(true);
      }
    };

    window.addEventListener('beforeinstallprompt', handleBeforeInstallPrompt);

    return () => {
      window.removeEventListener('beforeinstallprompt', handleBeforeInstallPrompt);
    };
  }, []);

  const handleInstallClick = async () => {
    if (deferredPrompt) {
      deferredPrompt.prompt();
      const { outcome } = await deferredPrompt.userChoice;
      if (outcome === 'accepted') {
        setShowInstallBanner(false);
        localStorage.setItem('pwa_install_banner_dismissed', 'true');
      }
      setDeferredPrompt(null);
    }
  };

  const loadData = useCallback(async () => {
    setIsLoading(true);
    let loadedConfig: FullBackupData | null = null;
    const isDistributed = (window as any).__IS_DISTRIBUTED__ === true;

    try {
      if ((window as any).compressedEmbeddedAppData) {
        try {
          const compressedBytes = base64ToBytes((window as any).compressedEmbeddedAppData);
          const zip = await JSZip.loadAsync(compressedBytes);
          const file = zip.file("data.json");
          if (file) {
            const jsonString = await file.async('string');
            loadedConfig = JSON.parse(jsonString);
          }
        } catch (e: any) { 
          console.error("Failed to load compressed data:", e);
          if (isDistributed) setDataLoadError("Failed to load embedded data. File might be corrupted.");
        }
      } else if ((window as any).embeddedAppData) {
         try {
             loadedConfig = JSON.parse(new TextDecoder().decode(Uint8Array.from(atob((window as any).embeddedAppData), c => c.charCodeAt(0))));
         } catch(e) { console.error(e); }
      }

      if (loadedConfig) {
        setCurrentUser(null); 
        setIsDistributable(true);
        setIsPublishedConnected(!!loadedConfig.isPublishedConnected);

        setData({
          users: deduplicateById((loadedConfig.users || INITIAL_USERS).map(u => ({ ...u, id: Number(u.id) }))),
          reports: deduplicateById((loadedConfig.reports || []).map(r => ({ ...r, id: Number(r.id), institutionId: Number(r.institutionId) }))),
          students: [],
          halaqas: [],
          evaluations: [],
          maghribAttendances: [],
          deletedItems: loadedConfig.deletedItems || [],
        });
        
        if(loadedConfig.appName) setAppNameState(loadedConfig.appName);
        if(loadedConfig.customLogo) setCustomLogoState(loadedConfig.customLogo);
        if(loadedConfig.supervisorPassword) setSupervisorPasswordState(loadedConfig.supervisorPassword);
        if(loadedConfig.immunizationPassword) setImmunizationPasswordState(loadedConfig.immunizationPassword);
        
        if (loadedConfig.firebaseConfig) {
            setFirebaseConfigState(loadedConfig.firebaseConfig);
        } else {
            setFirebaseConfigState(null); 
        }

      } else {
        if (isDistributed) {
            setIsDistributable(true);
            setFirebaseConfigState(null); 
            setIsPublishedConnected(false);
            setCurrentUser(null); 
        } else {
            setFirebaseConfigState(HARDCODED_FIREBASE_CONFIG);
        }
        
        const localData = localStorage.getItem(LOCAL_STORAGE_DATA_KEY);
        if (localData) { 
            try { 
                const parsed = JSON.parse(localData); 
                setData({
                  users: parsed.users ? deduplicateById(parsed.users.map((u:any) => ({...u, id: Number(u.id)}))) : INITIAL_USERS,
                  reports: parsed.reports ? deduplicateById(parsed.reports.map((r:any) => ({...r, id: Number(r.id)}))) : [],
                  students: [], halaqas: [], evaluations: [], maghribAttendances: [], deletedItems: []
                });
                if(parsed.appName) setAppNameState(parsed.appName);
            } catch (e) {} 
        }
      }
    } catch (err) {
      console.error("Critical error during loadData:", err);
      setDataLoadError("An unexpected error occurred while loading the application.");
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => { loadData(); }, [loadData]);

  useEffect(() => {
    if (!isLoading) {
        const dataToSave: FullBackupData = {
            users: data.users, 
            reports: data.reports,
            students: [],
            halaqas: [],
            evaluations: [],
            customLogo, supervisorPassword, immunizationPassword, appName,
            isDistributable, isPublishedConnected, firebaseConfig: firebaseConfigState
        };
        try {
            localStorage.setItem(LOCAL_STORAGE_DATA_KEY, JSON.stringify(dataToSave));
        } catch(e) {
            console.warn("Quota exceeded or error saving to localStorage", e);
        }
    }
  }, [data, appName, customLogo, supervisorPassword, immunizationPassword, firebaseConfigState, isDistributable, isPublishedConnected, isLoading]);

  const flushPendingWrites = useCallback(async (dbInstance?: any) => {
    const db = dbInstance || getDb();
    if (!db || (typeof navigator !== 'undefined' && navigator.onLine === false)) return;

    const pending = readPendingWrites();
    if (pending.length === 0) return;

    for (const entry of pending) {
      try {
        // Guard against stale offline write overwriting a strictly newer report saved from another device
        if (entry.path.startsWith('data/reports/') && entry.value !== null && typeof entry.value === 'object') {
          const remoteSnap = await db.ref(entry.path).once('value');
          const remoteVal = remoteSnap.val();
          const remoteUpdatedAt = Number(remoteVal?.updatedAt || 0);
          const localUpdatedAt = Number(entry.value.updatedAt || entry.timestamp || 0);
          if (remoteUpdatedAt > localUpdatedAt) {
            // Remote device saved a strictly newer version; drop stale offline write
            removePendingWriteIfMatches(entry.path, entry.timestamp);
            continue;
          }
        }
        await db.ref(entry.path).set(entry.value);
        removePendingWriteIfMatches(entry.path, entry.timestamp);
      } catch (e: any) {
        if (e?.code === 'PERMISSION_DENIED' || e?.code === 'permission_denied') {
          setFirebaseConnectionStatus('restricted');
          break;
        }
        // Network still unstable; keep remaining entries in localStorage for next retry
        break;
      }
    }
  }, []);

  useEffect(() => {
    if (!firebaseConfigState) {
        setFirebaseConnectionStatus('disconnected');
        setHasCompletedInitialSync(true);
        return;
    }

    let isActive = true;
    let dataRef: any = null;
    let configRef: any = null;
    let connectedRef: any = null;
    let dataHandler: any = null;
    let configHandler: any = null;
    let connectedHandler: any = null;

    if (!hasCompletedInitialSync) {
        setFirebaseConnectionStatus('connecting');
    }

    // Fallback timeout so slow/offline networks never trap the user on the loading screen
    const fallbackTimer = setTimeout(() => {
        if (isActive) {
            setHasCompletedInitialSync(true);
        }
    }, 4500);

    initializeFirebase(firebaseConfigState).then(firebaseInstance => {
        if (!isActive) return;
        const db = firebaseInstance.db;

        // Monitor Firebase RTDB connection state & auto-flush queued offline writes on reconnect
        connectedRef = db.ref('.info/connected');
        connectedHandler = (snap: any) => {
            if (!isActive) return;
            if (snap.val() === true) {
                setFirebaseConnectionStatus('connected');
                flushPendingWrites(db);
            }
        };
        connectedRef.on('value', connectedHandler);
        
        dataRef = db.ref('data');
        dataHandler = (snapshot: any) => {
          if (!isActive) return;
          const val = snapshot.val();
          if (val) {
            setData(prev => {
                const remoteUsers = val.users ? Object.values(val.users).map((u:any) => ({...u, id: Number(u.id)})) : [];
                const baseUsers = remoteUsers.length > 0 ? deduplicateById(remoteUsers) : prev.users;
                const mergedUsers = applyPendingWritesToCollection(baseUsers, 'users');

                const remoteReports = val.reports
                    ? deduplicateById(Object.values(val.reports).map((r:any) => ({...r, id: Number(r.id), institutionId: Number(r.institutionId)})))
                    : [];
                const mergedReports = applyPendingWritesToCollection(remoteReports, 'reports');
                
                return {
                  ...prev,
                  users: mergedUsers,
                  reports: mergedReports,
                };
            });
          }
          setFirebaseConnectionStatus('connected');
          setHasCompletedInitialSync(true);
          flushPendingWrites(db);
        };
        dataRef.on('value', dataHandler, (error: any) => {
            if (!isActive) return;
            if (error.code === 'PERMISSION_DENIED' || error.code === 'permission_denied') {
                setFirebaseConnectionStatus('restricted');
            } else {
                setFirebaseConnectionStatus('error');
            }
            setHasCompletedInitialSync(true);
        });

        configRef = db.ref('config');
        configHandler = (snapshot: any) => {
          if (!isActive) return;
          const val = snapshot.val();
          if (val) {
            if(val.appName) setAppNameState(val.appName);
            if(val.customLogo !== undefined) setCustomLogoState(val.customLogo);
            if(val.supervisorPassword) setSupervisorPasswordState(val.supervisorPassword);
            if(val.immunizationPassword) setImmunizationPasswordState(val.immunizationPassword);
          }
        };
        configRef.on('value', configHandler, (error: any) => {});
        
      }).catch((err) => {
          if (!isActive) return;
          console.error("Firebase connection error:", err);
          setFirebaseConnectionStatus('error');
          setHasCompletedInitialSync(true);
      });

      return () => {
          isActive = false;
          clearTimeout(fallbackTimer);
          if (connectedRef && connectedHandler) connectedRef.off('value', connectedHandler);
          if (dataRef && dataHandler) dataRef.off('value', dataHandler);
          if (configRef && configHandler) configRef.off('value', configHandler);
      };
  }, [firebaseConfigState, reconnectAttempt, flushPendingWrites]);

  // Automatically reconnect and flush queued saves when internet returns
  useEffect(() => {
    const handleOnline = () => {
      const db = getDb();
      if (db) {
        flushPendingWrites(db);
      } else if (firebaseConfigState) {
        setReconnectAttempt(prev => prev + 1);
      }
    };
    window.addEventListener('online', handleOnline);
    return () => window.removeEventListener('online', handleOnline);
  }, [firebaseConfigState, flushPendingWrites]);

  const writeData = (path: string, value: any) => {
    const writeTimestamp = Date.now();
    upsertPendingWrite(path, value, writeTimestamp);

    const db = getDb();
    if (db && (typeof navigator === 'undefined' || navigator.onLine !== false)) {
        db.ref(path).set(value).then(() => {
            removePendingWriteIfMatches(path, writeTimestamp);
        }).catch((e:any) => {
            if (e.code === 'PERMISSION_DENIED' || e.code === 'permission_denied') {
                setFirebaseConnectionStatus('restricted');
            }
        });
    }
    
    const parts = path.split('/');
    setData(prev => {
        if (parts[0] === 'data') {
            if (parts.length === 1) return { ...prev, ...value };
            const collection = parts[1] as keyof typeof data;
            
            if (parts.length === 3) {
                const itemId = Number(parts[2]);
                const list = [...(prev[collection] as any[])];
                if (value === null) {
                    return { ...prev, [collection]: list.filter(i => Number(i.id) !== itemId) };
                }
                const index = list.findIndex(i => Number(i.id) === itemId);
                const newItem = { ...value, id: itemId };
                if (index > -1) {
                    list[index] = newItem;
                } else {
                    list.push(newItem);
                }
                return { ...prev, [collection]: deduplicateById(list) };
            } 
            else if (parts.length === 2 && value === null) {
                return { ...prev, [collection]: collection === 'users' ? INITIAL_USERS : [] };
            }
            else if (parts.length === 2 && typeof value === 'object' && value !== null) {
                return { ...prev, [collection]: deduplicateById(Object.values(value).map((v: any) => ({...v, id: Number(v.id)}))) };
            }
        }
        return prev;
    });
  };

  const addReport = (rep: any) => {
      const newId = Date.now() + Math.floor(Math.random() * 1000);
      const updatedAt = Date.now();
      writeData(`data/reports/${newId}`, { ...rep, id: newId, updatedAt });
      return { id: newId, updatedAt };
  };
  
  const updateReport = (rep: any) => {
      const id = Number(rep.id);
      const updatedAt = rep.updatedAt || Date.now();
      writeData(`data/reports/${id}`, { ...rep, id, updatedAt });
      return { id, updatedAt };
  };
  const deleteReport = (id: number) => writeData(`data/reports/${Number(id)}`, null);
  
  const addInstitution = (n: string, state?: string, population?: { [year: number]: number }) => {
      const newId = Date.now() + Math.floor(Math.random() * 1000);
      const newUser = { 
          id: newId, 
          name: n, 
          state: state || null, 
          role: UserRole.INSTITUTION, 
          pin: '123', 
          population: population || {}, 
          updatedAt: Date.now() 
      };
      writeData(`data/users/${newId}`, newUser);
  };

  const updateInstitution = (u: User) => {
      const id = Number(u.id);
      writeData(`data/users/${id}`, { ...u, id, updatedAt: Date.now() });
      if (currentUser && currentUser.id === id) {
          const updated = { ...u, id };
          setCurrentUser(updated);
          localStorage.setItem(CURRENT_USER_KEY, JSON.stringify(updated));
      }
  };

  const deleteInstitution = (institutionId: number) => writeData(`data/users/${Number(institutionId)}`, null);

  const handleLogout = () => { 
      if (hasUnsavedChanges) {
          if (!window.confirm('⚠️ Warning: You have unsaved changes. Logout anyway?')) return;
      }
      setCurrentUser(null); 
      setHasUnsavedChanges(false);
      localStorage.removeItem(CURRENT_USER_KEY); 
  };
  
  const handleLogin = (user: User) => { 
      const cleanUser = { ...user, id: Number(user.id) };
      setCurrentUser(cleanUser); 
      localStorage.setItem(CURRENT_USER_KEY, JSON.stringify(cleanUser)); 
  };

  const isMandatoryPasswordChange = currentUser?.role === UserRole.INSTITUTION && currentUser?.pin === '123';
  const shouldShowWizard = isDistributable && !firebaseConfigState && !isPublishedConnected;

  const isTrulyLoading = isLoading || (!hasCompletedInitialSync && !!firebaseConfigState && firebaseConnectionStatus === 'connecting');

  if (isTrulyLoading) {
      return (
          <div className="flex flex-col items-center justify-center h-screen bg-green-50 dark:bg-slate-900 transition-colors">
              <div className="animate-spin rounded-full h-16 w-16 border-t-4 border-b-4 border-green-600 mb-6"></div>
              <h2 className="text-xl font-bold text-green-800 dark:text-green-400 animate-pulse">Establishing Secure Connection...</h2>
              <p className="text-sm text-gray-500 mt-2">Connecting to cloud database</p>
          </div>
      );
  }

  if (dataLoadError) {
      return (
          <div className="flex flex-col items-center justify-center h-screen bg-red-50 dark:bg-slate-900 p-6">
              <div className="bg-white dark:bg-gray-800 p-8 rounded-2xl shadow-xl max-w-md w-full text-center border-2 border-red-200 dark:border-red-800">
                  <div className="text-5xl mb-4">⚠️</div>
                  <h2 className="text-2xl font-bold text-red-800 dark:text-red-400 mb-2">Error Loading Data</h2>
                  <p className="text-gray-600 dark:text-gray-300 mb-6">{dataLoadError}</p>
                  <button 
                    onClick={() => window.location.reload()} 
                    className="px-6 py-3 bg-red-600 text-white font-bold rounded-xl hover:bg-red-700 transition-colors w-full"
                  >
                    Reload Page
                  </button>
              </div>
          </div>
      );
  }

  return (
    <AppContext.Provider value={{
      users: data.users, reports: data.reports,
      addReport, updateReport, deleteReport, 
      deleteAllReports: async () => { writeData('data/reports', null); },
      deleteAllData: async () => {
          writeData('data/reports', null);
          writeData('data/users', null);
      },
      loadMockData: () => {
          const mockObj = MOCK_USERS.reduce((acc, u) => ({...acc, [u.id]: u}), {});
          writeData('data/users', mockObj);
          writeData('data/reports', {});
      },
      customLogo, setCustomLogo: (l) => { setCustomLogoState(l); writeData('config/customLogo', l); },
      addInstitution, updateInstitution, deleteInstitution, importFullBackup: (d) => {
          if(d.users) writeData('data/users', d.users.reduce((acc, u) => ({...acc, [u.id]: u}), {}));
          if(d.reports) writeData('data/reports', d.reports.reduce((acc, r) => ({...acc, [r.id]: r}), {}));
          if(d.appName) setAppNameState(d.appName);
          if(d.supervisorPassword) setSupervisorPasswordState(d.supervisorPassword);
          if(d.immunizationPassword) setImmunizationPasswordState(d.immunizationPassword);
      },
      supervisorPassword, setSupervisorPassword: (p) => { setSupervisorPasswordState(p); writeData('config/supervisorPassword', p); },
      logout: handleLogout, isLoading, initiateLogoutCheck: handleLogout, appName, setAppName: (n) => { setAppNameState(n); writeData('config/appName', n); },
      darkMode, toggleDarkMode: () => setDarkMode(!darkMode), 
      firebaseConnectionStatus, 
      firebaseConfig: firebaseConfigState, 
      setFirebaseConfig: (c) => setFirebaseConfigState(c),
      isDistributable, isPublishedConnected, currentUser,
      students: [], 
      halaqas: [], 
      evaluations: [],
      updateEvaluation: () => {}, 
      deleteEvaluation: () => {},
      addEvaluation: () => {},
      setLastUsedWeek: () => {},
      maghribAttendances: [],
      addMaghribAttendance: () => {},
      deleteMaghribAttendance: () => {},
      maghribPassword: '', 
      setMaghribPassword: () => {},
      immunizationPassword,
      setImmunizationPassword: (p) => { setImmunizationPasswordState(p); writeData('config/immunizationPassword', p); },
      hasUnsavedChanges,
      setHasUnsavedChanges
    }}>
      <FaviconManager />
      <div className={`h-screen flex flex-col transition-colors duration-300 ${darkMode ? 'bg-slate-950 text-white' : 'bg-green-50 text-gray-900'}`}>
          {shouldShowWizard && <FirebaseSetupWizard onConfigSave={setFirebaseConfigState} />}
          {!currentUser ? (
              <LoginScreen onLogin={handleLogin} />
          ) : (
              <div className="flex flex-col h-full">
                  <Header 
                      user={currentUser} 
                      onShowHelp={() => setShowHelpModal(true)} 
                      onInitiateLogoutCheck={handleLogout} 
                      onShowMobileInstallModal={() => setShowMobileInstallModal(true)} 
                      onShowChangePassword={() => setShowChangePasswordModal(true)}
                      onShowDbHelp={() => setShowDbHelpModal(true)}
                  />
                  <main className="flex-1 overflow-y-auto p-4 sm:p-6 lg:p-8">
                      {currentUser.role === UserRole.SUPERVISOR && <SupervisorDashboard />}
                      {currentUser.role === UserRole.IMMUNIZATION && <ImmunizationDashboard />}
                      {currentUser.role === UserRole.INSTITUTION && <InstitutionDashboard institutionId={currentUser.id} />}
                  </main>
              </div>
          )}
          {showHelpModal && <HelpModal onClose={() => setShowHelpModal(false)} />}
          {showMobileInstallModal && <MobileInstallModal onClose={() => setShowMobileInstallModal(false)} />}
          {showDbHelpModal && (
              <Modal title="Database Connection Status" onClose={() => setShowDbHelpModal(false)}>
                  <div className="space-y-4">
                      <div className="flex items-center gap-3 p-3 bg-orange-100 rounded-lg border-l-4 border-orange-500">
                          <span className="text-2xl">⚠️</span>
                          <div>
                              <h4 className="font-bold text-orange-900">Restricted Access (Local Mode)</h4>
                              <p className="text-orange-800 text-sm">Internet is available, but the database refused the connection.</p>
                          </div>
                      </div>
                      <p className="text-xs text-gray-500 mt-4">Your data is currently being saved to this device only.</p>
                  </div>
              </Modal>
          )}
          {(showChangePasswordModal || isMandatoryPasswordChange) && currentUser && (
            <ChangePasswordModal 
                onClose={() => setShowChangePasswordModal(false)} 
                isMandatory={isMandatoryPasswordChange}
                currentStoredPassword={
                    currentUser.role === UserRole.SUPERVISOR ? supervisorPassword : 
                    currentUser.role === UserRole.IMMUNIZATION ? immunizationPassword :
                    (currentUser.pin || '123')
                }
                onSave={(p) => {
                    if (currentUser.role === UserRole.SUPERVISOR) {
                        setSupervisorPasswordState(p); 
                        writeData('config/supervisorPassword', p);
                    } else if (currentUser.role === UserRole.IMMUNIZATION) {
                        setImmunizationPasswordState(p);
                        writeData('config/immunizationPassword', p);
                    } else if (currentUser.role === UserRole.INSTITUTION) {
                        const updatedUser = { ...currentUser, id: Number(currentUser.id), pin: p, updatedAt: Date.now() };
                        updateInstitution(updatedUser);
                    }
                }} 
            />
          )}
          {showInstallBanner && (
              <div className="fixed bottom-4 left-4 right-4 bg-white dark:bg-gray-800 p-5 rounded-2xl shadow-2xl border-2 border-gold-light z-50 flex flex-col gap-4 sm:left-auto sm:right-4 sm:max-w-xs animate-fade-in golden-frame">
                  <div className="flex items-center gap-4">
                      <div className="flex-shrink-0 w-16 h-16 rounded-xl overflow-hidden shadow-inner border border-gray-100 dark:border-gray-700 bg-white">
                          <img 
                            src={customLogo || '/logo.png?v=16'} 
                            alt="Logo" 
                            className="w-full h-full object-contain"
                            referrerPolicy="no-referrer"
                          />
                      </div>
                      <div>
                          <h4 className="font-extrabold text-gray-900 dark:text-white text-lg leading-tight">{appName}</h4>
                          <p className="text-sm text-gray-600 dark:text-gray-400 mt-1">تثبيت التطبيق على جهازك</p>
                      </div>
                  </div>
                  <div className="flex items-center gap-2">
                      <button 
                        onClick={() => {
                          setShowInstallBanner(false);
                          localStorage.setItem('pwa_install_banner_dismissed', 'true');
                        }} 
                        className="flex-1 px-4 py-2.5 text-sm font-bold text-gray-500 hover:text-gray-700 dark:hover:text-gray-300 rounded-xl transition-colors hover:bg-gray-100 dark:hover:bg-gray-700"
                      >
                          ليس الآن
                      </button>
                      <button 
                        onClick={handleInstallClick} 
                        className="flex-1 px-4 py-2.5 bg-green-700 hover:bg-green-800 text-white text-sm font-extrabold rounded-xl shadow-lg transition-all transform active:scale-95"
                      >
                          تثبيت
                      </button>
                  </div>
              </div>
          )}
      </div>
    </AppContext.Provider>
  );
};

export default App;
