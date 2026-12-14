
import React, { useState, useContext, useMemo, useRef, useEffect } from 'react';
import { AppContext } from '../App';
import { UserRole } from '../types';
import { translationMap } from '../utils/exportWord';
import { Check } from 'lucide-react';

import XLSX from 'xlsx-js-style';

const ENGLISH_MONTHS = [
  "January", "February", "March", "April", "May", "June",
  "July", "August", "September", "October", "November", "December"
];

const QUARTERS = [
    { id: 'q1', label: 'Q1 (Jan-Mar)', months: [1, 2, 3] },
    { id: 'q2', label: 'Q2 (Apr-Jun)', months: [4, 5, 6] },
    { id: 'q3', label: 'Q3 (Jul-Sep)', months: [7, 8, 9] },
    { id: 'q4', label: 'Q4 (Oct-Dec)', months: [10, 11, 12] },
];

const HALVES = [
    { id: 'h1', label: '1st Half (Jan-Jun)', months: [1, 2, 3, 4, 5, 6] },
    { id: 'h2', label: '2nd Half (Jul-Dec)', months: [7, 8, 9, 10, 11, 12] },
];

const influenzaCriteriaPreNov2026 = [
    { label: 'Pregnant', keyIndex: 0 },
    { label: 'Pilgrims/Umrah', keyIndex: 1 },
    { label: 'Elderly', keyIndex: 2 },
    { label: "HCW's", keyIndex: 3 },
    { label: 'DM', keyIndex: 4 },
    { label: 'HTN', keyIndex: 5 },
    { label: 'Asthma', keyIndex: 6 },
    { label: 'Children 24 months', keyIndex: 7 },
    { label: 'Immunocompromised', keyIndex: 8 },
    { label: 'Others', keyIndex: 9 },
];

const influenzaCriteriaNov2026 = [
    { label: 'Pregnant', keyIndex: 0 },
    { label: 'Pilgrims/Umrah', keyIndex: 1 },
    { label: 'Elderly', keyIndex: 2 },
    { label: "HCW's", keyIndex: 3 },
    { label: 'DM', keyIndex: 4 },
    { label: 'HTN', keyIndex: 5 },
    { label: 'Asthma', keyIndex: 6 },
    { label: 'Children 24 months', keyIndex: 7 },
    { label: 'Children 3 yr', keyIndex: 10 },
    { label: 'Children 4 yr', keyIndex: 11 },
    { label: 'Immunocompromised', keyIndex: 8 },
    { label: 'Others', keyIndex: 9 },
];

const otherEpiColumnInputKeysPreNov2026 = [
    'yellow_fever', 'typhoid_20', 'typhoid_mono', 'meningococcal', 
    'rabies_300', 'rabies_750', 'anti_rabies', 'hepb_adult', 'ppd', 
    'ipv', 'mmr', 'varicella', 'tdap', 'others'
];

const otherEpiColumnsNov2026 = [
    { key: 'yellow_fever', label: 'Yellow Fever' },
    { key: 'typhoid', label: 'Typhoid' },
    { key: 'meningococcal', label: 'Meningoc.' },
    { key: 'rabies_serum', label: 'Rabies (IU)' },
    { key: 'anti_rabies', label: 'Anti-Rab.' },
    { key: 'hepb_adult', label: 'Hep-B Ad.' },
    { key: 'ppd', label: 'PPD' },
    { key: 'ipv', label: 'IPV' },
    { key: 'mmr', label: 'MMR' },
    { key: 'varicella', label: 'Varicella' },
    { key: 'tdap', label: 'Tdap' },
    { key: 'pcv20', label: 'PCV20' },
    { key: 'hpv', label: 'HPV' },
    { key: 'hib', label: 'HIB' },
    { key: 'others', label: 'Others' },
];

