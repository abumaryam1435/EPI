
import React, { useState, useContext, useEffect, useRef } from 'react';
import { AppContext } from '../App';
import { exportSheetTemplate } from '../utils/exportSheetTemplate';
import { exportFullBackup, importFullBackup } from '../utils/fullBackup';
import { FullBackupData, UserRole } from '../types';
import Modal from './Modal';
import { generateAndDownloadDistributableHtml, getDistributableHtmlString } from '../utils/distributableApp';
import { DEFAULT_APP_NAME, INITIAL_USERS } from '../constants';
import { parseFirebaseConfigString } from '../utils/firebase';

declare const XLSX: any;

const resizeImage = (
    file: File, 
    maxWidth: number, 
    maxHeight: number, 
    quality: number, 
    callback: (dataUrl: string | null) => void
) => {
    const reader = new FileReader();
    reader.onload = (readerEvent) => {
        const image = new Image();
        image.onload = () => {
            const canvas = document.createElement('canvas');
            let width = image.width;
            let height = image.height;

            if (width > height) {
                if (width > maxWidth) {
                    height *= maxWidth / width;
                    width = maxWidth;
                }
            } else {
                if (height > maxHeight) {
                    width *= maxHeight / height;
                    height = maxHeight;
                }
            }
            canvas.width = width;
            canvas.height = height;
            const ctx = canvas.getContext('2d');
            if (ctx) {
                ctx.drawImage(image, 0, 0, width, height);
                const dataUrl = canvas.toDataURL(file.type === 'image/jpeg' ? 'image/jpeg' : 'image/png', quality);
                callback(dataUrl);
            } else {
                callback(null);
            }
        };
        image.src = readerEvent.target?.result as string;
    };
    reader.readAsDataURL(file);
};


