
import { AttendanceStatus, AbsenceReason, EvaluationType, PerformanceLevel, PeriodicReviewStatus } from '../types';

export const translationMap: Record<string, string> = {
  // Attendance
  [AttendanceStatus.PRESENT]: 'Present',
  [AttendanceStatus.ABSENT]: 'Absent',
  [AttendanceStatus.LATE]: 'Late',
  'not_recorded': 'Not Recorded',

  // Absence Reasons
  [AbsenceReason.WITH_EXCUSE]: 'With Excuse',
  [AbsenceReason.WITHOUT_EXCUSE]: 'Without Excuse',
  
  // Evaluation Type
  [EvaluationType.MEMORIZATION]: 'New Memorization',
  [EvaluationType.REVIEW]: 'Review',

  // Performance
  [PerformanceLevel.EXCELLENT]: 'Excellent',
  [PerformanceLevel.VERY_GOOD]: 'Very Good',
  [PerformanceLevel.GOOD]: 'Good',
  [PerformanceLevel.ACCEPTABLE]: 'Acceptable',
  [PerformanceLevel.WEAK]: 'Weak',
  [PerformanceLevel.ONE_ERROR]: 'One Error',
  [PerformanceLevel.TWO_ERRORS]: 'Two Errors',
  [PerformanceLevel.THREE_ERRORS]: '3 Errors',
  [PerformanceLevel.FOUR_ERRORS]: '4 Errors',
  [PerformanceLevel.FIVE_ERRORS]: '5 Errors',
  [PerformanceLevel.MORE_THAN_FIVE_ERRORS]: 'More than 5 Errors',

  // Periodic Review (values overlap with PerformanceLevel)
};

export const renderCell = (value: any, type?: string) => {
  if (value === undefined || value === null || value === '') return '—';
  
  if (type === 'translation') {
      return translationMap[value as string] || value;
  }
  
  if (type === 'array' && Array.isArray(value)) {
      return value.join(', ');
  }

  return value;
};

interface ExportHeader {
  key: string;
  label: string;
  type?: string;
}

export const exportToWord = (
  headers: ExportHeader[],
  data: any[],
  fileName: string,
  reportTitle?: string
) => {
  const tableHeaders = headers.map(h => h.label);
  
  const tableRowsHtml = data.map(item => {
    const rowCellsHtml = headers.map(header => {
      const value = item[header.key];
      return `<td style="border: 1px solid #ddd; padding: 5px; text-align: left;">${renderCell(value, header.type)}</td>`;
    }).join('');
    return `<tr>${rowCellsHtml}</tr>`;
  }).join('');

  let htmlContent = `
    <html lang="en">
    <head>
        <meta charset="utf-8">
        <title>${reportTitle || fileName}</title>
        <style>
            body { font-family: sans-serif; direction: ltr; }
            table { width: 100%; border-collapse: collapse; }
            th { background-color: #E6F4EA; color: #004D40; border: 1px solid #ddd; padding: 5px; }
        </style>
    </head>
    <body>
  `;

  if (reportTitle) {
    htmlContent += `<h1 style="text-align: center; color: #006A4E;">${reportTitle}</h1>`;
  }

  htmlContent += `
    <table>
        <thead><tr>${tableHeaders.map(h => `<th>${h}</th>`).join('')}</tr></thead>
        <tbody>${tableRowsHtml}</tbody>
    </table>
    </body></html>
  `;

  const blob = new Blob([htmlContent], { type: 'application/msword;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `${fileName}.doc`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
};