export const ReportsTable: React.FC = () => {
  const context = useContext(AppContext);
  const containerRef = useRef<HTMLDivElement>(null);

  // --- Logic for Last Month ---
  const lastMonthDate = new Date();
  lastMonthDate.setMonth(lastMonthDate.getMonth() - 1);
  const defaultMonth = lastMonthDate.getMonth() + 1;
  const defaultYear = lastMonthDate.getFullYear();

  if (!context) return null;
  const { reports, users, currentUser } = context;

  // --- State Initialization ---
  const [selectedYear, setSelectedYear] = useState<string>(String(defaultYear));
  const [selectedState, setSelectedState] = useState<string>('all');
  
  // If current user is an institution, lock the ID to their own ID
  const isInstitutionUser = currentUser?.role === UserRole.INSTITUTION;
  const [selectedInstitutionId, setSelectedInstitutionId] = useState<string>(
      isInstitutionUser && currentUser ? String(currentUser.id) : 'all'
  );
  
  const [timeframeMode, setTimeframeMode] = useState<'months' | 'quarters' | 'halves'>('months');
  const [selectedMonths, setSelectedMonths] = useState<number[]>([defaultMonth]);

  const selectedYearNum = parseInt(selectedYear, 10);
  const is2027OrLater = selectedYearNum >= 2027;
  const hasNov2026OrLater = selectedYearNum > 2026 || (selectedYearNum === 2026 && selectedMonths.some(m => m >= 11));
  const activeInfluenzaCriteria = hasNov2026OrLater ? influenzaCriteriaNov2026 : influenzaCriteriaPreNov2026;
  const activeOtherEpiKeys = hasNov2026OrLater ? otherEpiColumnsNov2026.map(c => c.key) : otherEpiColumnInputKeysPreNov2026;

  // --- Dynamic Years Logic: Show only years with data + fallback to defaultYear ---
  const availableYears = useMemo(() => {
      const yearsFromReports = Array.from(new Set(reports.map(r => r.year)));
      if (!yearsFromReports.includes(defaultYear)) {
          yearsFromReports.push(defaultYear);
      }
      return yearsFromReports.sort((a: number, b: number) => b - a).map(String);
  }, [reports, defaultYear]);

  const availableStates = useMemo(() => {
    const states = Array.from(new Set(users.filter(u => u.role === UserRole.INSTITUTION && u.state).map(u => u.state))).sort();
    return states as string[];
  }, [users]);

  // --- Handlers ---
  const toggleMonth = (m: number) => {
      setSelectedMonths(prev => {
          if (prev.includes(m)) {
              if (prev.length === 1) return prev;
              return prev.filter(x => x !== m);
          } else {
              return [...prev, m].sort((a: number, b: number) => a - b);
          }
      });
  };

  const selectAllMonths = () => setSelectedMonths([1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12]);
  const clearAllMonths = () => setSelectedMonths([]);

  const selectQuarter = (qId: string) => {
      const q = QUARTERS.find(x => x.id === qId);
      if (q) setSelectedMonths(q.months);
  };

  const selectHalf = (hId: string) => {
      const h = HALVES.find(x => x.id === hId);
      if (h) setSelectedMonths(h.months);
  };

  // Helper to get selected institution name
  const currentInstitutionName = useMemo(() => {
      if (selectedInstitutionId === 'all') return '';
      const inst = users.find(u => u.id.toString() === selectedInstitutionId);
      return inst ? ` - ${inst.name}` : '';
  }, [selectedInstitutionId, users]);

  const handlePrint = () => {
      const printContent = document.getElementById('print-wrapper');
      if (!printContent) return;

      const htmlContent = `
        <!DOCTYPE html>
        <html dir="ltr" lang="en">
            <head>
                <title>Immunization Reports</title>
                <meta charset="UTF-8">
                <meta name="viewport" content="width=device-width, initial-scale=1.0">
                <style>
                    @page { size: A4 landscape; margin: 5mm; }
                    * {
                        box-sizing: border-box;
                        -webkit-print-color-adjust: exact !important;
                        print-color-adjust: exact !important;
                        font-variant-numeric: tabular-nums;
                        -webkit-locale: "en-US";
                    }
                    body { font-family: 'Arial', sans-serif; background: white; margin: 0; padding: 0; width: 100%; color: black; }
                    .print-header { text-align: center; margin-bottom: 8px; padding-bottom: 5px; border-bottom: 1.5px solid #000; }
                    .print-header h2 { margin: 0; font-size: 16px; font-weight: bold; }
                    .print-info { font-weight: bold; font-size: 11px; margin-top: 3px; }
                    table { width: 100% !important; border-collapse: collapse; margin-bottom: 15px; page-break-inside: avoid; table-layout: auto; }
                    th, td { border: 1px solid #000; padding: 2px 2px; text-align: center; vertical-align: middle; word-wrap: break-word; }
                    #epi-report-table { font-size: 5pt !important; }
                    
                    #flu-report-container { width: 80% !important; margin: 0 auto 15px auto !important; }
                    #flu-report-table { font-size: 8.5pt !important; width: 100% !important; }
                    #flu-report-table td { font-size: 9.5pt !important; font-weight: bold !important; }

                    #tdap-report-container { width: 60% !important; margin: 0 auto 15px auto !important; }
                    #tdap-report-table { font-size: 8.5pt !important; width: 100% !important; }
                    #tdap-report-table td { font-size: 10pt !important; font-weight: bold !important; }

                    #other-epi-report-table { font-size: 7pt !important; }
                    #other-epi-report-table td { font-size: 8.5pt !important; font-weight: bold !important; }
                    #other-epi-report-table th { font-size: 9px !important; font-weight: bold !important; }

                    .theme-green-header { background-color: #065f46 !important; color: white !important; }
                    .theme-green-sub { background-color: #059669 !important; color: white !important; }
                    .theme-green-light { background-color: #ecfdf5 !important; color: black !important; }
                    .theme-orange-header { background-color: #c2410c !important; color: white !important; }
                    .theme-orange-sub { background-color: #fdba74 !important; color: black !important; }
                    .theme-orange-light { background-color: #fff7ed !important; color: black !important; }
                    .theme-blue-header { background-color: #1e40af !important; color: white !important; }
                    .theme-blue-sub { background-color: #bfdbfe !important; color: black !important; }
                    .theme-other-header { background-color: #A3B18A !important; color: black !important; font-weight: bold; }
                    .theme-other-sub { background-color: #DAD7CD !important; color: black !important; font-weight: bold; }
                    .bg-yellow-highlight { background-color: #fff9c4 !important; }
                    .bg-green-total { background-color: #d1fae5 !important; font-weight: bold; }
                    .bg-gray-label { background-color: #f3f4f6 !important; font-weight: bold; }
                </style>
            </head>
            <body>
                <div class="print-header">
                    <h2>Immunization Reports</h2>
                    <div class="print-info">
                        Period: ${selectedMonths.map(m => ENGLISH_MONTHS[m-1]).join(', ')} ${selectedYear}
                    </div>
                    ${isInstitutionUser ? `<div class="print-info">Institution: ${currentUser.name}</div>` : ''}
                </div>
                ${printContent.innerHTML}
            </body>
        </html>
      `;

      const w = window.open('', '_blank');
      if (w) {
          w.document.write(htmlContent);
          w.document.close();
          setTimeout(() => { w.focus(); w.print(); }, 800);
      } else {
          const iframe = document.createElement('iframe');
          iframe.style.position = 'fixed';
          iframe.style.right = '0';
          iframe.style.bottom = '0';
          iframe.style.width = '0';
          iframe.style.height = '0';
          iframe.style.border = '0';
          document.body.appendChild(iframe);
          const doc = iframe.contentWindow?.document;
          if (doc) {
              doc.open();
              doc.write(htmlContent);
              doc.close();
              setTimeout(() => {
                  iframe.contentWindow?.focus();
                  iframe.contentWindow?.print();
                  setTimeout(() => document.body.removeChild(iframe), 1500);
              }, 500);
          } else {
              document.body.removeChild(iframe);
          }
      }
  };

  const handleExportExcel = () => {
      const wb = XLSX.utils.book_new();
      const thinBorder = {
          top: { style: 'thin', color: { rgb: 'FF000000' } },
          bottom: { style: 'thin', color: { rgb: 'FF000000' } },
          left: { style: 'thin', color: { rgb: 'FF000000' } },
          right: { style: 'thin', color: { rgb: 'FF000000' } },
      };

      const styleWorksheet = (ws: any, headerRowCount: number, titleBg: string, titleTextColor: string, subHeaderBg: string, minColWidth: number) => {
          if (!ws || !ws['!ref']) return ws;
          const range = XLSX.utils.decode_range(ws['!ref']);
          const colWidths: number[] = Array(range.e.c + 1).fill(minColWidth);

          for (let R = range.s.r; R <= range.e.r; ++R) {
              for (let C = range.s.c; C <= range.e.c; ++C) {
                  const ref = XLSX.utils.encode_cell({ r: R, c: C });
                  if (!ws[ref]) ws[ref] = { t: 's', v: '' };
                  const valStr = ws[ref].v !== undefined && ws[ref].v !== null ? String(ws[ref].v) : '';
                  if (R > 0) {
                      colWidths[C] = Math.max(colWidths[C], Math.min(28, valStr.length + 3));
                  }

                  const isTitle = R === 0;
                  const isSubHeader = R > 0 && R < headerRowCount;
                  const isTotalRow = ws[XLSX.utils.encode_cell({ r: R, c: 0 })]?.v === 'TOTAL';

                  ws[ref].s = {
                      font: {
                          name: 'Arial',
                          sz: isTitle ? 13 : isSubHeader ? 10 : 10,
                          bold: isTitle || isSubHeader || isTotalRow || C === 0,
                          color: { rgb: isTitle ? titleTextColor : 'FF000000' },
                      },
                      fill: {
                          fgColor: {
                              rgb: isTitle
                                  ? titleBg
                                  : isSubHeader
                                  ? subHeaderBg
                                  : isTotalRow
                                  ? 'FFD1FAE5'
                                  : C === 0
                                  ? 'FFF3F4F6'
                                  : 'FFFFFFFF',
                          },
                      },
                      alignment: { horizontal: 'center', vertical: 'center', wrapText: true },
                      border: thinBorder,
                  };
              }
          }
          ws['!cols'] = colWidths.map(wch => ({ wch }));
          ws['!views'] = [{ rightToLeft: false }];
          return ws;
      };

      const epiTable = document.querySelector('#epi-report-table');
      if (epiTable) {
          const wsEpi = styleWorksheet(XLSX.utils.table_to_sheet(epiTable), 3, 'FF065F46', 'FFFFFFFF', 'FFD1FAE5', 8);
          XLSX.utils.book_append_sheet(wb, wsEpi, "EPI Report");
      }
      const fluTable = document.querySelector('#flu-report-table');
      if (fluTable) {
          const wsFlu = styleWorksheet(XLSX.utils.table_to_sheet(fluTable), 3, 'FFC2410C', 'FFFFFFFF', 'FFFDBA74', 13);
          XLSX.utils.book_append_sheet(wb, wsFlu, "Influenza");
      }
      const tdapTable = document.querySelector('#tdap-report-table');
      if (tdapTable) {
          const wsTdap = styleWorksheet(XLSX.utils.table_to_sheet(tdapTable), 3, 'FF1E40AF', 'FFFFFFFF', 'FFBFDBFE', 13);
          XLSX.utils.book_append_sheet(wb, wsTdap, "T-dap");
      }
      const otherTable = document.querySelector('#other-epi-report-table');
      if (otherTable) {
          const otherHeaderRows = hasNov2026OrLater ? 2 : 3;
          const wsOther = styleWorksheet(XLSX.utils.table_to_sheet(otherTable), otherHeaderRows, 'FFA3B18A', 'FF000000', 'FFDAD7CD', 11);
          XLSX.utils.book_append_sheet(wb, wsOther, "Other Vaccines");
      }
      XLSX.writeFile(wb, `Immunization_Reports_${selectedYear}.xlsx`);
  };

  const getFilteredInstitutions = useMemo(() => {
    let list = users.filter(u => u.role === UserRole.INSTITUTION);
    
    // If Institution User, filter strictly to them
    if (isInstitutionUser && currentUser) {
        return list.filter(u => u.id === currentUser.id);
    }

    if (selectedState !== 'all') {
        list = list.filter(u => u.state === selectedState);
    }
    if (selectedInstitutionId !== 'all') {
        list = list.filter(u => u.id.toString() === selectedInstitutionId);
    }
    return list;
  }, [users, selectedState, selectedInstitutionId, isInstitutionUser, currentUser]);

  const aggregatedData = useMemo(() => {
    const targetInstitutions = getFilteredInstitutions;
    const states = Array.from(new Set(targetInstitutions.map(u => u.state).filter(s => s))).sort();
    if (targetInstitutions.some(u => !u.state)) states.push('Unspecified');
    const dataRows: any[] = [];
    const createEmptyRow = () => ({
        totalPopulation: 0, total_on_register: 0, target_population: 0,
        tp_bcg: 0, tp_opv1: 0, tp_opv2: 0, tp_hexa1: 0, tp_hexa2: 0, tp_penta1: 0, tp_pcv1: 0, tp_rota1: 0, tp_rota2: 0, tp_pcv2: 0,
        '14m_0_target': 0, '14m_1_vaccinated': 0, '14m_0_vaccinated': 0, '14m_2_vaccinated': 0,
        '14m_3_target': 0, '14m_3_vaccinated': 0, '14m_4_vaccinated': 0,
        '16m_0_target': 0, '16m_0_vaccinated': 0, '16m_1_vaccinated': 0,
        '20m_0_target': 0, '20m_0_vaccinated': 0, '20m_3_vaccinated': 0, '20m_2_vaccinated': 0, '20m_1_vaccinated': 0,
        '26m_0_target': 0, '26m_1_vaccinated': 0, '26m_0_vaccinated': 0
    });
    let grandTotals: any = createEmptyRow();
    states.forEach(state => {
        const stateInstitutions = targetInstitutions.filter(u => (u.state || 'Unspecified') === state);
        const stateInstIds = stateInstitutions.map(u => u.id);
        const stateReports = reports.filter(r => 
            stateInstIds.includes(r.institutionId) &&
            r.year === parseInt(selectedYear) &&
            selectedMonths.includes(r.month)
        );
        const statePopulation = stateInstitutions.reduce((sum, inst) => sum + (inst.population?.[parseInt(selectedYear)] || 0), 0);
        const row: any = { stateName: state, ...createEmptyRow(), totalPopulation: statePopulation };
        stateReports.forEach(r => {
            row.total_on_register += Number(r.total_on_register || 0);
            row.target_population += Number(r.target_population || 0);
            ['tp_bcg', 'tp_opv1', 'tp_opv2', 'tp_hexa1', 'tp_hexa2', 'tp_penta1', 'tp_pcv1', 'tp_rota1', 'tp_rota2', 'tp_pcv2'].forEach(k => {
                row[k] += Number(r[k] || 0);
            });
            ['14m_0_target', '14m_1_vaccinated', '14m_0_vaccinated', '14m_2_vaccinated', '14m_3_target', '14m_3_vaccinated', '14m_4_vaccinated',
             '16m_0_target', '16m_0_vaccinated', '16m_1_vaccinated',
             '20m_0_target', '20m_0_vaccinated', '20m_3_vaccinated', '20m_2_vaccinated', '20m_1_vaccinated',
             '26m_0_target', '26m_1_vaccinated', '26m_0_vaccinated'
            ].forEach(k => { row[k] += Number(r[k] || 0); });
        });
        Object.keys(grandTotals).forEach(key => { grandTotals[key] += row[key]; });
        dataRows.push(row);
    });
    return { rows: dataRows, totals: grandTotals };
  }, [getFilteredInstitutions, reports, selectedYear, selectedMonths]);

  const influenzaAggregatedData = useMemo(() => {
        const targetInstIds = getFilteredInstitutions.map(u => u.id);
        const filteredReports = reports.filter(r =>
            targetInstIds.includes(r.institutionId) &&
            r.year === parseInt(selectedYear) &&
            selectedMonths.includes(r.month)
        );
        return activeInfluenzaCriteria.map(({ label, keyIndex: idx }) => {
            let tOmani = 0, tNon = 0, gOmani = 0, gNon = 0;
            filteredReports.forEach(r => {
                tOmani += Number(r[`p4_flu_target_omani_${idx}`] || 0);
                tNon += Number(r[`p4_flu_target_non_omani_${idx}`] || 0);
                gOmani += Number(r[`p4_flu_given_omani_${idx}`] || 0);
                gNon += Number(r[`p4_flu_given_non_omani_${idx}`] || 0);
            });
            const tTotal = tOmani + tNon;
            const gTotal = gOmani + gNon;
            const percent = tTotal > 0 ? Math.round((gTotal / tTotal) * 100) : 0;
            return { label, tOmani, tNon, tTotal, gOmani, gNon, gTotal, percent };
        });
  }, [getFilteredInstitutions, reports, selectedYear, selectedMonths, activeInfluenzaCriteria]);

  const tdapAggregatedData = useMemo(() => {
        const targetInstIds = getFilteredInstitutions.map(u => u.id);
        const filteredReports = reports.filter(r =>
            targetInstIds.includes(r.institutionId) &&
            r.year === parseInt(selectedYear) &&
            selectedMonths.includes(r.month)
        );
        let tOmani = 0, tNon = 0, gOmani = 0, gNon = 0, pregnantCol1Total = 0;
        filteredReports.forEach(r => {
            tOmani += Number(r.p4_tdap_target_omani_pregnant || 0);
            tNon += Number(r.p4_tdap_target_non_omani_pregnant || 0);
            gOmani += Number(r.p4_tdap_given_omani_pregnant || 0);
            gNon += Number(r.p4_tdap_given_non_omani_pregnant || 0);
            pregnantCol1Total += Number(r.p4_tdap_pregnant_col1 || 0);
        });
        return { label: 'Pregnant', pregnantCol1Total, tOmani, tNon, tTotal: tOmani + tNon, gOmani, gNon, gTotal: gOmani + gNon };
  }, [getFilteredInstitutions, reports, selectedYear, selectedMonths]);

  const otherEpiAggregatedData = useMemo(() => {
    const targetInstIds = getFilteredInstitutions.map(u => u.id);
    const filteredReports = reports.filter(r =>
        targetInstIds.includes(r.institutionId) &&
        r.year === parseInt(selectedYear) &&
        selectedMonths.includes(r.month)
    );
    const result: any = { admin: {}, usable: {}, doses: {} };
    activeOtherEpiKeys.forEach(k => { result.admin[k] = 0; result.usable[k] = 0; result.doses[k] = 0; });
    filteredReports.forEach(r => {
        activeOtherEpiKeys.forEach(k => {
            if (hasNov2026OrLater && k === 'typhoid') {
                result.admin[k] += Number(r.p4_other_typhoid_admin || 0) + Number(r.p4_other_typhoid_20_admin || 0) + Number(r.p4_other_typhoid_mono_admin || 0);
                result.usable[k] += Number(r.p4_other_typhoid_usable || 0) + Number(r.p4_other_typhoid_20_usable || 0) + Number(r.p4_other_typhoid_mono_usable || 0);
                result.doses[k] += Number(r.p4_other_typhoid_doses || 0) + Number(r.p4_other_typhoid_20_doses || 0) + Number(r.p4_other_typhoid_mono_doses || 0);
            } else if (hasNov2026OrLater && k === 'rabies_serum') {
                result.admin[k] += Number(r.p4_other_rabies_serum_admin || 0) + Number(r.p4_other_rabies_300_admin || 0) + Number(r.p4_other_rabies_750_admin || 0);
                result.usable[k] += Number(r.p4_other_rabies_serum_usable || 0) + Number(r.p4_other_rabies_300_usable || 0) + Number(r.p4_other_rabies_750_usable || 0);
                result.doses[k] += Number(r.p4_other_rabies_serum_doses || 0) + Number(r.p4_other_rabies_300_doses || 0) + Number(r.p4_other_rabies_750_doses || 0);
            } else {
                result.admin[k] += Number(r[`p4_other_${k}_admin`] || 0);
                result.usable[k] += Number(r[`p4_other_${k}_usable`] || 0);
                result.doses[k] += Number(r[`p4_other_${k}_doses`] || 0);
            }
        });
    });
    return result;
  }, [getFilteredInstitutions, reports, selectedYear, selectedMonths, activeOtherEpiKeys, hasNov2026OrLater]);

  const submissionStats = useMemo(() => {
      if (selectedMonths.length !== 1) return null;
      
      const month = selectedMonths[0];
      const year = parseInt(selectedYear);
      
      const institutions = users.filter(u => 
          u.role === UserRole.INSTITUTION && 
          (selectedState === 'all' || u.state === selectedState) &&
          (selectedInstitutionId === 'all' || u.id.toString() === selectedInstitutionId)
      );
      
      const totalCount = institutions.length;
      const targetInstIds = institutions.map(u => u.id);
      const submittedInstIds = new Set(
          reports.filter(r => 
              r.year === year && 
              r.month === month && 
              targetInstIds.includes(r.institutionId)
          ).map(r => r.institutionId)
      );
      
      return {
          total: totalCount,
          submitted: submittedInstIds.size,
          monthName: ENGLISH_MONTHS[month-1],
          year
      };
  }, [selectedMonths, selectedYear, reports, users, selectedState, selectedInstitutionId]);

  const calcPerc = (num: number, den: number) => (!den || den === 0) ? 0 : Math.round((num / den) * 100);

  const renderDataCells = (data: any, isTotal: boolean = false) => {
      const cellClass = `border border-gray-400 p-1 text-center text-[10px] sm:text-xs ${isTotal ? 'font-bold bg-green-total theme-green-light' : 'bg-white dark:bg-gray-800'}`;
      const highlightClass = `border border-gray-400 p-1 text-center text-[10px] sm:text-xs bg-yellow-highlight dark:bg-yellow-900/10`;
      const renderPair = (numKey: string, denKey: string) => {
          const num = data[numKey];
          const den = data[denKey];
          const perc = calcPerc(num, den);
          return (
              <React.Fragment key={numKey}>
                  <td className={cellClass}>{num}</td>
                  <td className={`${cellClass} ${perc > 100 ? 'text-red-600 font-bold' : 'text-blue-700 font-bold'}`}>{perc}%</td>
              </React.Fragment>
          );
      };
      return (
          <>
              {isTotal && <td className="border border-gray-400 p-2 font-bold bg-green-total theme-green-light text-center">TOTAL</td>}
              <td className={cellClass}>{data.totalPopulation.toLocaleString('en-US')}</td>
              <td className={cellClass}>{data.total_on_register}</td>
              <td className={cellClass}>{data.target_population}</td>
              {renderPair('tp_bcg', 'total_on_register')}
              {renderPair('tp_opv1', 'target_population')}
              {renderPair('tp_opv2', 'target_population')}
              {renderPair('tp_hexa1', 'target_population')}
              {renderPair('tp_hexa2', 'target_population')}
              {renderPair('tp_penta1', 'target_population')}
              {renderPair('tp_pcv1', 'target_population')}
              {renderPair('tp_rota1', 'target_population')}
              {renderPair('tp_rota2', 'target_population')}
              {renderPair('tp_pcv2', 'target_population')}
              <td className={highlightClass}>{data['14m_0_target']}</td>
              {renderPair('14m_1_vaccinated', '14m_0_target')}
              {renderPair('14m_0_vaccinated', '14m_0_target')}
              {renderPair('14m_2_vaccinated', '14m_0_target')}
              <td className={highlightClass}>{data['14m_3_target']}</td>
              {renderPair('14m_3_vaccinated', '14m_3_target')}
              {renderPair('14m_4_vaccinated', '14m_3_target')}
              {is2027OrLater && (
                  <>
                      <td className={highlightClass}>{data['16m_0_target']}</td>
                      {renderPair('16m_0_vaccinated', '16m_0_target')}
                      {renderPair('16m_1_vaccinated', '16m_0_target')}
                  </>
              )}
              <td className={highlightClass}>{data['20m_0_target']}</td>
              {renderPair('20m_0_vaccinated', '20m_0_target')}
              {renderPair('20m_3_vaccinated', '20m_0_target')}
              {renderPair('20m_2_vaccinated', '20m_0_target')}
              {!is2027OrLater && renderPair('20m_1_vaccinated', '20m_0_target')}
              <td className={highlightClass}>{data['26m_0_target']}</td>
              {renderPair('26m_1_vaccinated', '26m_0_target')}
              {renderPair('26m_0_vaccinated', '26m_0_target')}
          </>
      );
  };

  return (
    <div className="bg-white p-4 sm:p-6 rounded-2xl shadow-xl dark:bg-gray-800 border border-gray-100 dark:border-gray-700" ref={containerRef}>
      <div className="no-print space-y-6 mb-6">
          <div className="flex flex-col sm:flex-row justify-between items-center gap-4 border-b pb-4 dark:border-gray-700">
            <h3 className="text-xl font-bold text-green-900 dark:text-green-300">Reports</h3>
            <div className="flex gap-2">
                <button onClick={handleExportExcel} className="px-4 py-2 bg-green-600 text-white rounded-lg text-sm font-bold hover:bg-green-700 transition">Export Excel</button>
                <button onClick={handlePrint} className="px-4 py-2 bg-blue-600 text-white rounded-lg text-sm font-bold hover:bg-blue-700 transition">Print Preview / PDF</button>
            </div>
          </div>
          <div className="bg-gray-50 dark:bg-gray-700 p-4 rounded-xl border border-gray-200 dark:border-gray-600">
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-4 mb-4">
                  <div>
                      <label className="block text-xs font-bold text-gray-500 mb-1">Year</label>
                      <select value={selectedYear} onChange={(e) => setSelectedYear(e.target.value)} className="input-style py-1 text-sm">
                          {availableYears.map(y => <option key={y} value={y}>{y}</option>)}
                      </select>
                  </div>
                  <div>
                      <label className="block text-xs font-bold text-gray-500 mb-1">State / Wilayah</label>
                      {isInstitutionUser ? (
                          <div className="input-style py-1 text-sm bg-gray-100 text-gray-500 cursor-not-allowed">
                              {currentUser?.state || 'Your Wilayat'}
                          </div>
                      ) : (
                          <select value={selectedState} onChange={(e) => { setSelectedState(e.target.value); setSelectedInstitutionId('all'); }} className="input-style py-1 text-sm">
                              <option value="all">All Willayats</option>
                              {availableStates.map(s => <option key={s} value={s}>{s}</option>)}
                          </select>
                      )}
                  </div>
                  <div>
                      <label className="block text-xs font-bold text-gray-500 mb-1">Institution</label>
                      {isInstitutionUser ? (
                          <div className="input-style py-1 text-sm bg-gray-100 text-gray-500 cursor-not-allowed">
                              {currentUser?.name}
                          </div>
                      ) : (
                          <select value={selectedInstitutionId} onChange={(e) => setSelectedInstitutionId(e.target.value)} className="input-style py-1 text-sm">
                              <option value="all">All Institutions</option>
                              {users
                                .filter(u => u.role === UserRole.INSTITUTION && (selectedState === 'all' || u.state === selectedState))
                                .sort((a,b) => a.name.localeCompare(b.name, 'en'))
                                .map(u => (
                                  <option key={u.id} value={u.id}>{u.name}</option>
                              ))}
                          </select>
                      )}
                  </div>
                  <div className="lg:col-span-2">
                      <label className="block text-xs font-bold text-gray-500 mb-1">Timeframe Mode</label>
                      <div className="flex bg-white dark:bg-gray-800 rounded-lg border border-gray-300 dark:border-gray-600 p-1">
                          <button onClick={() => setTimeframeMode('months')} className={`flex-1 py-1 text-xs font-bold rounded ${timeframeMode === 'months' ? 'bg-green-100 text-green-800' : 'text-gray-500'}`}>Monthly</button>
                          <button onClick={() => setTimeframeMode('quarters')} className={`flex-1 py-1 text-xs font-bold rounded ${timeframeMode === 'quarters' ? 'bg-green-100 text-green-800' : 'text-gray-500'}`}>Quarterly</button>
                          <button onClick={() => setTimeframeMode('halves')} className={`flex-1 py-1 text-xs font-bold rounded ${timeframeMode === 'halves' ? 'bg-green-100 text-green-800' : 'text-gray-500'}`}>Half-Yearly</button>
                      </div>
                  </div>
              </div>
              
              <div className="mt-4 pt-4 border-t border-gray-200 dark:border-gray-600">
                  <div className="flex items-center justify-between mb-3">
                      <label className="block text-xs font-bold text-gray-500 uppercase tracking-wider">Select Period(s):</label>
                      {timeframeMode === 'months' && (
                          <div className="flex gap-2">
                              <button onClick={selectAllMonths} className="px-3 py-1 bg-green-50 text-green-700 border border-green-200 rounded text-[10px] font-bold hover:bg-green-100 transition-colors">Select All</button>
                              <button onClick={clearAllMonths} className="px-3 py-1 bg-gray-50 text-gray-700 border border-gray-200 rounded text-[10px] font-bold hover:bg-gray-100 transition-colors">Clear All</button>
                          </div>
                      )}
                  </div>
                  
                  {timeframeMode === 'months' && (
                      <div className="flex flex-wrap gap-2 animate-fade-in">
                          {ENGLISH_MONTHS.map((m, idx) => (
                              <button key={idx} onClick={() => toggleMonth(idx + 1)} className={`px-3 py-1.5 rounded-md text-xs font-bold border transition-colors ${selectedMonths.includes(idx + 1) ? 'bg-green-600 text-white border-green-700' : 'bg-white text-gray-700 border-gray-300 hover:bg-gray-100'}`}>{m}</button>
                          ))}
                      </div>
                  )}
                  {timeframeMode === 'quarters' && (
                      <div className="flex gap-3 animate-fade-in">
                          {QUARTERS.map(q => (
                              <button key={q.id} onClick={() => selectQuarter(q.id)} className={`flex-1 py-2 rounded-lg text-sm font-bold border transition-all ${JSON.stringify(selectedMonths) === JSON.stringify(q.months) ? 'bg-green-600 text-white border-green-700 shadow-md' : 'bg-white text-gray-700 border-gray-300 hover:bg-gray-100'}`}>{q.label}</button>
                          ))}
                      </div>
                  )}
                  {timeframeMode === 'halves' && (
                      <div className="flex gap-4 animate-fade-in">
                          {HALVES.map(h => (
                              <button key={h.id} onClick={() => selectHalf(h.id)} className={`flex-1 py-3 rounded-lg text-sm font-bold border transition-all ${JSON.stringify(selectedMonths) === JSON.stringify(h.months) ? 'bg-green-600 text-white border-green-700 shadow-md' : 'bg-white text-gray-700 border-gray-300 hover:bg-gray-100'}`}>{h.label}</button>
                          ))}
                      </div>
                  )}
              </div>
          </div>
      </div>

      {submissionStats && !isInstitutionUser && (
          <div className="bg-green-50 dark:bg-green-900/10 p-4 rounded-xl border border-green-200 dark:border-green-800 flex items-center justify-between mb-4 no-print shadow-sm animate-in fade-in slide-in-from-top-2 duration-300">
              <div className="flex items-center gap-4">
                  <div className="bg-green-600 text-white p-2.5 rounded-xl shadow-lg shadow-green-200 dark:shadow-none">
                    <Check className="w-6 h-6 stroke-[3px]" />
                  </div>
                  <div>
                      <h4 className="text-sm font-black text-green-900 dark:text-green-300 uppercase tracking-wider">Month Submissions</h4>
                      <p className="text-xs text-green-700 dark:text-green-400 font-bold">{submissionStats.monthName} {submissionStats.year}</p>
                  </div>
              </div>
              <div className="flex gap-8 items-end">
                  <div className="text-right">
                      <p className="text-[10px] font-black text-green-600 dark:text-green-500 uppercase tracking-widest mb-1">Submitted</p>
                      <div className="flex items-baseline gap-1">
                        <span className="text-3xl font-black text-green-900 dark:text-white leading-none">{submissionStats.submitted}</span>
                        <span className="text-lg font-bold text-gray-400 dark:text-gray-600 leading-none">/ {submissionStats.total}</span>
                      </div>
                  </div>
              </div>
          </div>
      )}

      <div id="print-wrapper" className="space-y-10">
        {/* Main EPI Report */}
        <div className="overflow-x-auto rounded-xl border border-gray-400 dark:border-gray-600 shadow-sm" id="epi-report-container">
            <table id="epi-report-table" className="min-w-full border-collapse border border-gray-400 dark:border-gray-600 text-[9px]">
            <thead>
                <tr>
                    <th colSpan={is2027OrLater ? 53 : 50} className="border border-gray-400 p-3 text-lg font-bold text-center theme-green-header bg-emerald-800 text-white dark:bg-green-900 uppercase tracking-widest">
                        Main EPI Report{currentInstitutionName}
                    </th>
                </tr>
                <tr className="theme-green-header bg-emerald-800 text-white dark:bg-green-900">
                    <th rowSpan={2} className="border border-gray-400 p-2 w-24">DISTRICT</th>
                    <th rowSpan={2} className="border border-gray-400 p-1">Total Pop.</th>
                    <th rowSpan={2} className="border border-gray-400 p-1 w-20">Live Birth</th>
                    <th rowSpan={2} className="border border-gray-400 p-1 w-20">Surv. Infants</th>
                    {['BCG','OPV1','OPV2','Hexa 1','Hexa 2','Penta 3','PCV-1','Rota 1','Rota 2','PCV-2'].map(v => (
                        <th key={v} colSpan={2} className="border border-gray-400 p-1">{v}</th>
                    ))}
                    <th rowSpan={2} className="border border-gray-400 p-1 theme-green-sub bg-emerald-600 dark:bg-green-800">MMR1 Tgt</th>
                    <th colSpan={2} className="border border-gray-400 p-1">{is2027OrLater ? 'ACWY' : 'Varic.'}</th>
                    <th colSpan={2} className="border border-gray-400 p-1">MMR1</th>
                    <th colSpan={2} className="border border-gray-400 p-1">Vit.A1</th>
                    <th rowSpan={2} className="border border-gray-400 p-1 theme-green-sub bg-emerald-600 dark:bg-green-800">{is2027OrLater ? 'Varic.1 Tgt' : 'PCV Tgt'}</th>
                    <th colSpan={2} className="border border-gray-400 p-1">{is2027OrLater ? 'Varic.1' : 'PCV B.'}</th>
                    <th colSpan={2} className="border border-gray-400 p-1">Penta B.</th>
                    {is2027OrLater && (
                        <>
                            <th rowSpan={2} className="border border-gray-400 p-1 theme-green-sub bg-emerald-600 dark:bg-green-800">16m Tgt</th>
                            <th colSpan={2} className="border border-gray-400 p-1">PCV20</th>
                            <th colSpan={2} className="border border-gray-400 p-1">HAV-1</th>
                        </>
                    )}
                    <th rowSpan={2} className="border border-gray-400 p-1 theme-green-sub bg-emerald-600 dark:bg-green-800">MMR2 Tgt</th>
                    <th colSpan={2} className="border border-gray-400 p-1">MMR-2</th>
                    <th colSpan={2} className="border border-gray-400 p-1">Vit.A2</th>
                    <th colSpan={2} className="border border-gray-400 p-1">OPV B.</th>
                    {!is2027OrLater && <th colSpan={2} className="border border-gray-400 p-1">HAV-1</th>}
                    <th rowSpan={2} className="border border-gray-400 p-1 theme-green-sub bg-emerald-600 dark:bg-green-800">HepA2 Tgt</th>
                    <th colSpan={2} className="border border-gray-400 p-1">Flu</th>
                    <th colSpan={2} className="border border-gray-400 p-1">HepA2</th>
                </tr>
                <tr className="theme-green-header bg-emerald-800 text-white dark:bg-green-900">
                {Array.from({ length: is2027OrLater ? 22 : 21 }).map((_, i) => (
                    <React.Fragment key={i}>
                        <th className="border border-gray-400 p-0.5 min-w-[20px] theme-green-light bg-emerald-100 text-black">V</th>
                        <th className="border border-gray-400 p-0.5 min-w-[20px] theme-green-light bg-emerald-100 text-black">%</th>
                    </React.Fragment>
                ))}
                </tr>
            </thead>
            <tbody>
                {selectedInstitutionId === 'all' && aggregatedData.rows.map((row: any) => (
                <tr key={row.stateName}>
                    <td className="border border-gray-400 p-1 font-bold text-center bg-gray-label dark:bg-gray-800 dark:text-white">{row.stateName}</td>
                    {renderDataCells(row)}
                </tr>
                ))}
                <tr className="bg-green-total theme-green-light bg-emerald-100 dark:bg-green-900 border-t-2 border-black">
                    {renderDataCells(aggregatedData.totals, true)}
                </tr>
            </tbody>
            </table>
        </div>

        {/* Influenza doses report - Centered Container, Table Fills Container */}
        <div className="w-full max-w-5xl mx-auto overflow-x-auto rounded-xl border border-gray-300 dark:border-gray-600 shadow-sm" id="flu-report-container">
            <table id="flu-report-table" className="w-full border-collapse border-none text-xs table-fixed">
                <colgroup>
                    {Array.from({ length: 8 }).map((_, i) => (
                        <col key={i} style={{ width: '12.5%' }} />
                    ))}
                </colgroup>
                <thead>
                    <tr>
                        <th colSpan={8} className="theme-orange-header bg-orange-700 dark:bg-orange-800 p-2 border-b border-black font-bold text-white text-lg text-center uppercase tracking-wide">
                            Influenza doses given in the reporting month
                        </th>
                    </tr>
                    <tr>
                        <th rowSpan={2} className="theme-orange-sub bg-orange-200 dark:bg-orange-900/50 p-1 border-r border-b border-black font-bold text-black dark:text-gray-200 text-center align-middle">Criteria</th>
                        <th colSpan={3} className="theme-orange-sub bg-orange-200 dark:bg-orange-900/50 p-1 border-r border-b border-black font-bold text-black dark:text-gray-200 text-center">Target</th>
                        <th colSpan={3} className="theme-orange-sub bg-orange-200 dark:bg-orange-900/50 p-1 border-r border-b border-black font-bold text-black dark:text-gray-200 text-center">Doses Given</th>
                        <th rowSpan={2} className="theme-orange-sub bg-orange-200 dark:bg-orange-900/50 p-1 border-b border-black font-bold text-black dark:text-gray-200 align-middle text-center">Cov %</th>
                    </tr>
                    <tr>
                        <th className="theme-orange-light bg-orange-50 dark:bg-orange-900/30 border-r border-b border-black font-bold text-black dark:text-gray-200 text-[10px] p-0.5 text-center">Omani</th>
                        <th className="theme-orange-light bg-orange-50 dark:bg-orange-900/30 border-r border-b border-black font-bold text-black dark:text-gray-200 text-[10px] p-0.5 text-center">Non-Omani</th>
                        <th className="theme-orange-sub bg-orange-200 dark:bg-orange-800 border-r border-b border-black font-bold text-black dark:text-gray-200 text-[10px] p-0.5 text-center">Total</th>
                        <th className="theme-orange-light bg-orange-50 dark:bg-orange-900/30 border-r border-b border-black font-bold text-black dark:text-gray-200 text-[10px] p-0.5 text-center">Omani</th>
                        <th className="theme-orange-light bg-orange-50 dark:bg-orange-900/30 border-r border-b border-black font-bold text-black dark:text-gray-200 text-[10px] p-0.5 text-center">Non-Omani</th>
                        <th className="theme-orange-sub bg-orange-200 dark:bg-orange-800 border-r border-b border-black font-bold text-black dark:text-gray-200 text-[10px] p-0.5 text-center">Total</th>
                    </tr>
                </thead>
                <tbody>
                    {influenzaAggregatedData.map((row, index) => (
                        <tr key={index} className="bg-white dark:bg-gray-800">
                            <td className="border-r border-b border-black p-1 font-bold text-black dark:text-white text-center">{row.label}</td>
                            <td className="border-r border-b border-black p-1 text-center dark:text-gray-200 text-sm font-bold">{row.tOmani}</td>
                            <td className="border-r border-b border-black p-1 text-center dark:text-gray-200 text-sm font-bold">{row.tNon}</td>
                            <td className="border-r border-b border-black p-1 text-center font-bold bg-gray-label dark:bg-gray-700 dark:text-white text-sm">{row.tTotal}</td>
                            <td className="border-r border-b border-black p-1 text-center dark:text-gray-200 text-sm font-bold">{row.gOmani}</td>
                            <td className="border-r border-b border-black p-1 text-center dark:text-gray-200 text-sm font-bold">{row.gNon}</td>
                            <td className="border-r border-b border-black p-1 text-center font-bold bg-gray-label dark:bg-gray-700 dark:text-white text-sm">{row.gTotal}</td>
                            <td className={`border-b border-black p-1 text-center font-bold text-sm ${row.percent >= 100 ? 'text-green-700' : 'text-blue-700'}`}>{row.percent}%</td>
                        </tr>
                    ))}
                </tbody>
            </table>
        </div>

        {/* T-dap doses report - Centered Container, Table Fills Container */}
        <div className="w-full max-w-3xl mx-auto overflow-x-auto rounded-xl border border-gray-300 dark:border-gray-600 shadow-sm" id="tdap-report-container">
            <table id="tdap-report-table" className="w-full border-collapse border-none text-xs table-fixed">
                <colgroup>
                    {Array.from({ length: 7 }).map((_, i) => (
                        <col key={i} style={{ width: `${100 / 7}%` }} />
                    ))}
                </colgroup>
                <thead>
                    <tr>
                        <th colSpan={7} className="theme-blue-header bg-blue-800 dark:bg-blue-800 p-2 border-b border-black font-bold text-white text-lg text-center uppercase tracking-wide">
                            T-dap doses given in the reporting month
                        </th>
                    </tr>
                    <tr>
                        <th className="theme-blue-sub bg-blue-200 dark:bg-blue-900/50 p-1 border-r border-b border-black font-bold text-black dark:text-gray-200 text-center align-middle">Criteria</th>
                        <th colSpan={3} className="theme-blue-sub bg-blue-200 dark:bg-blue-900/50 p-1 border-r border-b border-black font-bold text-black dark:text-gray-200 text-center">Target</th>
                        <th colSpan={3} className="theme-blue-sub bg-blue-200 dark:bg-blue-900/50 p-1 border-b border-black font-bold text-black dark:text-gray-200 text-center">Doses Given</th>
                    </tr>
                    <tr>
                        <th className="theme-blue-sub bg-blue-200 dark:bg-blue-900/50 border-r border-b border-black font-bold text-black dark:text-gray-200 text-[11px] p-1 text-center">Pregnant</th>
                        <th className="theme-blue-sub bg-blue-200 dark:bg-blue-900/50 border-r border-b border-black font-bold text-black dark:text-gray-200 text-[10px] p-0.5 text-center">Omani</th>
                        <th className="theme-blue-sub bg-blue-100 dark:bg-blue-900/30 border-r border-b border-black font-bold text-black dark:text-gray-200 text-[10px] p-0.5 text-center">Non-Omani</th>
                        <th className="theme-blue-header bg-blue-800 dark:bg-blue-800 border-r border-b border-black font-bold text-white dark:text-gray-200 text-[10px] p-0.5 text-center">Total</th>
                        <th className="theme-blue-sub bg-blue-200 dark:bg-blue-900/50 border-r border-b border-black font-bold text-black dark:text-gray-200 text-[10px] p-0.5 text-center">Omani</th>
                        <th className="theme-blue-sub bg-blue-100 dark:bg-blue-900/30 border-r border-b border-black font-bold text-black dark:text-gray-200 text-[10px] p-0.5 text-center">Non-Omani</th>
                        <th className="theme-blue-header bg-blue-800 dark:bg-blue-800 border-b border-black font-bold text-white dark:text-gray-200 text-[10px] p-0.5 text-center">Total</th>
                    </tr>
                </thead>
                <tbody>
                    <tr className="bg-white dark:bg-gray-800 h-10">
                        <td className="border-r border-b border-black p-1 font-bold text-black dark:text-white text-center text-sm">{tdapAggregatedData.pregnantCol1Total}</td>
                        <td className="border-r border-b border-black p-1 text-center dark:text-gray-200 text-sm font-bold">{tdapAggregatedData.tOmani}</td>
                        <td className="border-r border-b border-black p-1 text-center dark:text-gray-200 text-sm font-bold">{tdapAggregatedData.tNon}</td>
                        <td className="border-r border-b border-black p-1 text-center font-bold bg-gray-label dark:bg-gray-700 dark:text-white text-sm">{tdapAggregatedData.tTotal}</td>
                        <td className="border-r border-b border-black p-1 text-center dark:text-gray-200 text-sm font-bold">{tdapAggregatedData.gOmani}</td>
                        <td className="border-r border-b border-black p-1 text-center dark:text-gray-200 text-sm font-bold">{tdapAggregatedData.gNon}</td>
                        <td className="border-b border-black p-1 text-center font-bold bg-gray-label dark:bg-gray-700 dark:text-white text-sm">{tdapAggregatedData.gTotal}</td>
                    </tr>
                </tbody>
            </table>
        </div>

        {/* Other than EPI report */}
        <div className="w-full overflow-x-auto rounded-xl border border-gray-400 dark:border-gray-600 shadow-sm" id="other-epi-report-container">
            <table id="other-epi-report-table" className="min-w-full border-collapse border border-black text-[8px] table-fixed">
                <colgroup>
                    {Array.from({ length: activeOtherEpiKeys.length + 1 }).map((_, i) => (
                        <col key={i} style={{ width: `${100 / (activeOtherEpiKeys.length + 1)}%` }} />
                    ))}
                </colgroup>
                <thead>
                    <tr>
                        <th colSpan={activeOtherEpiKeys.length + 1} className="theme-other-header bg-[#A3B18A] p-2 border border-black font-bold text-black text-sm text-center uppercase tracking-wide">
                            Other than EPI vaccines Report for {selectedYear}
                        </th>
                    </tr>
                    {hasNov2026OrLater ? (
                        <tr className="theme-other-sub bg-[#DAD7CD]">
                            <th className="border border-black p-0.5 font-bold text-black text-center text-[10px] sm:text-xs"></th>
                            {otherEpiColumnsNov2026.map(col => (
                                <th key={col.key} className="border border-black p-0.5 font-bold text-black text-center text-[10px] sm:text-xs">{col.label}</th>
                            ))}
                        </tr>
                    ) : (
                        <>
                            <tr className="theme-other-sub bg-[#DAD7CD]">
                                <th rowSpan={2} className="border border-black p-0.5 font-bold text-black text-center text-[10px] sm:text-xs"></th>
                                <th rowSpan={2} className="border border-black p-0.5 font-bold text-black text-center text-[10px] sm:text-xs">Yellow Fever</th>
                                <th colSpan={2} className="border border-black p-0.5 font-bold text-black text-center text-[10px] sm:text-xs">Typhoid</th>
                                <th rowSpan={2} className="border border-black p-0.5 font-bold text-black text-center text-[10px] sm:text-xs">Meningoc.</th>
                                <th colSpan={2} className="border border-black p-0.5 font-bold text-black text-center text-[10px] sm:text-xs">Rabies (IU)</th>
                                <th rowSpan={2} className="border border-black p-0.5 font-bold text-black text-center text-[10px] sm:text-xs">Anti-Rab.</th>
                                <th rowSpan={2} className="border border-black p-0.5 font-bold text-black text-center text-[10px] sm:text-xs">Hep-B Ad.</th>
                                <th rowSpan={2} className="border border-black p-0.5 font-bold text-black text-center text-[10px] sm:text-xs">PPD</th>
                                <th rowSpan={2} className="border border-black p-0.5 font-bold text-black text-center text-[10px] sm:text-xs">IPV</th>
                                <th rowSpan={2} className="border border-black p-0.5 font-bold text-black text-center text-[10px] sm:text-xs">MMR</th>
                                <th rowSpan={2} className="border border-black p-0.5 font-bold text-black text-center text-[10px] sm:text-xs">Varicella</th>
                                <th rowSpan={2} className="border border-black p-0.5 font-bold text-black text-center text-[10px] sm:text-xs">Tdap</th>
                                <th rowSpan={2} className="border border-black p-0.5 font-bold text-black text-center text-[10px] sm:text-xs">Others</th>
                            </tr>
                            <tr className="theme-other-sub bg-[#DAD7CD]">
                                <th className="border border-black p-0.5 font-bold text-black text-center text-[9px]">20 doses</th>
                                <th className="border border-black p-0.5 font-bold text-black text-center text-[9px]">Mono</th>
                                <th className="border border-black p-0.5 font-bold text-black text-center text-[9px]">300 IU</th>
                                <th className="border border-black p-0.5 font-bold text-black text-center text-[9px]">750 IU</th>
                            </tr>
                        </>
                    )}
                </thead>
                <tbody>
                    <tr className="bg-white dark:bg-gray-800">
                        <td className="border border-black p-0.5 font-bold bg-gray-label text-center">Admin.</td>
                        {activeOtherEpiKeys.map(k => (
                            <td key={k} className="border border-black p-0.5 text-center text-[10px] font-bold">{otherEpiAggregatedData.admin[k]}</td>
                        ))}
                    </tr>
                    <tr className="bg-white dark:bg-gray-800">
                        <td className="border border-black p-0.5 font-bold bg-gray-label text-center">Usable</td>
                        {activeOtherEpiKeys.map(k => (
                            <td key={k} className="border border-black p-0.5 text-center text-[10px] font-bold">{otherEpiAggregatedData.usable[k]}</td>
                        ))}
                    </tr>
                    <tr className="bg-white dark:bg-gray-800">
                        <td className="border border-black p-0.5 font-bold bg-gray-label text-center">Doses</td>
                        {activeOtherEpiKeys.map(k => (
                            <td key={k} className="border border-black p-0.5 font-bold text-center text-[10px] font-bold">{otherEpiAggregatedData.doses[k]}</td>
                        ))}
                    </tr>
                </tbody>
            </table>
        </div>
      </div>
    </div>
  );
};
