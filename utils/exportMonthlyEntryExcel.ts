import XLSX from 'xlsx-js-style';

export interface ExcelPage2GroupItem {
    label: string;
    keyIndex: number;
}

export interface ExcelPage2Group {
    monthKey: string;
    items: ExcelPage2GroupItem[];
}

export type ExcelChildImmunizationItem =
    | { type: 'normal'; label: string; key: string }
    | { type: 'merged_gt1_only'; label: string; key: string }
    | { type: 'grouped'; label: string; key: string; rows: { label: string; key: string }[] };

export interface ExcelInfluenzaCriterionItem {
    label: string;
    keyIndex: number;
}

export interface ExcelOtherEpiHeaderCell {
    text: string;
    rowSpan?: number;
    colSpan?: number;
    isOthers?: boolean;
}

export interface MonthlyEntryExcelParams {
    institutionName: string;
    reportingMonthLabel: string;
    selectedMonth: number;
    selectedYear: number;
    targetMonth: string;
    formData: Record<string, string | number>;
    vaccineRows: { label: string; name: string }[];
    activePage2Groups: ExcelPage2Group[];
    activeChildImmunizationData: ExcelChildImmunizationItem[];
    adultImmunizationRows: { label: string; key: string }[];
    activeInfluenzaCriteria: ExcelInfluenzaCriterionItem[];
    activeUsedVialsVaccines: string[];
    activeOtherEpiConfig: {
        keys: string[];
        headers: (ExcelOtherEpiHeaderCell | null)[][];
    };
}

const THIN_BORDER = {
    top: { style: 'thin', color: { rgb: 'FF000000' } },
    bottom: { style: 'thin', color: { rgb: 'FF000000' } },
    left: { style: 'thin', color: { rgb: 'FF000000' } },
    right: { style: 'thin', color: { rgb: 'FF000000' } },
};

const STYLES = {
    bannerTitle: {
        font: { name: 'Arial', sz: 14, bold: true, color: { rgb: 'FFFFFFFF' } },
        fill: { fgColor: { rgb: 'FF065F46' } },
        alignment: { horizontal: 'center', vertical: 'center', wrapText: true },
        border: THIN_BORDER,
    },
    bannerSub: {
        font: { name: 'Arial', sz: 11, bold: true, color: { rgb: 'FF064E3B' } },
        fill: { fgColor: { rgb: 'FFD1FAE5' } },
        alignment: { horizontal: 'center', vertical: 'center', wrapText: true },
        border: THIN_BORDER,
    },
    amber200Center: {
        font: { name: 'Arial', sz: 10, bold: true, color: { rgb: 'FF000000' } },
        fill: { fgColor: { rgb: 'FFFDE68A' } },
        alignment: { horizontal: 'center', vertical: 'center', wrapText: true },
        border: THIN_BORDER,
    },
    amber200Left: {
        font: { name: 'Arial', sz: 10, bold: true, color: { rgb: 'FF000000' } },
        fill: { fgColor: { rgb: 'FFFDE68A' } },
        alignment: { horizontal: 'left', vertical: 'center', wrapText: true },
        border: THIN_BORDER,
    },
    amber100Center: {
        font: { name: 'Arial', sz: 9, bold: true, color: { rgb: 'FF000000' } },
        fill: { fgColor: { rgb: 'FFFEF3C7' } },
        alignment: { horizontal: 'center', vertical: 'center', wrapText: true },
        border: THIN_BORDER,
    },
    amber100Left: {
        font: { name: 'Arial', sz: 9, bold: true, color: { rgb: 'FF000000' } },
        fill: { fgColor: { rgb: 'FFFEF3C7' } },
        alignment: { horizontal: 'left', vertical: 'center', wrapText: true },
        border: THIN_BORDER,
    },
    amber50Center: {
        font: { name: 'Arial', sz: 9, bold: true, color: { rgb: 'FF000000' } },
        fill: { fgColor: { rgb: 'FFFFFBEB' } },
        alignment: { horizontal: 'center', vertical: 'center', wrapText: true },
        border: THIN_BORDER,
    },
    amber50Left: {
        font: { name: 'Arial', sz: 9, bold: true, color: { rgb: 'FF000000' } },
        fill: { fgColor: { rgb: 'FFFFFBEB' } },
        alignment: { horizontal: 'left', vertical: 'center', wrapText: true },
        border: THIN_BORDER,
    },
    whiteLeftBold: {
        font: { name: 'Arial', sz: 9, bold: true, color: { rgb: 'FF000000' } },
        fill: { fgColor: { rgb: 'FFFFFFFF' } },
        alignment: { horizontal: 'left', vertical: 'center', wrapText: true },
        border: THIN_BORDER,
    },
    whiteCenter: {
        font: { name: 'Arial', sz: 10, bold: true, color: { rgb: 'FF000000' } },
        fill: { fgColor: { rgb: 'FFFFFFFF' } },
        alignment: { horizontal: 'center', vertical: 'center', wrapText: true },
        border: THIN_BORDER,
    },
    whiteLeftWrap: {
        font: { name: 'Arial', sz: 10, bold: false, color: { rgb: 'FF000000' } },
        fill: { fgColor: { rgb: 'FFFFFFFF' } },
        alignment: { horizontal: 'left', vertical: 'top', wrapText: true },
        border: THIN_BORDER,
    },
    gray200Center: {
        font: { name: 'Arial', sz: 10, bold: true, color: { rgb: 'FF000000' } },
        fill: { fgColor: { rgb: 'FFE5E7EB' } },
        alignment: { horizontal: 'center', vertical: 'center', wrapText: true },
        border: THIN_BORDER,
    },
    gray100Left: {
        font: { name: 'Arial', sz: 9, bold: true, color: { rgb: 'FF000000' } },
        fill: { fgColor: { rgb: 'FFF3F4F6' } },
        alignment: { horizontal: 'left', vertical: 'center', wrapText: true },
        border: THIN_BORDER,
    },
    gray100Center: {
        font: { name: 'Arial', sz: 10, bold: true, color: { rgb: 'FF000000' } },
        fill: { fgColor: { rgb: 'FFF3F4F6' } },
        alignment: { horizontal: 'center', vertical: 'center', wrapText: true },
        border: THIN_BORDER,
    },
};

