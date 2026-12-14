
declare const XLSX: any;

export const exportSheetTemplate = (fileName: string) => {
    // 1. Institutions Sheet
    const instHeaders = [
        ['id', 'willayat', 'name of Institution']
    ];
    // Example row
    const instData = [
        [2, 'Willayat Name', 'Sample Health Center']
    ];
    const wsInst = XLSX.utils.aoa_to_sheet([...instHeaders, ...instData]);

    // 2. Population Sheet
    const popHeaders = [
        ['InstitutionId', 'year', 'population']
    ];
    // Example row
    const popData = [
        [2, 2024, 1500]
    ];
    const wsPop = XLSX.utils.aoa_to_sheet([...popHeaders, ...popData]);

    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, wsInst, 'Institutions');
    XLSX.utils.book_append_sheet(wb, wsPop, 'Population');
    
    // Formatting
    const wscols = [{ wch: 15 }, { wch: 25 }, { wch: 35 }];
    wsInst['!cols'] = wscols;
    wsPop['!cols'] = [{ wch: 15 }, { wch: 10 }, { wch: 15 }];

    XLSX.writeFile(wb, `${fileName}.xlsx`);
};