export const Settings: React.FC = () => {
    const context = useContext(AppContext);
    
    if (!context) return null;

    const [activeSettingsView, setActiveSettingsView] = useState<'main' | 'customization'>('main'); 
    const [message, setMessage] = useState<{type: 'success' | 'error' | 'warning', text: string} | null>(null);
    const [confirmationModal, setConfirmationModal] = useState<{
      isOpen: boolean;
      title: string;
      message: string;
      onConfirm: () => Promise<void>; 
    }>({ isOpen: false, title: '', message: '', onConfirm: async () => {} });
    
    const [isProcessing, setIsProcessing] = useState(false); 
    const [copyState, setCopyState] = useState<'idle' | 'empty' | 'connected'>('idle');

    const { 
        customLogo, setCustomLogo, deleteAllReports, deleteAllData, loadMockData,
        users,
        addInstitution, updateInstitution,
        importFullBackup: handleImportFullBackupFile,
        appName, setAppName,
        isDistributable, isPublishedConnected, 
        firebaseConfig, setFirebaseConfig,
    } = context; 

    const [appNameInput, setAppNameInput] = useState<string>(appName);
    const [firebaseConfigInput, setFirebaseConfigInput] = useState<string>(
        firebaseConfig ? JSON.stringify(firebaseConfig, null, 2) : ''
    );

    const firebaseConfigTextAreaRef = useRef<HTMLTextAreaElement>(null);
    const appNameInputRef = useRef<HTMLInputElement>(null);

    useEffect(() => { setAppNameInput(appName); }, [appName]);
    useEffect(() => {
        setFirebaseConfigInput(firebaseConfig ? JSON.stringify(firebaseConfig, null, 2) : '');
    }, [firebaseConfig]);

    const confirmAction = (title: string, message: string, onConfirm: () => Promise<void>) => { 
      setConfirmationModal({ isOpen: true, title, message, onConfirm });
    };

    const handleConfirm = async () => { 
      if (isProcessing) return; 
      setIsProcessing(true); 
      try { await confirmationModal.onConfirm(); } 
      finally {
        setIsProcessing(false); 
        setConfirmationModal({ isOpen: false, title: '', message: '', onConfirm: async () => {} });
      }
    };

    const handleCancel = () => {
      if (!isProcessing) {
          setConfirmationModal({ isOpen: false, title: '', message: '', onConfirm: async () => {} });
      }
    };

    const copyToClipboard = async (text: string) => {
      if (navigator.clipboard && window.isSecureContext) {
        try {
          await navigator.clipboard.writeText(text);
          return true;
        } catch (err) { console.error("Clipboard API failed:", err); }
      }
      try {
        const textArea = document.createElement("textarea");
        textArea.value = text;
        textArea.style.position = "fixed";
        textArea.style.left = "-9999px";
        textArea.style.top = "0";
        document.body.appendChild(textArea);
        textArea.focus();
        textArea.select();
        const successful = document.execCommand('copy');
        document.body.removeChild(textArea);
        return successful;
      } catch (err) {
        console.error("Fallback copy failed:", err);
        return false;
      }
    };

    const handleDeleteReports = () => {
        confirmAction('Confirm Deleting Reports', 'Are you sure you want to delete all monthly reports? A full backup will be automatically downloaded before deletion.',
            async () => {
                setMessage({ type: 'success', text: 'Downloading backup...' });
                await handleExportFullBackup(true);
                await deleteAllReports();
                setMessage({ type: 'success', text: 'All reports have been deleted successfully.' });
            }
        );
    }
    
    const handleDeleteAllData = () => {
        confirmAction('Confirm Program Reset', 'Warning: This action will download a backup and then delete all institution and report data. This action cannot be undone.',
            async () => {
                setMessage({ type: 'success', text: 'Downloading backup...' });
                await handleExportFullBackup(true);
                await deleteAllData();
                setMessage({ type: 'success', text: 'The program has been reset successfully.' });
            }
        );
    }

    const handleLoadMockData = () => {
        confirmAction('Confirm Loading Mock Data', 'Warning: This will replace all current data with test data. Are you sure?',
            async () => { 
                loadMockData();
                setMessage({ type: 'success', text: 'Mock data loaded successfully. Refreshing list...' });
            }
        );
    };
    
    const handleDownloadImportTemplate = () => {
        exportSheetTemplate('Institutions_Import_Template');
        setMessage({ type: 'success', text: '✅ Template download has started.' });
    };

    const handleExportPopulationAndInstitutions = () => {
        const institutions = users.filter(u => u.role === UserRole.INSTITUTION);
        
        // 1. Institutions Sheet
        const instRows = institutions.map(i => ({
            id: i.id,
            willayat: i.state || '',
            'name of Institution': i.name
        }));
        
        // 2. Population Sheet
        const popRows: any[] = [];
        institutions.forEach(inst => {
            const populations = inst.population || {};
            const years = Object.keys(populations).map(Number).sort((a,b) => a-b);
            
            if (years.length > 0) {
                years.forEach(y => {
                    popRows.push({
                        InstitutionId: inst.id,
                        year: y,
                        population: populations[y]
                    });
                });
            } else {
                popRows.push({
                    InstitutionId: inst.id,
                    year: new Date().getFullYear(),
                    population: 0
                });
            }
        });
        
        const wb = XLSX.utils.book_new();
        const wsInst = XLSX.utils.json_to_sheet(instRows);
        const wsPop = XLSX.utils.json_to_sheet(popRows);
        
        XLSX.utils.book_append_sheet(wb, wsInst, 'Institutions');
        XLSX.utils.book_append_sheet(wb, wsPop, 'Population');
        
        XLSX.writeFile(wb, `Institutions_and_Population_Data.xlsx`);
        setMessage({ type: 'success', text: '✅ Institutions and population sheets have been exported.' });
    };

    const handleLogoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (!file || !setCustomLogo) return;
        setMessage({ type: 'success', text: 'Processing logo...' });
        resizeImage(file, 200, 200, 0.9, (dataUrl) => {
            if (dataUrl) {
                setCustomLogo(dataUrl);
                setMessage({ type: 'success', text: 'Logo updated successfully.' });
            } else {
                setMessage({ type: 'error', text: 'Failed to process logo.' });
            }
        });
        e.target.value = '';
    };
    
    const handleResetLogo = () => {
        if (setCustomLogo) {
            confirmAction('Confirm Resetting to Default Logo', 'Are you sure you want to revert to the default logo?',
                async () => {
                    setCustomLogo(null);
                    setMessage({ type: 'success', text: 'Default logo has been restored.' });
                }
            );
        }
    }
    
    const handleFileImport = (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (!file) return;

        confirmAction('Confirm Institution Import', 'This will add or update institutions. Name and Wilayat are mandatory. Population data is optional. Continue?',
            async () => { 
                const reader = new FileReader();
                reader.onload = (event) => {
                    try {
                        const data = event.target?.result;
                        const workbook = XLSX.read(data, { type: 'array' });
                        
                        const instSheet = workbook.Sheets['Institutions'] || workbook.Sheets[workbook.SheetNames[0]];
                        const popSheet = workbook.Sheets['Population'];
                        
                        const instJson = XLSX.utils.sheet_to_json(instSheet);
                        const popJson = popSheet ? XLSX.utils.sheet_to_json(popSheet) : [];
                        
                        const excelDataMap = new Map<string, { state?: string, id?: number, populations: Record<number, number> }>();

                        instJson.forEach((row: any) => {
                            const name = (row['name of Institution'] || row['Institution'] || row['Name'])?.toString().trim();
                            const id = row['id'] ? Number(row['id']) : undefined;
                            const willayat = (row['willayat'] || row['State'])?.toString().trim();

                            if (name) {
                                if (!excelDataMap.has(name)) {
                                    excelDataMap.set(name, { state: willayat, id, populations: {} });
                                }
                            }
                        });

                        popJson.forEach((row: any) => {
                            const instId = Number(row['InstitutionId'] || row['institutionId'] || row['id']);
                            const year = Number(row['year'] || row['Year']);
                            const population = Number(row['population'] || row['Population']);
                            
                            if (!isNaN(instId) && !isNaN(year) && !isNaN(population)) {
                                for (let [name, entry] of excelDataMap.entries()) {
                                    if (entry.id === instId) {
                                        entry.populations[year] = population;
                                    }
                                }
                            }
                        });
                        
                        let addedCount = 0;
                        let updatedCount = 0;

                        excelDataMap.forEach((val, name) => {
                            let existingInst;
                            if (val.id) {
                                existingInst = users.find(u => u.id === val.id);
                            } else {
                                existingInst = users.find(u => u.role === UserRole.INSTITUTION && u.name === name);
                            }
                            
                            if (existingInst) {
                                const mergedPopulations = { ...(existingInst.population || {}), ...val.populations };
                                updateInstitution({ 
                                    ...existingInst, 
                                    state: val.state || existingInst.state,
                                    population: mergedPopulations,
                                    updatedAt: Date.now() 
                                });
                                updatedCount++;
                            } else {
                                // حتى لو بيانات السكان خالية، نقوم بإضافة المؤسسة
                                addInstitution(name, val.state, val.populations);
                                addedCount++;
                            }
                        });
                        
                        setMessage({ type: 'success', text: `✅ Added ${addedCount}, 🔄 Updated ${updatedCount} institutions.` });

                    } catch (error) {
                        console.error(error);
                        setMessage({ type: 'error', text: 'Error reading Excel file. Ensure it follows the required format.' });
                    }
                };
                reader.readAsArrayBuffer(file);
            }
        );
        e.target.value = '';
    };

    const handleExportFullBackup = async (isSilent: boolean = false) => { 
        if (!context) return;
        if(!isSilent) setMessage({ type: 'success', text: 'Exporting full backup...' });
        exportFullBackup({ ...context, users: context.users, reports: context.reports, students: [], halaqas: [], evaluations: [], firebaseConfig: context.firebaseConfig }, 'EPI_Full_Backup'); 
        if(!isSilent) setMessage({ type: 'success', text: '✅ Full backup exported.' });
    };

    const handleImportFullBackup = (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (!file || !handleImportFullBackupFile) return;
        
        confirmAction('Confirm Full Backup Restore', 'Warning: This will replace all current program data. Institutions without population data will be preserved. Continue?',
            async () => { 
                try {
                    setMessage({ type: 'success', text: 'Importing data...' });
                    const importedData = await importFullBackup(file);
                    handleImportFullBackupFile(importedData);
                    setMessage({ type: 'success', text: 'Full backup imported successfully.' });
                } catch (error: any) {
                    setMessage({ type: 'error', text: error.message || 'Failed to import file.' });
                }
                e.target.value = '';
            }
        );
    };

    const handleSaveAppName = () => {
        if (!appNameInput.trim()) {
            setMessage({ type: 'error', text: 'Program name cannot be empty.' });
            return;
        }
        setAppName(appNameInput.trim());
        setMessage({ type: 'success', text: 'Program name saved successfully.' });
    };

    const handleResetAppName = () => {
        confirmAction('Confirm Resetting Program Name', 'Are you sure you want to reset the program name to its default?',
            async () => { 
                setAppName(DEFAULT_APP_NAME);
                setMessage({ type: 'success', text: 'Default program name has been restored.' });
            }
        );
    };
    
    const handleSaveFirebaseConfig = () => {
        if (!setFirebaseConfig) return;
        try {
            // Using smart parser
            const parsedConfig = parseFirebaseConfigString(firebaseConfigInput);
            
            if (!parsedConfig || !parsedConfig.apiKey || !parsedConfig.databaseURL) {
                setMessage({ type: 'error', text: 'Could not extract valid Firebase config. Please paste the full code snippet.' });
                return;
            }
            
            setFirebaseConfig(parsedConfig);
            // Format nicely for display
            setFirebaseConfigInput(JSON.stringify(parsedConfig, null, 2));
            setMessage({ type: 'success', text: 'Firebase config saved successfully. Reconnecting now.' });
        } catch (e) {
            setMessage({ type: 'error', text: 'Invalid format. Try copying the entire code block from Firebase Console.' });
        }
    };

    const handleClearFirebaseConfig = () => {
        if (!setFirebaseConfig) return;
        confirmAction('Confirm Clearing Firebase Config', 'Are you sure you want to clear Firebase settings? The app will switch to local mode and will not connect to the cloud database.',
            async () => {
                setFirebaseConfig(null);
                setFirebaseConfigInput('');
                setMessage({ type: 'success', text: 'Firebase config cleared. The app is now in local mode.' });
            }
        );
    };

    const handleDownloadDistributableEmpty = async () => {
        try {
            setMessage({ type: 'success', text: 'Preparing single HTML file (New App)...' });
            // Explicitly set firebaseConfig to null for empty version to trigger setup wizard on load
            await generateAndDownloadDistributableHtml({ 
                users: INITIAL_USERS, 
                reports: [], 
                students: [], 
                halaqas: [], 
                evaluations: [], 
                customLogo: null,
                supervisorPassword: '123',
                immunizationPassword: '12345',
                appName: appName,
                firebaseConfig: null, 
                isDistributable: true,
                isPublishedConnected: false
            }, 'empty');
            setMessage({ type: 'success', text: '✅ Single HTML file downloaded successfully.' });
        } catch (e) { setMessage({ type: 'error', text: 'Error creating the version.' }); }
    };

    const handleDownloadDistributableConnected = async () => {
        try {
            setMessage({ type: 'success', text: 'Preparing single HTML file (With Data)...' });
            
            // STRICTLY SANITIZE DATA: Use JSON parse/stringify to break any references, functions, or circular dependencies
            // This is crucial for preventing freezing in the distributed app
            const safeUsers = JSON.parse(JSON.stringify(context.users));
            const safeReports = JSON.parse(JSON.stringify(context.reports));
            const safeConfig = firebaseConfig ? JSON.parse(JSON.stringify(firebaseConfig)) : null;

            const cleanData: FullBackupData = {
                users: safeUsers,
                reports: safeReports,
                students: [],
                halaqas: [],
                evaluations: [],
                customLogo: context.customLogo,
                supervisorPassword: context.supervisorPassword,
                immunizationPassword: context.immunizationPassword,
                appName: context.appName,
                firebaseConfig: safeConfig,
                isDistributable: true,
                isPublishedConnected: true
            };

            await generateAndDownloadDistributableHtml(cleanData, 'snapshot');
            setMessage({ type: 'success', text: '✅ Single HTML file with data downloaded successfully.' });
        } catch (e) { setMessage({ type: 'error', text: 'Error creating the version.' }); }
    };

    const handleCopyHtml = async (type: 'empty' | 'connected') => {
        try {
            const config = type === 'empty' ? null : firebaseConfig;
            
            let dataToCopy: FullBackupData;
            
            if (type === 'empty') {
                 dataToCopy = {
                    users: INITIAL_USERS,
                    reports: [],
                    students: [],
                    halaqas: [],
                    evaluations: [],
                    customLogo: null,
                    supervisorPassword: '123',
                    immunizationPassword: '12345',
                    appName: appName,
                    firebaseConfig: null,
                    isDistributable: true,
                    isPublishedConnected: false
                };
            } else {
                // Strict sanitization here as well
                const safeUsers = JSON.parse(JSON.stringify(context.users));
                const safeReports = JSON.parse(JSON.stringify(context.reports));
                const safeConfig = config ? JSON.parse(JSON.stringify(config)) : null;

                dataToCopy = {
                    users: safeUsers,
                    reports: safeReports,
                    students: [],
                    halaqas: [],
                    evaluations: [],
                    customLogo: context.customLogo,
                    supervisorPassword: context.supervisorPassword,
                    immunizationPassword: context.immunizationPassword,
                    appName: context.appName,
                    firebaseConfig: safeConfig,
                    isDistributable: true,
                    isPublishedConnected: true
                };
            }

            const htmlString = await getDistributableHtmlString(dataToCopy, type === 'empty' ? 'empty' : 'snapshot');
            const success = await copyToClipboard(htmlString);
            if (success) {
                setCopyState(type);
                setTimeout(() => setCopyState('idle'), 3000);
                setMessage({ type: 'success', text: `✅ HTML code for the ${type === 'empty' ? 'blank' : 'connected'} version copied successfully.` });
            }
        } catch (e) {
            setMessage({ type: 'error', text: 'Failed to copy code.' });
        }
    };

    const handleInputFocus = (e: React.FocusEvent<HTMLInputElement | HTMLTextAreaElement>) => {
        if (window.innerWidth < 768) { 
            setTimeout(() => {
                e.target.scrollIntoView({ behavior: 'smooth', block: 'start' }); 
            }, 250); 
        }
    };

    return (
        <div className="bg-white p-6 sm:p-8 rounded-xl shadow-lg dark:bg-gray-800">
            {confirmationModal.isOpen && (
                <Modal title={confirmationModal.title} onClose={handleCancel} hideDefaultCloseButton={isProcessing}>
                    <p className="dark:text-gray-200 text-center text-lg font-bold py-4">{confirmationModal.message}</p>
                    <div className="flex justify-center gap-4 mt-4 pt-4 border-t dark:border-gray-700">
                        <button onClick={handleCancel} disabled={isProcessing} className={`px-6 py-2 bg-gray-200 text-gray-800 rounded-lg font-bold hover:bg-gray-300 dark:bg-gray-700 dark:text-gray-200 dark:hover:bg-gray-600 ${isProcessing ? 'opacity-50 cursor-not-allowed' : ''}`}>Cancel</button>
                        <button onClick={handleConfirm} disabled={isProcessing} className={`px-6 py-2 bg-red-600 text-white rounded-lg font-bold hover:bg-red-700 ${isProcessing ? 'opacity-50 cursor-not-allowed' : ''}`}>{isProcessing ? 'Processing...' : 'Confirm'}</button>
                    </div>
                </Modal>
            )}

            <h3 className="text-2xl font-bold text-green-900 mb-6 dark:text-green-300">Settings</h3>

            <div className="flex flex-wrap border-b border-gray-200 mb-6 dark:border-gray-700">
                <button className={`px-4 py-2 font-medium text-sm sm:text-base focus:outline-none sm:whitespace-nowrap transition-colors ${activeSettingsView === 'main' ? 'text-green-700 border-b-2 border-green-700 dark:text-green-300 dark:border-green-400' : 'text-gray-500 hover:text-green-700 dark:text-gray-400 dark:hover:text-green-300'}`} onClick={() => setActiveSettingsView('main')}>Main Settings</button>
                <button className={`px-4 py-2 font-medium text-sm sm:text-base focus:outline-none sm:whitespace-nowrap transition-colors ${activeSettingsView === 'customization' ? 'text-green-700 border-b-2 border-green-700 dark:text-green-300 dark:border-green-400' : 'text-gray-500 hover:text-green-700 dark:text-gray-400 dark:hover:text-green-300'}`} onClick={() => setActiveSettingsView('customization')}>Customization</button>
            </div>

            {message && <div className={`p-4 mb-6 rounded-lg whitespace-pre-line text-center font-bold ${message.type === 'success' ? 'bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200' : message.type === 'error' ? 'bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-200' : 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900 dark:text-yellow-200'}`}>{message.text}</div>}

            {activeSettingsView === 'main' && (
                <div className="space-y-8 animate-fade-in">
                    {/* Always visible logic for Firebase Config in Distributed Mode */}
                    {isDistributable && (
                         <div className={`p-6 rounded-lg border ${!isPublishedConnected ? 'bg-indigo-50 border-indigo-200 dark:bg-indigo-900/30 dark:border-indigo-800' : 'bg-gray-50 border-gray-200 dark:bg-gray-700/50 dark:border-gray-600'}`}>
                            <h4 className="text-lg font-semibold text-indigo-900 mb-4 dark:text-indigo-200">Firebase Configuration</h4>
                            <p className="text-sm text-indigo-700 mb-4 dark:text-indigo-300">
                                {isPublishedConnected 
                                    ? "Your app is currently connected to a database." 
                                    : "Link this app to your own Firebase database to enable sync."}
                            </p>
                            <label htmlFor="firebase-config" className="block text-sm font-medium text-gray-700 mb-1 dark:text-gray-200">Paste Firebase Code</label>
                            <textarea
                                id="firebase-config"
                                ref={firebaseConfigTextAreaRef}
                                value={firebaseConfigInput}
                                onChange={(e) => setFirebaseConfigInput(e.target.value)}
                                className="input-style w-full font-mono text-xs"
                                rows={6}
                                placeholder="Paste the const firebaseConfig = { ... } code block here"
                                onFocus={handleInputFocus}
                            ></textarea>
                            <div className="flex gap-3 mt-4">
                                <button onClick={handleSaveFirebaseConfig} className="px-4 py-2 bg-green-600 text-white rounded-md hover:bg-green-700 transition-colors">Save & Connect</button>
                                {firebaseConfig && (
                                    <button onClick={handleClearFirebaseConfig} className="px-4 py-2 bg-red-600 text-white rounded-md hover:bg-red-700 transition-colors">Disconnect (Go Offline)</button>
                                )}
                            </div>
                        </div>
                    )}

                     <div className="bg-gray-50 p-6 rounded-lg border border-gray-200 dark:bg-gray-700 dark:border-gray-600">
                        <h4 className="text-lg font-semibold text-gray-800 mb-4 dark:text-gray-200">Data Management</h4>
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                            <div className="space-y-4">
                                <h5 className="font-medium text-gray-700 dark:text-gray-300 border-b pb-2 dark:border-gray-500">Import & Export</h5>
                                <div className="flex flex-col gap-2">
                                    <button onClick={handleDownloadImportTemplate} className="w-full text-left px-4 py-2 bg-white border border-gray-300 rounded-md hover:bg-gray-50 transition-colors dark:bg-gray-600 dark:border-gray-500 dark:text-gray-200 dark:hover:bg-gray-500">📄 Download Template (Excel)</button>
                                    <button onClick={handleExportPopulationAndInstitutions} className="w-full text-left px-4 py-2 bg-white border border-gray-300 rounded-md hover:bg-gray-50 transition-colors dark:bg-gray-600 dark:border-gray-500 dark:text-gray-200 dark:hover:bg-gray-500">📤 Export Population & Institution</button>
                                    <label className="w-full cursor-pointer text-left px-4 py-2 bg-green-50 border border-green-300 rounded-md hover:bg-green-100 transition-colors dark:bg-green-900/30 dark:border-green-800 dark:text-green-200 dark:hover:bg-green-800">📥 Import from Excel<input type="file" accept=".xlsx, .xls" onChange={handleFileImport} className="hidden" /></label>
                                </div>
                            </div>
                            <div className="space-y-4">
                                <h5 className="font-medium text-gray-700 dark:text-gray-300 border-b pb-2 dark:border-gray-500">Full Backup</h5>
                                <div className="flex flex-col gap-2">
                                    <button onClick={() => handleExportFullBackup(false)} className="w-full text-left px-4 py-2 bg-blue-50 border border-blue-200 text-blue-800 rounded-md hover:bg-blue-100 transition-colors dark:bg-blue-900 dark:border-blue-800 dark:text-blue-200 dark:hover:bg-blue-800">💾 Export Full Backup</button>
                                    <label className="w-full cursor-pointer text-left px-4 py-2 bg-blue-50 border border-blue-200 text-blue-800 rounded-md hover:bg-blue-100 transition-colors dark:bg-blue-900 dark:border-blue-800 dark:text-blue-200 dark:hover:bg-blue-800">📂 Restore from Backup<input type="file" accept=".xlsx" onChange={handleImportFullBackup} className="hidden" /></label>
                                </div>
                            </div>
                         </div>
                        <div className="mt-8 pt-6 border-t border-gray-300 dark:border-gray-500">
                            <h5 className="font-medium text-red-700 mb-4 dark:text-red-400 text-center">Danger Zone</h5>
                            <div className="flex flex-col sm:flex-row gap-4">
                                <button onClick={handleDeleteReports} className="flex-1 px-4 py-3 bg-red-100 text-red-700 border border-red-200 rounded-md hover:bg-red-200 transition-colors font-semibold dark:bg-red-900 dark:border-red-800 dark:text-red-200 dark:hover:bg-red-800">🗑️ Delete All Reports</button>
                                <button onClick={handleDeleteAllData} className="flex-1 px-4 py-3 bg-red-600 text-white rounded-md hover:bg-red-700 transition-colors font-semibold shadow-sm">⚠️ Reset Entire Program</button>
                            </div>
                        </div>
                    </div>
                </div>
            )}

            {activeSettingsView === 'customization' && (
                <div className="animate-fade-in space-y-8">
                    <div className="bg-gray-50 p-6 rounded-lg border border-gray-200 dark:bg-gray-700 dark:border-gray-600">
                        <h4 className="text-lg font-semibold text-gray-800 mb-4 dark:text-gray-200 text-center">Program Name</h4>
                        <div className="flex flex-col sm:flex-row gap-3">
                            <input ref={appNameInputRef} type="text" value={appNameInput} onChange={(e) => setAppNameInput(e.target.value)} className="input-style flex-grow" onFocus={handleInputFocus}/>
                            <button onClick={handleSaveAppName} className="px-6 py-2 bg-green-600 text-white rounded-lg font-bold hover:bg-green-700 transition-colors">Save Name</button>
                            <button onClick={handleResetAppName} className="px-6 py-2 bg-gray-200 text-gray-700 rounded-lg font-bold hover:bg-gray-300 transition-colors dark:bg-gray-600 dark:text-gray-200 dark:hover:bg-gray-500">Restore Default</button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
};