const stripHtml = (html: string | number | undefined): string => {
    if (html === undefined || html === null || html === '') return '';
    return String(html)
        .replace(/<br\s*\/?>/gi, '\n')
        .replace(/<\/(p|div|li|tr)>/gi, '\n')
        .replace(/<li>/gi, '• ')
        .replace(/<[^>]+>/g, '')
        .replace(/&nbsp;/gi, ' ')
        .replace(/&amp;/gi, '&')
        .replace(/&lt;/gi, '<')
        .replace(/&gt;/gi, '>')
        .replace(/\n{3,}/g, '\n\n')
        .trim();
};

const toCellValue = (val: string | number | undefined | null): string | number => {
    if (val === undefined || val === null || val === '') return '';
    if (typeof val === 'number') return val;
    const trimmed = String(val).trim();
    if (trimmed === '') return '';
    return trimmed;
};

const toNumericOrEmpty = (val: string | number | undefined | null): string | number => {
    if (val === undefined || val === null || val === '') return '';
    if (typeof val === 'number') return val;
    const num = Number(val);
    return !isNaN(num) && String(val).trim() !== '' ? num : String(val);
};

class StyledSheetBuilder {
    ws: Record<string, any> = {};
    merges: Array<{ s: { r: number; c: number }; e: { r: number; c: number } }> = [];
    rowHeights: Record<number, number> = {};
    maxRow = 0;
    maxCol = 0;

    setCell(r: number, c: number, value: string | number, style: any) {
        const ref = XLSX.utils.encode_cell({ r, c });
        const isNum = typeof value === 'number' && !isNaN(value);
        this.ws[ref] = {
            v: value,
            t: isNum ? 'n' : 's',
            s: style,
        };
        if (r > this.maxRow) this.maxRow = r;
        if (c > this.maxCol) this.maxCol = c;
    }

    setMerged(r1: number, c1: number, r2: number, c2: number, value: string | number, style: any) {
        if (r2 > r1 || c2 > c1) {
            this.merges.push({ s: { r: r1, c: c1 }, e: { r: r2, c: c2 } });
        }
        for (let r = r1; r <= r2; r++) {
            for (let c = c1; c <= c2; c++) {
                this.setCell(r, c, r === r1 && c === c1 ? value : '', style);
            }
        }
    }

    setRowHeight(r: number, hpt: number) {
        this.rowHeights[r] = Math.max(this.rowHeights[r] || 0, hpt);
    }

