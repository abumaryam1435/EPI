
import { FullBackupData, UserRole, MonthlyReport, User } from '../types';
declare const XLSX: any;

const getUniqueKeys = (data: any[], preferredOrder: string[] = []) => {
    const keys = new Set<string>();
    data.forEach(item => {
        Object.keys(item).forEach(k => keys.add(k));
    });
    const sortedKeys: string[] = [];
    preferredOrder.forEach(k => {
        if (keys.has(k)) {
            sortedKeys.push(k);
            keys.delete(k);
        }
    });
    return [...sortedKeys, ...Array.from(keys).sort()];
};

export const exportFullBackup = (data: FullBackupData, fileName: string) => {
    const wb = XLSX.utils.book_new();

    const institutionsOnly = data.users.filter(u => u.role === UserRole.INSTITUTION);
    const userKeys = ['id', 'name', 'role', 'state', 'pin'];
    let usersHeaders = getUniqueKeys(institutionsOnly, userKeys);
    usersHeaders = usersHeaders.filter(h => h !== 'population');

    const usersData = institutionsOnly.map(u => {
        const row: any = {};
        usersHeaders.forEach(h => {
            row[h] = (u as any)[h] ?? '';
        });
        return row;
    });
    const wsUsers = XLSX.utils.json_to_sheet(usersData, { header: usersHeaders });
    XLSX.utils.book_append_sheet(wb, wsUsers, 'Institutions_List');

    const popRows: any[] = [];
    institutionsOnly.forEach(inst => {
        const populations = inst.population || {};
        Object.entries(populations).forEach(([year, count]) => {
            popRows.push({
                InstitutionId: inst.id,
                year: Number(year),
                population: Number(count)
            });
        });
    });
    const wsPop = XLSX.utils.json_to_sheet(popRows, { header: ['InstitutionId', 'year', 'population'] });
    XLSX.utils.book_append_sheet(wb, wsPop, 'Population_Data');

    if (data.reports && data.reports.length > 0) {
        const reportPreferredKeys = ['id', 'institutionId', 'year', 'month', 'entryPerson', 'updatedAt', 'targetMonth'];
        const reportHeaders = getUniqueKeys(data.reports, reportPreferredKeys);
        const wsReports = XLSX.utils.json_to_sheet(data.reports, { header: reportHeaders });
        XLSX.utils.book_append_sheet(wb, wsReports, 'Monthly_Reports');
    }

    const authData = [
        ['Role', 'Access Password / PIN'],
        ['Main Supervisor', data.supervisorPassword || '123'],
        ['Immunization Dept', data.immunizationPassword || '12345']
    ];
    const wsAuth = XLSX.utils.aoa_to_sheet(authData);
    XLSX.utils.book_append_sheet(wb, wsAuth, 'Auth_Credentials');

    const settingsRows = [
        ['Setting Name', 'Value'],
        ['Application Name', data.appName || ''],
        ['Backup Date', new Date().toLocaleString()]
    ];
    const wsSettings = XLSX.utils.aoa_to_sheet(settingsRows);
    XLSX.utils.book_append_sheet(wb, wsSettings, 'App_Settings');

    XLSX.writeFile(wb, `${fileName}_${new Date().toISOString().split('T')[0]}.xlsx`);
};

export const importFullBackup = (file: File): Promise<FullBackupData> => {
    return new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = (e) => {
            try {
                const data = e.target?.result;
                const workbook = XLSX.read(data, { type: 'array' });
                const imported: Partial<FullBackupData> = { 
                    users: [], reports: [], students: [], halaqas: [], evaluations: [] 
                };

                // 1. Load Institutions from Excel
                const instSheet = workbook.Sheets['Institutions_List'] || workbook.Sheets['Institutions'] || workbook.Sheets[workbook.SheetNames[0]];
                let parsedUsers: User[] = [];
                if (instSheet) {
                    const rows = XLSX.utils.sheet_to_json(instSheet);
                    parsedUsers = rows.filter((r:any) => r.name || r.Name || r['name of Institution']).map((r: any, index) => {
                        const idValue = r.id || r.Id || r.InstitutionId || (Date.now() + index);
                        return {
                            ...r,
                            id: Number(idValue),
                            name: (r.name || r.Name || r['name of Institution'] || '').toString().trim(),
                            state: (r.state || r.State || r.willayat || '').toString().trim(),
                            role: r.role || UserRole.INSTITUTION,
                            population: {}, 
                            updatedAt: r.updatedAt || Date.now()
                        };
                    });
                }

                // 2. Ensure Supervisor exists WITHOUT deleting institution with ID 1
                const existingSupervisor = parsedUsers.find(u => u.role === UserRole.SUPERVISOR);
                if (!existingSupervisor) {
                    // Check if ID 1 is taken by an institution
                    const isId1Taken = parsedUsers.some(u => Number(u.id) === 1);
                    const supervisorId = isId1Taken ? 0 : 1; // Use 0 as fallback if 1 is taken
                    const defaultSupervisor: User = { 
                        id: supervisorId, 
                        name: 'Main Supervisor', 
                        role: UserRole.SUPERVISOR, 
                        updatedAt: Date.now() 
                    };
                    parsedUsers.push(defaultSupervisor);
                }
                imported.users = parsedUsers;

                // 3. Import Population Data (Optional)
                const popSheet = workbook.Sheets['Population_Data'] || workbook.Sheets['Population'];
                if (popSheet && imported.users) {
                    const popRows = XLSX.utils.sheet_to_json(popSheet);
                    popRows.forEach((row: any) => {
                        const instId = Number(row.InstitutionId || row.institutionId || row.id);
                        const year = Number(row.year || row.Year);
                        const count = Number(row.population || row.Population);
                        const user = imported.users?.find(u => u.id === instId);
                        if (user && !isNaN(year) && !isNaN(count)) {
                            if (!user.population) user.population = {};
                            user.population[year] = count;
                        }
                    });
                }

                // 4. Import Monthly Reports
                const reportSheet = workbook.Sheets['Monthly_Reports'] || workbook.Sheets['Reports'];
                if (reportSheet) {
                    const rows = XLSX.utils.sheet_to_json(reportSheet);
                    imported.reports = rows.map((r: any) => {
                        const report = { ...r };
                        ['id', 'institutionId', 'year', 'month', 'updatedAt'].forEach(k => {
                            if(report[k] !== undefined) report[k] = Number(report[k]);
                        });
                        return report as MonthlyReport;
                    });
                }
                
                // 5. Import Credentials
                if (workbook.Sheets['Auth_Credentials']) {
                    const rows = XLSX.utils.sheet_to_json(workbook.Sheets['Auth_Credentials'], { header: 1 }) as any[][];
                    rows.forEach(row => {
                        if (row[0] === 'Main Supervisor') imported.supervisorPassword = String(row[1]);
                        if (row[0] === 'Immunization Dept') imported.immunizationPassword = String(row[1]);
                    });
                }

                // 6. Import App Settings
                if (workbook.Sheets['App_Settings']) {
                    const rows = XLSX.utils.sheet_to_json(workbook.Sheets['App_Settings'], { header: 1 }) as any[][];
                    rows.forEach(row => {
                        if (row[0] === 'Application Name') imported.appName = row[1];
                    });
                }
                
                resolve(imported as FullBackupData);
            } catch (err) { 
                console.error("Import Error:", err);
                reject(new Error("Error parsing backup file.")); 
            }
        };
        reader.readAsArrayBuffer(file);
    });
};