    build(colWidths: number[]) {
        this.ws['!ref'] = XLSX.utils.encode_range({
            s: { r: 0, c: 0 },
            e: { r: this.maxRow, c: Math.max(this.maxCol, colWidths.length - 1) },
        });
        this.ws['!merges'] = this.merges;
        this.ws['!cols'] = colWidths.map(wch => ({ wch }));
        const rowsArr: Array<{ hpt?: number }> = [];
        for (let r = 0; r <= this.maxRow; r++) {
            rowsArr[r] = this.rowHeights[r] ? { hpt: this.rowHeights[r] } : { hpt: 20 };
        }
        this.ws['!rows'] = rowsArr;
        this.ws['!views'] = [{ rightToLeft: false }];
        return this.ws;
    }
}

export const exportMonthlyEntryToExcel = (params: MonthlyEntryExcelParams) => {
    const {
        institutionName,
        reportingMonthLabel,
        selectedMonth,
        selectedYear,
        targetMonth,
        formData,
        vaccineRows,
        activePage2Groups,
        activeChildImmunizationData,
        adultImmunizationRows,
        activeInfluenzaCriteria,
        activeUsedVialsVaccines,
        activeOtherEpiConfig,
    } = params;

    // =========================================================================
    // SHEET 1: Page 1 (Two-column layout matching the Page 1 Entry Form)
    // Left Column: A-D (cols 0..3) | Spacer: E (col 4) | Right Column: F-J (cols 5..9)
    // =========================================================================
    const s1 = new StyledSheetBuilder();

    // Top Banner
    s1.setMerged(0, 0, 0, 9, 'Expanded Program on Immunization - Monthly Report (Page 1)', STYLES.bannerTitle);
    s1.setRowHeight(0, 28);
    s1.setMerged(
        1, 0, 1, 9,
        `Institution: ${institutionName || '-'}   |   Reporting Period: ${reportingMonthLabel}   |   Recorder: ${formData.recorder_name || '-'}`,
        STYLES.bannerSub
    );
    s1.setRowHeight(1, 22);
    s1.setRowHeight(2, 10);

    // --- LEFT COLUMN (Cols 0..3) ---
    let lRow = 3;

    // Name of Institution & Name of Recorder
    s1.setMerged(lRow, 0, lRow, 1, 'Name of Institution:', STYLES.amber50Left);
    s1.setMerged(lRow, 2, lRow, 3, institutionName || '', STYLES.whiteCenter);
    s1.setRowHeight(lRow, 22);
    lRow++;

    s1.setMerged(lRow, 0, lRow, 1, 'Name of Recorder:', STYLES.amber50Left);
    s1.setMerged(lRow, 2, lRow, 3, toCellValue(formData.recorder_name), STYLES.whiteCenter);
    s1.setRowHeight(lRow, 22);
    lRow += 2; // Spacer row

    // Primary Immunization Coverage Table (8 months)
    s1.setMerged(lRow, 0, lRow, 2, 'Target month', STYLES.amber100Left);
    s1.setCell(lRow, 3, targetMonth, STYLES.gray200Center);
    lRow++;

    const primaryRows: Array<{ label: string; key: string; isTargetPop?: boolean }> = [
        { label: 'Total on Register', key: 'total_on_register' },
        { label: 'Children who have died', key: 'children_died' },
        { label: 'Transferred out', key: 'children_transferred' },
        { label: 'Left country', key: 'children_left_country' },
        { label: 'TARGET POPULATION', key: 'target_population', isTargetPop: true },
        ...vaccineRows.map(v => ({ label: v.label, key: v.name })),
    ];

    primaryRows.forEach(row => {
        s1.setMerged(lRow, 0, lRow, 2, row.label, row.isTargetPop ? STYLES.amber200Left : STYLES.amber100Left);
        s1.setCell(
            lRow,
            3,
            toNumericOrEmpty(formData[row.key]),
            row.isTargetPop ? STYLES.gray200Center : STYLES.whiteCenter
        );
        lRow++;
    });

    // Defaulters (3 rows with merged label in col 0)
    s1.setMerged(lRow, 0, lRow + 2, 0, 'Defaulters', STYLES.amber200Left);
    const defaulterRows = [
        { label: 'Incorrect address', key: 'defaulter_incorrect_address' },
        { label: 'Not found', key: 'defaulter_not_found' },
        { label: 'Refused', key: 'defaulter_refused' },
    ];
    defaulterRows.forEach(d => {
        s1.setMerged(lRow, 1, lRow, 2, d.label, STYLES.amber100Left);
        s1.setCell(lRow, 3, toNumericOrEmpty(formData[d.key]), STYLES.whiteCenter);
        lRow++;
    });

    s1.setMerged(lRow, 0, lRow, 2, 'TARGET POPULATION fully immunized', STYLES.amber200Left);
    s1.setCell(lRow, 3, toNumericOrEmpty(formData.tp_fully_immunized), STYLES.whiteCenter);
    lRow += 2; // Spacer row

    // Cohort Groups Table (14m, [16m for 2027+], 20m, 26m)
    s1.setCell(lRow, 0, "Children remaining in your catchment's area\nI.e. TARGET POPULATION for:", STYLES.amber100Left);
    s1.setCell(lRow, 1, 'Target population', STYLES.amber100Center);
    s1.setCell(lRow, 2, 'Target population vaccinated', STYLES.amber100Center);
    s1.setCell(lRow, 3, 'Remarks', STYLES.amber100Center);
    s1.setRowHeight(lRow, 34);
    lRow++;

    activePage2Groups.forEach(group => {
        const groupTitle = `${group.monthKey}: ${group.items.map(i => i.label).join(', ')}`;
        const groupTargetMonth = toCellValue(formData[`${group.monthKey}_target_month_str`]);
        s1.setMerged(lRow, 0, lRow, 2, groupTitle, STYLES.amber200Left);
        s1.setCell(lRow, 3, groupTargetMonth ? `Target Month: ${groupTargetMonth}` : 'Target Month:', STYLES.amber200Center);
        s1.setRowHeight(lRow, 26);
        lRow++;

        group.items.forEach(item => {
            s1.setCell(lRow, 0, item.label, STYLES.whiteLeftBold);
            s1.setCell(lRow, 1, toNumericOrEmpty(formData[`${group.monthKey}_${item.keyIndex}_target`]), STYLES.whiteCenter);
            s1.setCell(lRow, 2, toNumericOrEmpty(formData[`${group.monthKey}_${item.keyIndex}_vaccinated`]), STYLES.whiteCenter);
            s1.setCell(lRow, 3, toCellValue(formData[`${group.monthKey}_${item.keyIndex}_remarks`]), STYLES.whiteCenter);
            lRow++;
        });
    });

    // --- RIGHT COLUMN (Cols 5..9) ---
    let rRow = 3;

    // Mothers Immunization
    s1.setMerged(rRow, 5, rRow, 9, 'Mothers Immunization', STYLES.amber200Center);
    s1.setRowHeight(rRow, 22);
    rRow++;

    s1.setMerged(rRow, 5, rRow, 8, 'Vit. A (200,000 IU) given to mothers', STYLES.amber100Left);
    s1.setCell(rRow, 9, toNumericOrEmpty(formData.p3_mothers_vit_a), STYLES.whiteCenter);
    rRow++;

    s1.setMerged(rRow, 5, rRow, 8, 'MMR vaccine given to mothers', STYLES.amber100Left);
    s1.setCell(rRow, 9, toNumericOrEmpty(formData.p3_mothers_mmr), STYLES.whiteCenter);
    rRow += 2; // Spacer row

    // Child Immunization Doses
    s1.setMerged(rRow, 5, rRow, 9, 'Child Immunization Doses', STYLES.amber200Center);
    s1.setRowHeight(rRow, 22);
    rRow++;

    s1.setMerged(rRow, 5, rRow + 1, 5, 'Immunization', STYLES.amber100Center);
    s1.setMerged(rRow, 6, rRow, 7, '≤ 1 Yr', STYLES.amber100Center);
    s1.setMerged(rRow, 8, rRow, 9, '> 1 Yr', STYLES.amber100Center);
    rRow++;

    s1.setCell(rRow, 6, 'SU', STYLES.amber100Center);
    s1.setCell(rRow, 7, 'OT', STYLES.amber100Center);
    s1.setCell(rRow, 8, 'SU', STYLES.amber100Center);
    s1.setCell(rRow, 9, 'OT', STYLES.amber100Center);
    rRow++;

    activeChildImmunizationData.forEach(item => {
        if (item.type === 'normal') {
            s1.setCell(rRow, 5, item.label, STYLES.amber50Left);
            s1.setCell(rRow, 6, toNumericOrEmpty(formData[`p3_child_${item.key}_le1_su`]), STYLES.whiteCenter);
            s1.setCell(rRow, 7, toNumericOrEmpty(formData[`p3_child_${item.key}_le1_ot`]), STYLES.whiteCenter);
            s1.setCell(rRow, 8, toNumericOrEmpty(formData[`p3_child_${item.key}_gt1_su`]), STYLES.whiteCenter);
            s1.setCell(rRow, 9, toNumericOrEmpty(formData[`p3_child_${item.key}_gt1_ot`]), STYLES.whiteCenter);
            rRow++;
        } else if (item.type === 'grouped') {
            item.rows.forEach(subRow => {
                s1.setCell(rRow, 5, `${item.label} (${subRow.label})`, STYLES.amber50Left);
                s1.setCell(rRow, 6, toNumericOrEmpty(formData[`p3_child_${subRow.key}_le1_su`]), STYLES.whiteCenter);
                s1.setCell(rRow, 7, toNumericOrEmpty(formData[`p3_child_${subRow.key}_le1_ot`]), STYLES.whiteCenter);
                s1.setCell(rRow, 8, toNumericOrEmpty(formData[`p3_child_${subRow.key}_gt1_su`]), STYLES.whiteCenter);
                s1.setCell(rRow, 9, toNumericOrEmpty(formData[`p3_child_${subRow.key}_gt1_ot`]), STYLES.whiteCenter);
                rRow++;
            });
        } else if (item.type === 'merged_gt1_only') {
            s1.setCell(rRow, 5, item.label, STYLES.amber50Left);
            s1.setMerged(rRow, 6, rRow, 7, '', STYLES.gray200Center);
            s1.setCell(rRow, 8, toNumericOrEmpty(formData[`p3_child_${item.key}_gt1_su`]), STYLES.whiteCenter);
            s1.setCell(rRow, 9, toNumericOrEmpty(formData[`p3_child_${item.key}_gt1_ot`]), STYLES.whiteCenter);
            rRow++;
        }
    });

    rRow++; // Spacer row

    // Dt-child & T-d Adult doses given
    s1.setMerged(rRow, 5, rRow, 9, 'Dt-child & T-d Adult doses given', STYLES.amber200Center);
    s1.setRowHeight(rRow, 22);
    rRow++;

    s1.setMerged(rRow, 5, rRow, 7, 'TT immunization', STYLES.amber100Center);
    s1.setMerged(rRow, 8, rRow, 9, 'Wound Management', STYLES.amber100Center);
    rRow++;

    adultImmunizationRows.forEach(row => {
        s1.setMerged(rRow, 5, rRow, 7, row.label, STYLES.amber50Left);
        s1.setMerged(rRow, 8, rRow, 9, toNumericOrEmpty(formData[`p3_adult_${row.key}_wound`]), STYLES.whiteCenter);
        rRow++;
    });

    rRow++; // Spacer row

    // General Notes
    s1.setMerged(rRow, 5, rRow, 9, 'General Notes', STYLES.amber200Center);
    s1.setRowHeight(rRow, 22);
    rRow++;

    const notesText = stripHtml(formData.general_notes);
    s1.setMerged(rRow, 5, rRow + 2, 9, notesText, STYLES.whiteLeftWrap);
    s1.setRowHeight(rRow, 22);
    s1.setRowHeight(rRow + 1, 22);
    s1.setRowHeight(rRow + 2, 22);

    const wsPage1 = s1.build([28, 16, 18, 22, 3, 28, 10, 10, 10, 10]);

    // =========================================================================
    // SHEET 2: Page 2 (Matching the Page 2 Entry Form Tables)
    // =========================================================================
    const s2 = new StyledSheetBuilder();
    const totalPage2Cols = Math.max(
        8,
        activeUsedVialsVaccines.length + 1,
        activeOtherEpiConfig.keys.length + 1
    );
    const lastPage2Col = totalPage2Cols - 1;

    // Top Banner
    s2.setMerged(0, 0, 0, lastPage2Col, 'Expanded Program on Immunization - Monthly Report (Page 2)', STYLES.bannerTitle);
    s2.setRowHeight(0, 28);
    s2.setMerged(
        1, 0, 1, lastPage2Col,
        `Institution: ${institutionName || '-'}   |   Reporting Period: ${reportingMonthLabel}   |   Recorder: ${formData.recorder_name || '-'}`,
        STYLES.bannerSub
    );
    s2.setRowHeight(1, 22);
    s2.setRowHeight(2, 10);

    let p2Row = 3;

    // --- Table 1: T-dap doses given in the reporting month ---
    s2.setMerged(p2Row, 0, p2Row, 7, 'T-dap doses given in the reporting month', STYLES.amber200Center);
    s2.setRowHeight(p2Row, 24);
    p2Row++;

    s2.setCell(p2Row, 0, 'Patient Criteria', STYLES.amber100Center);
    s2.setMerged(p2Row, 1, p2Row, 3, 'Target', STYLES.amber100Center);
    s2.setMerged(p2Row, 4, p2Row, 6, 'Doses Given', STYLES.amber100Center);
    s2.setCell(p2Row, 7, 'Remarks', STYLES.amber100Center);
    p2Row++;

    s2.setCell(p2Row, 0, 'Pregnant', STYLES.amber100Center);
    s2.setCell(p2Row, 1, 'Omani', STYLES.amber50Center);
    s2.setCell(p2Row, 2, 'Non-Omani', STYLES.amber50Center);
    s2.setCell(p2Row, 3, 'Total', STYLES.amber200Center);
    s2.setCell(p2Row, 4, 'Omani', STYLES.amber50Center);
    s2.setCell(p2Row, 5, 'Non-Omani', STYLES.amber50Center);
    s2.setCell(p2Row, 6, 'Total', STYLES.amber200Center);
    s2.setCell(p2Row, 7, '', STYLES.amber50Center);
    p2Row++;

    const tdapTargetTotal =
        formData.p4_tdap_target_total_pregnant !== undefined
            ? Number(formData.p4_tdap_target_total_pregnant || 0)
            : Number(formData.p4_tdap_target_omani_pregnant || 0) + Number(formData.p4_tdap_target_non_omani_pregnant || 0);
    const tdapGivenTotal =
        formData.p4_tdap_given_total_pregnant !== undefined
            ? Number(formData.p4_tdap_given_total_pregnant || 0)
            : Number(formData.p4_tdap_given_omani_pregnant || 0) + Number(formData.p4_tdap_given_non_omani_pregnant || 0);

    s2.setCell(p2Row, 0, toCellValue(formData.p4_tdap_pregnant_col1), STYLES.whiteCenter);
    s2.setCell(p2Row, 1, toNumericOrEmpty(formData.p4_tdap_target_omani_pregnant), STYLES.whiteCenter);
    s2.setCell(p2Row, 2, toNumericOrEmpty(formData.p4_tdap_target_non_omani_pregnant), STYLES.whiteCenter);
    s2.setCell(p2Row, 3, tdapTargetTotal, STYLES.gray200Center);
    s2.setCell(p2Row, 4, toNumericOrEmpty(formData.p4_tdap_given_omani_pregnant), STYLES.whiteCenter);
    s2.setCell(p2Row, 5, toNumericOrEmpty(formData.p4_tdap_given_non_omani_pregnant), STYLES.whiteCenter);
    s2.setCell(p2Row, 6, tdapGivenTotal, STYLES.gray200Center);
    s2.setCell(p2Row, 7, toCellValue(formData.p4_tdap_remarks), STYLES.whiteCenter);
    p2Row += 2; // Spacer row

    // --- Table 2: Influenza doses given in the reporting month ---
    s2.setMerged(p2Row, 0, p2Row, 7, 'Influenza doses given in the reporting month', STYLES.amber200Center);
    s2.setRowHeight(p2Row, 24);
    p2Row++;

    s2.setCell(p2Row, 0, 'Patient Criteria', STYLES.amber100Center);
    s2.setMerged(p2Row, 1, p2Row, 3, 'Target', STYLES.amber100Center);
    s2.setMerged(p2Row, 4, p2Row, 6, 'Doses Given', STYLES.amber100Center);
    s2.setCell(p2Row, 7, 'Coverage', STYLES.amber100Center);
    p2Row++;

    s2.setCell(p2Row, 0, '', STYLES.amber100Center);
    s2.setCell(p2Row, 1, 'Omani', STYLES.amber50Center);
    s2.setCell(p2Row, 2, 'Non-Omani', STYLES.amber50Center);
    s2.setCell(p2Row, 3, 'Total', STYLES.amber200Center);
    s2.setCell(p2Row, 4, 'Omani', STYLES.amber50Center);
    s2.setCell(p2Row, 5, 'Non-Omani', STYLES.amber50Center);
    s2.setCell(p2Row, 6, 'Total', STYLES.amber200Center);
    s2.setCell(p2Row, 7, '', STYLES.amber50Center);
    p2Row++;

    activeInfluenzaCriteria.forEach(({ label, keyIndex: idx }) => {
        const tO = Number(formData[`p4_flu_target_omani_${idx}`] || 0);
        const tN = Number(formData[`p4_flu_target_non_omani_${idx}`] || 0);
        const gO = Number(formData[`p4_flu_given_omani_${idx}`] || 0);
        const gN = Number(formData[`p4_flu_given_non_omani_${idx}`] || 0);
        const totalTarget = formData[`p4_flu_target_total_${idx}`] !== undefined ? Number(formData[`p4_flu_target_total_${idx}`] || 0) : tO + tN;
        const totalGiven = formData[`p4_flu_given_total_${idx}`] !== undefined ? Number(formData[`p4_flu_given_total_${idx}`] || 0) : gO + gN;
        const coverage =
            formData[`p4_flu_coverage_${idx}`] !== undefined
                ? String(formData[`p4_flu_coverage_${idx}`] || '')
                : totalTarget > 0
                ? `${((totalGiven / totalTarget) * 100).toFixed(1)}%`
                : '';

        s2.setCell(p2Row, 0, label, STYLES.whiteLeftBold);
        s2.setCell(p2Row, 1, toNumericOrEmpty(formData[`p4_flu_target_omani_${idx}`]), STYLES.whiteCenter);
        s2.setCell(p2Row, 2, toNumericOrEmpty(formData[`p4_flu_target_non_omani_${idx}`]), STYLES.whiteCenter);
        s2.setCell(p2Row, 3, totalTarget, STYLES.gray200Center);
        s2.setCell(p2Row, 4, toNumericOrEmpty(formData[`p4_flu_given_omani_${idx}`]), STYLES.whiteCenter);
        s2.setCell(p2Row, 5, toNumericOrEmpty(formData[`p4_flu_given_non_omani_${idx}`]), STYLES.whiteCenter);
        s2.setCell(p2Row, 6, totalGiven, STYLES.gray200Center);
        s2.setCell(p2Row, 7, coverage, STYLES.gray200Center);
        p2Row++;
    });

    p2Row++; // Spacer row

    // --- Table 3: Used Vials in the reporting month ---
    const vialsLastCol = activeUsedVialsVaccines.length;
    s2.setMerged(p2Row, 0, p2Row, vialsLastCol, 'Used Vials in the reporting month', STYLES.amber200Center);
    s2.setRowHeight(p2Row, 24);
    p2Row++;

    s2.setCell(p2Row, 0, 'No. of doses per vial', STYLES.amber100Center);
    activeUsedVialsVaccines.forEach((v, idx) => {
        s2.setCell(p2Row, idx + 1, v, STYLES.amber100Center);
    });
    s2.setRowHeight(p2Row, 24);
    p2Row++;

    ['Mono dose', '10 doses', '20 doses', 'Multi dose'].forEach((rowLabel, rIdx) => {
        s2.setCell(p2Row, 0, rowLabel, STYLES.whiteLeftBold);
        activeUsedVialsVaccines.forEach((v, cIdx) => {
            s2.setCell(p2Row, cIdx + 1, toNumericOrEmpty(formData[`p4_used_vials_${v}_${rIdx}`]), STYLES.whiteCenter);
        });
        p2Row++;
    });

    s2.setCell(p2Row, 0, 'No. Doses Used (a x b)', STYLES.gray100Left);
    activeUsedVialsVaccines.forEach((v, cIdx) => {
        s2.setCell(p2Row, cIdx + 1, toNumericOrEmpty(formData[`p4_used_vials_doses_used_${v}`]), STYLES.whiteCenter);
    });
    p2Row++;

    s2.setCell(p2Row, 0, 'No. of Doses Given (c)', STYLES.gray100Left);
    activeUsedVialsVaccines.forEach((v, cIdx) => {
        s2.setCell(p2Row, cIdx + 1, toNumericOrEmpty(formData[`p4_used_vials_doses_given_${v}`]), STYLES.whiteCenter);
    });
    p2Row++;

    s2.setCell(p2Row, 0, 'Wastage rate %', STYLES.whiteLeftBold);
    activeUsedVialsVaccines.forEach((v, cIdx) => {
        const totalPotential = Number(formData[`p4_used_vials_doses_used_${v}`] || 0);
        const given = Number(formData[`p4_used_vials_doses_given_${v}`] || 0);
        let rate: string | number = '';
        if (totalPotential > 0) {
            rate = Number((((totalPotential - given) / totalPotential) * 100).toFixed(1));
        }
        s2.setCell(p2Row, cIdx + 1, rate, STYLES.gray100Center);
    });
    p2Row += 2; // Spacer row

    // --- Table 4: Other than EPI vaccines Monthly Report ---
    const otherLastCol = activeOtherEpiConfig.keys.length;
    s2.setMerged(p2Row, 0, p2Row, otherLastCol, 'Other than EPI vaccines Monthly Report', STYLES.amber200Center);
    s2.setRowHeight(p2Row, 24);
    p2Row++;

    const headerRowsCount = activeOtherEpiConfig.headers.length;
    const headerStartRow = p2Row;
    const occupied: boolean[][] = Array.from({ length: headerRowsCount }, () => Array(otherLastCol + 1).fill(false));

    activeOtherEpiConfig.headers.forEach((headerRow, rIdx) => {
        let colCursor = 0;
        headerRow.forEach(cell => {
            if (!cell) return;
            while (colCursor <= otherLastCol && occupied[rIdx][colCursor]) {
                colCursor++;
            }
            const rSpan = cell.rowSpan || 1;
            const cSpan = cell.colSpan || 1;
            let text = cell.text;
            if (cell.isOthers) {
                const specify = toCellValue(formData.p4_other_vaccine_specify);
                text = specify ? `Others\n(${specify})` : 'Others';
            }
            s2.setMerged(
                headerStartRow + rIdx,
                colCursor,
                headerStartRow + rIdx + rSpan - 1,
                colCursor + cSpan - 1,
                text,
                STYLES.amber100Center
            );
            for (let rr = rIdx; rr < rIdx + rSpan; rr++) {
                for (let cc = colCursor; cc < colCursor + cSpan; cc++) {
                    if (occupied[rr]) occupied[rr][cc] = true;
                }
            }
            colCursor += cSpan;
        });
        s2.setRowHeight(headerStartRow + rIdx, 28);
    });
    p2Row += headerRowsCount;

    const otherBodyRows = [
        { label: 'a= doses Administered', suffix: 'admin' },
        { label: 'b= usable doses', suffix: 'usable' },
        { label: 'No. of Doses', suffix: 'doses' },
    ];
    otherBodyRows.forEach(rowDef => {
        s2.setCell(p2Row, 0, rowDef.label, STYLES.amber50Left);
        activeOtherEpiConfig.keys.forEach((k, idx) => {
            s2.setCell(p2Row, idx + 1, toNumericOrEmpty(formData[`p4_other_${k}_${rowDef.suffix}`]), STYLES.whiteCenter);
        });
        p2Row++;
    });

    p2Row++; // Spacer row

    // --- Bottom Tables: Temperature (Cols 0..3) & Defaulter Update (Cols 5..7) ---
    const bottomStartRow = p2Row;

    // Temperature Table
    s2.setMerged(bottomStartRow, 0, bottomStartRow, 3, 'Maximum & Minimum temperature', STYLES.amber200Center);
    s2.setRowHeight(bottomStartRow, 24);
    const tempCols = [
        { label: 'Fridge 1 Min', key: 'p4_temp_f1_min' },
        { label: 'Fridge 1 Max', key: 'p4_temp_f1_max' },
        { label: 'Fridge 2 Min', key: 'p4_temp_f2_min' },
        { label: 'Fridge 2 Max', key: 'p4_temp_f2_max' },
    ];
    tempCols.forEach((t, idx) => {
        s2.setCell(bottomStartRow + 1, idx, t.label, STYLES.amber100Center);
        s2.setCell(bottomStartRow + 2, idx, toCellValue(formData[t.key]), STYLES.whiteCenter);
    });

    // Update of defaulter from last month
    s2.setMerged(bottomStartRow, 5, bottomStartRow, 7, 'Update of defaulter from last month', STYLES.amber200Center);
    ['8 Month', '14 Month', '20 Month', '25 Month'].forEach((label, idx) => {
        const rr = bottomStartRow + 1 + idx;
        s2.setMerged(rr, 5, rr, 6, label, STYLES.gray100Left);
        s2.setCell(rr, 7, toNumericOrEmpty(formData[`p4_defaulter_${label.replace(' ', '_')}`]), STYLES.whiteCenter);
    });

    const page2ColWidths = [24, ...Array(totalPage2Cols - 1).fill(11)];
    const wsPage2 = s2.build(page2ColWidths);

    // =========================================================================
    // Create & Write 2-Sheet Workbook
    // =========================================================================
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, wsPage1, 'Page 1');
    XLSX.utils.book_append_sheet(wb, wsPage2, 'Page 2');

    const safeInstitution = (institutionName || 'Institution').replace(/[\\/:*?"<>|]/g, '_');
    XLSX.writeFile(wb, `EPI_${safeInstitution}_${selectedMonth}_${selectedYear}.xlsx`);
};
