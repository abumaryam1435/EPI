
import React, { useState, useContext, useEffect, useMemo, useRef, useCallback } from 'react';
import { AppContext } from '../App';
import { MONTHS_AR } from '../constants';
import { MonthlyReport, UserRole } from '../types';
import { isSmartMatch } from '../utils/searchUtils';
import { exportMonthlyEntryToExcel } from '../utils/exportMonthlyEntryExcel';
import Modal from './Modal';

type HasDataset = HTMLElement & { dataset: DOMStringMap };

// --- Data Definitions ---

const MONTHS_SHORT_EN = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

export interface InfluenzaCriterionItem {
    label: string;
    keyIndex: number;
}

export const influenzaCriteria = [
    'Pregnant', 'Pilgrims/Umrah', 'Elderly', "HCW's", 'DM', 'HTN', 'Asthma', 
    'Children 24 months', 'Immunocompromised', 'Others'
];

export const getInfluenzaCriteria = (year: number, month: number): InfluenzaCriterionItem[] => {
    const isNov2026OrLater = year > 2026 || (year === 2026 && month >= 11);
    if (isNov2026OrLater) {
        return [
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
    }
    return influenzaCriteria.map((label, idx) => ({ label, keyIndex: idx }));
};

export const usedVialsVaccines = [
    'BCG', 'OPV', 'Rota', 'Hep-valent', 'Penta', 'Hep-B', 'MMR', 'PCV13', 
    'IPV', 'Varicella', 'Hep-A', 'DT', 'TD', 'HIP', 'Influenza'
];

export const usedVialsVaccinesNov2026 = [
    'BCG', 'OPV', 'Rota', 'Hep-valent', 'Penta', 'Hep-B', 'MMR', 'PCV20', 'ACWY',
    'IPV', 'Varicella', 'Hep-A', 'DT', 'TD', 'HIP', 'Influenza'
];

export const getUsedVialsVaccines = (year: number, month: number): string[] => {
    const isNov2026OrLater = year > 2026 || (year === 2026 && month >= 11);
    return isNov2026OrLater ? usedVialsVaccinesNov2026 : usedVialsVaccines;
};

export const otherEpiColumnInputKeys = [
    'yellow_fever', 'typhoid_20', 'typhoid_mono', 'meningococcal', 
    'rabies_300', 'rabies_750', 'anti_rabies', 'hepb_adult', 'ppd', 
    'ipv', 'mmr', 'varicella', 'tdap', 'others'
];

export const otherEpiColumnInputKeysNov2026 = [
    'yellow_fever', 'typhoid', 'meningococcal', 
    'rabies_serum', 'anti_rabies', 'hepb_adult', 'ppd', 
    'ipv', 'mmr', 'varicella', 'tdap', 'pcv20', 'hpv', 'hib', 'others'
];

export const otherEpiTableHeadersDefinition: ({ text: string; rowSpan?: number; colSpan?: number; isOthers?: boolean } | null)[][] = [
    [
        { text: '', rowSpan: 2, colSpan: 1 },
        { text: 'Yellow Fever', rowSpan: 2, colSpan: 1 },
        { text: 'Typhoid', rowSpan: 1, colSpan: 2 },
        { text: 'Meningococcal', rowSpan: 2, colSpan: 1 },
        { text: 'Rabies serum (IU)', rowSpan: 1, colSpan: 2 },
        { text: 'Anti-Rabies', rowSpan: 2, colSpan: 1 },
        { text: 'Hep-B (Adult)', rowSpan: 2, colSpan: 1 },
        { text: 'PPD', rowSpan: 2, colSpan: 1 },
        { text: 'IPV', rowSpan: 2, colSpan: 1 },
        { text: 'MMR', rowSpan: 2, colSpan: 1 },
        { text: 'Varicella', rowSpan: 2, colSpan: 1 },
        { text: 'Tdap', rowSpan: 2, colSpan: 1 },
        { text: 'Others', rowSpan: 2, colSpan: 1, isOthers: true }
    ],
    [
        null, null,
        { text: '20 doses', colSpan: 1 }, { text: 'Mono', colSpan: 1 },
        null,
        { text: '2 ml (300)', colSpan: 1 }, { text: '2 ml (750)', colSpan: 1 },
        null, null, null, null, null, null, null, null,
    ]
];

export const otherEpiTableHeadersDefinitionNov2026: ({ text: string; rowSpan?: number; colSpan?: number; isOthers?: boolean } | null)[][] = [
    [
        { text: '', rowSpan: 1, colSpan: 1 },
        { text: 'Yellow Fever', rowSpan: 1, colSpan: 1 },
        { text: 'Typhoid', rowSpan: 1, colSpan: 1 },
        { text: 'Meningococcal', rowSpan: 1, colSpan: 1 },
        { text: 'Rabies serum (IU)', rowSpan: 1, colSpan: 1 },
        { text: 'Anti-Rabies', rowSpan: 1, colSpan: 1 },
        { text: 'Hep-B (Adult)', rowSpan: 1, colSpan: 1 },
        { text: 'PPD', rowSpan: 1, colSpan: 1 },
        { text: 'IPV', rowSpan: 1, colSpan: 1 },
        { text: 'MMR', rowSpan: 1, colSpan: 1 },
        { text: 'Varicella', rowSpan: 1, colSpan: 1 },
        { text: 'Tdap', rowSpan: 1, colSpan: 1 },
        { text: 'PCV20', rowSpan: 1, colSpan: 1 },
        { text: 'HPV', rowSpan: 1, colSpan: 1 },
        { text: 'HIB', rowSpan: 1, colSpan: 1 },
        { text: 'Others', rowSpan: 1, colSpan: 1, isOthers: true }
    ]
];

export const getOtherEpiConfig = (year: number, month: number) => {
    const isNov2026OrLater = year > 2026 || (year === 2026 && month >= 11);
    return isNov2026OrLater
        ? { keys: otherEpiColumnInputKeysNov2026, headers: otherEpiTableHeadersDefinitionNov2026 }
        : { keys: otherEpiColumnInputKeys, headers: otherEpiTableHeadersDefinition };
};

export const childImmunizationDataDefinition = [
    { type: 'normal' as const, label: 'BCG', key: 'bcg' },
    { 
        type: 'grouped' as const, 
        label: 'HBV 1st dose', 
        key: 'hbv1_grouped',
        rows: [
            { label: '<24hrs', key: 'hbv1_lt24' }, 
            { label: '>24hrs', key: 'hbv1_gt24' }
        ] 
    },
    { type: 'normal' as const, label: 'Hexavalent - 1st dose', key: 'hexa1' },
    { type: 'normal' as const, label: 'Rota - 1st dose', key: 'rota1' },
    { type: 'normal' as const, label: 'PCV - 1st dose', key: 'pcv1' },
    { type: 'normal' as const, label: 'Hexavalent - 2nd dose', key: 'hexa2' },
    { type: 'normal' as const, label: 'Rota - 2nd dose', key: 'rota2' },
    { type: 'normal' as const, label: 'OPV - 1st dose', key: 'opv1' },
    { type: 'normal' as const, label: 'PCV - 2nd dose', key: 'pcv2' },
    { type: 'normal' as const, label: 'Penta - 1st dose', key: 'penta1' },
    { type: 'normal' as const, label: 'OPV - 2nd dose', key: 'opv2' },
    { type: 'merged_gt1_only' as const, label: 'Vit. A(100,000)', key: 'vit_a100000' },
    { type: 'merged_gt1_only' as const, label: 'MMR-1st', key: 'mmr1st' },
    { type: 'merged_gt1_only' as const, label: 'Varicella', key: 'varicella' },
    { type: 'merged_gt1_only' as const, label: 'PCV Booster', key: 'pcvbooster' },
    { type: 'merged_gt1_only' as const, label: 'Penta Booster', key: 'pentabooster' },
    { type: 'merged_gt1_only' as const, label: 'Vit.A (200,000)', key: 'vit_a200000' },
    { type: 'merged_gt1_only' as const, label: 'MMR-2nd', key: 'mmr2nd' },
    { type: 'merged_gt1_only' as const, label: 'Hepatitis A 1st dose', key: 'hepatitis_a1st_dose' },
    { type: 'merged_gt1_only' as const, label: 'OPV - 3rd dose', key: 'opv3rd_dose' },
    { type: 'merged_gt1_only' as const, label: 'Hepatitis A 2nd dose', key: 'hepatitis_a2nd_dose' },
    { type: 'merged_gt1_only' as const, label: 'Infellunza vaccine', key: 'infellunza_vaccine' },
    { type: 'normal' as const, label: 'HBV - 1st dose', key: 'hbv_1_dose' },
    { type: 'normal' as const, label: 'HBV-2nd dose', key: 'hbv_2_dose' },
    { type: 'normal' as const, label: 'HBV-3rd dose', key: 'hbv_3_dose' },
    { type: 'normal' as const, label: 'HIB-1st dose', key: 'hib_1_dose' },
    { type: 'normal' as const, label: 'HIB-2nd dose', key: 'hib_2_dose' },
    { type: 'normal' as const, label: 'HIB-3rd dose', key: 'hib_3_dose' },
    { type: 'normal' as const, label: 'DT', key: 'dt' },
    { type: 'normal' as const, label: 'Td', key: 'td' },
    { type: 'normal' as const, label: 'IPV', key: 'ipv' }
];

export const childImmunizationDataDefinitionNov2026 = [
    { type: 'normal' as const, label: 'BCG', key: 'bcg' },
    { 
        type: 'grouped' as const, 
        label: 'HBV 1st dose', 
        key: 'hbv1_grouped',
        rows: [
            { label: '<24hrs', key: 'hbv1_lt24' }, 
            { label: '>24hrs', key: 'hbv1_gt24' }
        ] 
    },
    { type: 'normal' as const, label: 'Hexavalent - 1st dose', key: 'hexa1' },
    { type: 'normal' as const, label: 'Rota - 1st dose', key: 'rota1' },
    { type: 'normal' as const, label: 'PCV - 1st dose', key: 'pcv1' },
    { type: 'normal' as const, label: 'Hexavalent - 2nd dose', key: 'hexa2' },
    { type: 'normal' as const, label: 'Rota - 2nd dose', key: 'rota2' },
    { type: 'normal' as const, label: 'OPV - 1st dose', key: 'opv1' },
    { type: 'normal' as const, label: 'PCV - 2nd dose', key: 'pcv2' },
    { type: 'normal' as const, label: 'Penta - 1st dose', key: 'penta1' },
    { type: 'normal' as const, label: 'OPV - 2nd dose', key: 'opv2' },
    { type: 'normal' as const, label: 'Seasonal Influenza', key: 'seasonal_influenza' },
    { type: 'merged_gt1_only' as const, label: 'Vit. A(100,000)', key: 'vit_a100000' },
    { type: 'merged_gt1_only' as const, label: 'MMR-1st', key: 'mmr1st' },
    { type: 'merged_gt1_only' as const, label: 'Meningococcal ACWY', key: 'meningococcal_acwy' },
    { type: 'merged_gt1_only' as const, label: 'Varicella-1', key: 'varicella_1' },
    { type: 'merged_gt1_only' as const, label: 'Penta -2', key: 'penta_2' },
    { type: 'merged_gt1_only' as const, label: 'PCV-Booster', key: 'pcvbooster' },
    { type: 'merged_gt1_only' as const, label: 'Hepatitis A 1st dose', key: 'hepatitis_a1st_dose' },
    { type: 'merged_gt1_only' as const, label: 'MMR-2nd', key: 'mmr2nd' },
    { type: 'merged_gt1_only' as const, label: 'Vit.A (200,000) IU', key: 'vit_a200000' },
    { type: 'merged_gt1_only' as const, label: 'OPV - 3rd dose', key: 'opv3rd_dose' },
    { type: 'merged_gt1_only' as const, label: 'Hepatitis A 2nd dose', key: 'hepatitis_a2nd_dose' },
    { type: 'merged_gt1_only' as const, label: 'Seasonal Influenza -2yr', key: 'seasonal_influenza_2yr' },
    { type: 'merged_gt1_only' as const, label: 'Seasonal Influenza -3yr', key: 'seasonal_influenza_3yr' },
    { type: 'merged_gt1_only' as const, label: 'Seasonal Influenza -4yr', key: 'seasonal_influenza_4yr' },
    { type: 'merged_gt1_only' as const, label: 'Varicella-2', key: 'varicella_2' },
    { type: 'normal' as const, label: 'HIB-1st dose', key: 'hib_1_dose' },
    { type: 'normal' as const, label: 'HIB-2nd dose', key: 'hib_2_dose' },
    { type: 'normal' as const, label: 'HIB-3rd dose', key: 'hib_3_dose' },
    { type: 'normal' as const, label: 'DT', key: 'dt' },
    { type: 'normal' as const, label: 'IPV', key: 'ipv' }
];

export const getChildImmunizationDataDefinition = (year: number, month: number) => {
    const isNov2026OrLater = year > 2026 || (year === 2026 && month >= 11);
    return isNov2026OrLater ? childImmunizationDataDefinitionNov2026 : childImmunizationDataDefinition;
};

export const adultImmunizationRows = [
    { label: 'DT 1st dose', key: 'dt1st_dose' },
    { label: 'DT 2nd dose', key: 'dt2nd_dose' },
    { label: 'DT 3rd dose', key: 'dt3rd_dose' },
    { label: 'TD 1st dose', key: 'td1st_dose' },
    { label: 'TD 2nd dose', key: 'td2nd_dose' },
    { label: 'TD 3rd dose', key: 'td3rd_dose' }
];

export interface Page2GroupItem {
    label: string;
    keyIndex: number;
}

export interface Page2Group {
    monthKey: string;
    items: Page2GroupItem[];
}

export const page2Groups = [
    { monthKey: '14m', items: ['MMR - 1st', 'Varicella', 'Vit A (100,000)', 'PCV Booster', 'Penta Booster'] },
    { monthKey: '20m', items: ['MMR - 2nd', 'Hepatitis A - 1st', 'OPV Booster', 'Vit A (200,000)'] },
    { monthKey: '26m', items: ['Hepatitis A-2nd', 'Influenza'] },
];

export const getPage2Groups = (year: number): Page2Group[] => {
    if (year >= 2027) {
        return [
            {
                monthKey: '14m',
                items: [
                    { label: 'MMR - 1st', keyIndex: 0 },
                    { label: 'Meningococcal ACWY', keyIndex: 1 },
                    { label: 'Vit A (100,000)', keyIndex: 2 },
                    { label: 'Varicella-1', keyIndex: 3 },
                    { label: 'Penta Booster', keyIndex: 4 },
                ],
            },
            {
                monthKey: '16m',
                items: [
                    { label: 'PCV20', keyIndex: 0 },
                    { label: 'HAV-1', keyIndex: 1 },
                ],
            },
            {
                monthKey: '20m',
                items: [
                    { label: 'MMR - 2nd', keyIndex: 0 },
                    { label: 'OPV Booster', keyIndex: 2 },
                    { label: 'Vit A (200,000)', keyIndex: 3 },
                ],
            },
            {
                monthKey: '26m',
                items: [
                    { label: 'Hepatitis A-2nd', keyIndex: 0 },
                    { label: 'Influenza', keyIndex: 1 },
                ],
            },
        ];
    }

    return page2Groups.map(group => ({
        monthKey: group.monthKey,
        items: group.items.map((label, idx) => ({ label, keyIndex: idx })),
    }));
};

export const vaccineRows = [
    { label: 'Target population given at Birth BCG', name: 'tp_bcg' },
    { label: 'Target population given at Birth HBV - 1st dose', name: 'tp_hbv1' },
    { label: 'Target population given Hexa - 1st dose', name: 'tp_hexa1' },
    { label: 'Target population given Rota - 1st dose', name: 'tp_rota1' },
    { label: 'Target population given PCV - 1st dose', name: 'tp_pcv1' },
    { label: 'Target population given Hexa - 2nd dose', name: 'tp_hexa2' },
    { label: 'Target population given Rota - 2nd dose', name: 'tp_rota2' },
    { label: 'Target population given OPV - 1st dose', name: 'tp_opv1' },
    { label: 'Target population given PCV - 2nd dose', name: 'tp_pcv2' },
    { label: 'Target population given Penta - 1st dose', name: 'tp_penta1' },
    { label: 'Target population given OPV - 2nd dose', name: 'tp_opv2' },
];

const textFields = {
    assessment: 'Self Assessment of immunization coverage at 8 months ago (primary immunization), 14 months (MMR-1st, Varicella, PCV Booster & Penta Booster), 20 months (MMR-2nd, Hepatitis A - 1st & OPV Booster), 25 month (Hepatitis A- 2nd & Influenza)',
    coverage: 'Coverage of children in your register aged 8 months ie. Children born 8 months ago. For example, if this is your monthly Report for January 2024 you should assess the coverage of the children (in your register) born in May 2023.',
};

const normalizeValueForComparison = (value: string | number | undefined | null): number | '' => {
    if (value === undefined || value === null || value === '') {
        return '';
    }
    const num = Number(value);
    return !isNaN(num) ? num : '';
};

const TdCell: React.FC<{ 
    children?: React.ReactNode, 
    className?: string, 
    colSpan?: number, 
    rowSpan?: number, 
    text?: string 
}> = ({ children, className = '', colSpan, rowSpan, text }) => (
    <td 
        className={`border border-black dark:border-gray-600 p-0.5 text-center align-middle text-base font-medium ${className}`} 
        colSpan={colSpan} 
        rowSpan={rowSpan}
    >
        {children || text}
    </td>
);

const FormInput = React.forwardRef<HTMLInputElement | HTMLTextAreaElement, { 
    type: 'number' | 'text' | 'textarea', 
    name: string, 
    value: any, 
    onChange: (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => void, 
    placeholder?: string, 
    'data-local-row': number,
    'data-local-col': number,
    onKeyDown: (e: React.KeyboardEvent<HTMLElement>) => void,
    readOnly?: boolean,
    className?: string
}>(({ type, name, value, onChange, placeholder, onKeyDown, readOnly, className = '', ...props }, ref) => {
    const handleFocus = (event: React.FocusEvent<HTMLInputElement | HTMLTextAreaElement>) => event.target.select();
    
    const finalPlaceholder = placeholder !== undefined ? placeholder : '';

    const handleKeyDown = (e: React.KeyboardEvent<HTMLElement>) => {
        if (type === 'number' && (e.key === '-' || e.key === 'e' || e.key === '+' || e.key === '.')) {
            e.preventDefault();
        }
        if (onKeyDown) {
            onKeyDown(e);
        }
    };

    const commonProps = {
        ref,
        name,
        value: value || '',
        onChange,
        onFocus: handleFocus,
        onKeyDown: handleKeyDown,
        placeholder: readOnly ? '' : finalPlaceholder,
        readOnly,
        className: `w-full h-full text-center outline-none border-none p-1 focus:bg-yellow-100 dark:focus:bg-yellow-900/50 text-lg font-bold dark:text-gray-200 ${readOnly ? 'bg-gray-100 dark:bg-gray-700' : 'bg-white dark:bg-gray-800'} ${className}`,
        autoComplete: 'off' as const,
        ...props
    };

    if (type === 'textarea') {
        return (
            <textarea
                {...commonProps}
                ref={ref as React.Ref<HTMLTextAreaElement>}
                rows={3}
                className={`${commonProps.className} resize-y`}
            />
        );
    }

    return (
        <input
            {...commonProps}
            ref={ref as React.Ref<HTMLInputElement>}
            type={type}
            min={type === 'number' ? "0" : undefined}
            onInput={(e) => {
                if (type === 'number' && e.currentTarget.value) {
                    const val = Number(e.currentTarget.value);
                    if (val < 0) e.currentTarget.value = '0';
                }
            }}
        />
    );
});

FormInput.displayName = 'FormInput';

const DisabledCell: React.FC<{ text?: string | number, className?: string }> = ({ text = '', className = '' }) => (
    <div className={`w-full h-full bg-gray-200 dark:bg-gray-700/50 flex items-center justify-center p-1 text-sm font-bold ${className}`}>
        {text}
    </div>
);

// --- Simple Rich Text Editor Component ---
const SimpleRichTextEditor: React.FC<{ 
    value: string; 
    onChange: (val: string) => void;
    onKeyDown?: (e: React.KeyboardEvent<HTMLElement>) => void;
    'data-local-row'?: number;
    'data-local-col'?: number;
}> = ({ value, onChange, onKeyDown, ...props }) => {
    const editorRef = useRef<HTMLDivElement>(null);

    const handleCommand = (command: string, value: string | undefined = undefined) => {
        document.execCommand(command, false, value);
        if (editorRef.current) {
            editorRef.current.focus();
            onChange(editorRef.current.innerHTML);
        }
    };

    const handleInput = () => {
        if (editorRef.current) {
            onChange(editorRef.current.innerHTML);
        }
    };

    useEffect(() => {
        if (editorRef.current && editorRef.current.innerHTML !== value) {
             if (document.activeElement !== editorRef.current) {
                 editorRef.current.innerHTML = value || '';
             }
        }
    }, [value]);

    return (
        <div className="border border-gray-300 dark:border-gray-600 rounded-md overflow-hidden bg-white dark:bg-gray-800 w-full h-full flex flex-col">
            <div className="flex gap-1 bg-gray-100 dark:bg-gray-700 p-1 border-b dark:border-gray-600 no-print">
                <button type="button" onClick={() => handleCommand('bold')} className="p-1 min-w-[24px] hover:bg-gray-200 dark:hover:bg-gray-600 rounded font-bold" title="Bold">B</button>
                <button type="button" onClick={() => handleCommand('italic')} className="p-1 min-w-[24px] hover:bg-gray-200 dark:hover:bg-gray-600 rounded italic" title="Italic">I</button>
                <button type="button" onClick={() => handleCommand('underline')} className="p-1 min-w-[24px] hover:bg-gray-200 dark:hover:bg-gray-600 rounded underline" title="Underline">U</button>
                <div className="w-[1px] bg-gray-300 dark:bg-gray-500 mx-1"></div>
                <button type="button" onClick={() => handleCommand('insertUnorderedList')} className="p-1 min-w-[24px] hover:bg-gray-200 dark:hover:bg-gray-600 rounded" title="Bullet List">• List</button>
                <button type="button" onClick={() => handleCommand('insertOrderedList')} className="p-1 min-w-[24px] hover:bg-gray-200 dark:hover:bg-gray-600 rounded" title="Number List">1. List</button>
            </div>
            <div
                ref={editorRef}
                contentEditable
                className="p-2 outline-none flex-grow overflow-y-auto text-left min-h-[100px] text-base text-gray-800 dark:text-gray-200 focus:bg-yellow-50 dark:focus:bg-yellow-900/20"
                onInput={handleInput}
                onKeyDown={(e) => {
                    if (e.key === 'Enter' && !e.shiftKey) {
                        if (onKeyDown) {
                            onKeyDown(e);
                        }
                    }
                }}
                style={{ direction: 'ltr' }}
                {...props}
            />
        </div>
    );
};

const DRAFT_STORAGE_PREFIX = 'epi_entry_draft_v1_';

interface LocalFormDraft {
    formData: Record<string, string | number>;
    manuallyEditedFields: string[];
    savedAt: number;
}

const saveLocalDraft = (
    key: string,
    formData: Record<string, string | number>,
    manuallyEditedFields: Set<string>,
    savedAt?: number
) => {
    try {
        const payload: LocalFormDraft = {
            formData,
            manuallyEditedFields: Array.from(manuallyEditedFields),
            savedAt: savedAt || Date.now(),
        };
        localStorage.setItem(key, JSON.stringify(payload));
    } catch (e) {
        console.warn('Unable to save local draft:', e);
    }
};

const loadLocalDraft = (key: string): LocalFormDraft | null => {
    try {
        const raw = localStorage.getItem(key);
        if (!raw) return null;
        return JSON.parse(raw) as LocalFormDraft;
    } catch (e) {
        return null;
    }
};

const clearLocalDraft = (key: string) => {
    try {
        localStorage.removeItem(key);
    } catch (e) {
        // ignore
    }
};

interface MonthlyEntryFormProps {
  institutionId?: number; 
  allowInstitutionSelection?: boolean; 
}

export const MonthlyEntryForm: React.FC<MonthlyEntryFormProps> = ({ institutionId, allowInstitutionSelection = false }) => {
    const context = useContext(AppContext);
    if (!context) return null;

    const { reports, addReport, updateReport, users, setHasUnsavedChanges } = context;
    
    const [activeInstitutionId, setActiveInstitutionId] = useState<number | undefined>(institutionId);
    const [instSearchTerm, setInstSearchTerm] = useState('');
    const [isDropdownOpen, setIsDropdownOpen] = useState(false);
    const [justDeletedId, setJustDeletedId] = useState<number | null>(null);

    useEffect(() => {
        if (!allowInstitutionSelection && institutionId) {
            setActiveInstitutionId(institutionId);
        }
    }, [institutionId, allowInstitutionSelection]);

    const activeInstitution = useMemo(() => users.find(u => u.id === activeInstitutionId), [users, activeInstitutionId]);
    
    const availableInstitutions = useMemo(() => {
        return users
            .filter(u => u.role === UserRole.INSTITUTION)
            .filter(u => isSmartMatch(u.name, instSearchTerm))
            .sort((a, b) => a.name.localeCompare(b.name, 'en'));
    }, [users, instSearchTerm]);

    const now = new Date();
    const [selectedYear, setSelectedYear] = useState<number>(() => {
        return now.getMonth() === 0 ? now.getFullYear() - 1 : now.getFullYear();
    });
    const [selectedMonth, setSelectedMonth] = useState<number>(() => {
        return now.getMonth() === 0 ? 12 : now.getMonth();
    });

    const is2027OrLater = selectedYear >= 2027;
    const activePage2Groups = useMemo(() => getPage2Groups(selectedYear), [selectedYear]);
    const activeChildImmunizationData = useMemo(
        () => getChildImmunizationDataDefinition(selectedYear, selectedMonth),
        [selectedYear, selectedMonth]
    );
    const activeInfluenzaCriteria = useMemo(
        () => getInfluenzaCriteria(selectedYear, selectedMonth),
        [selectedYear, selectedMonth]
    );
    const activeUsedVialsVaccines = useMemo(
        () => getUsedVialsVaccines(selectedYear, selectedMonth),
        [selectedYear, selectedMonth]
    );
    const activeOtherEpiConfig = useMemo(
        () => getOtherEpiConfig(selectedYear, selectedMonth),
        [selectedYear, selectedMonth]
    );

    const [formData, setFormData] = useState<Record<string, string | number>>({});
    const [saveStatus, setSaveStatus] = useState<'idle' | 'saving' | 'saved'>('idle');
    const [activeTab, setActiveTab] = useState(1);
    const formRef = useRef<HTMLDivElement>(null);
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [submitMessage, setSubmitMessage] = useState<string | null>(null);

    const [hasUserTypedNumber, setHasUserTypedNumber] = useState(false);
    const [manuallyEditedFields, setManuallyEditedFields] = useState<Set<string>>(new Set());
    const [isFormLoaded, setIsFormLoaded] = useState(false);
    const [lastChangedField, setLastChangedField] = useState<string | null>(null);
    const [isDirty, setIsDirty] = useState(false);
    const [draftRestoredNotice, setDraftRestoredNotice] = useState(false);
    const [remoteConflictReport, setRemoteConflictReport] = useState<MonthlyReport | null>(null);

    const isDirtyRef = useRef(false);
    const isRestoredDraftRef = useRef(false);
    const lastEditTimestampRef = useRef<number>(0);
    const loadedReportUpdatedAtRef = useRef<number>(0);
    const dirtyVersionRef = useRef(0);
    const loadedContextKeyRef = useRef<string | null>(null);
    const loadedReportSigRef = useRef<string | null>(null);
    const lastSelfSaveSigRef = useRef<string | null>(null);
    const localReportIdRef = useRef<number | null>(null);
    const formDataRef = useRef(formData);
    const manuallyEditedFieldsRef = useRef(manuallyEditedFields);

    useEffect(() => {
        formDataRef.current = formData;
    }, [formData]);

    useEffect(() => {
        manuallyEditedFieldsRef.current = manuallyEditedFields;
    }, [manuallyEditedFields]);
    
    const [shouldFocusFirstOfPage2, setShouldFocusFirstOfPage2] = useState(false);

    const [confirmationModal, setConfirmationModal] = useState<{
        isOpen: boolean;
        title: string;
        message: string;
        confirmLabel?: string;
        confirmVariant?: 'danger' | 'warning';
        onConfirm: () => void;
    }>({ isOpen: false, title: '', message: '', onConfirm: () => {} });

    const currentReport = useMemo(() => {
        if (!activeInstitutionId) return undefined;
        const matching = reports.filter(r => r.institutionId === activeInstitutionId && r.year === selectedYear && r.month === selectedMonth);
        if (matching.length === 0) return undefined;
        return matching.reduce((latest, curr) => ((curr.updatedAt || 0) >= (latest.updatedAt || 0) ? curr : latest), matching[0]);
    }, [reports, activeInstitutionId, selectedYear, selectedMonth]);

    const formContextKey = activeInstitutionId ? `${activeInstitutionId}_${selectedYear}_${selectedMonth}` : 'none';
    const draftStorageKey = activeInstitutionId ? `${DRAFT_STORAGE_PREFIX}${formContextKey}` : null;
    const currentReportSig = currentReport ? `${currentReport.id}_${currentReport.updatedAt || 0}` : 'empty';
    const activeInstitutionName = activeInstitution?.name || '';

    const targetMonth = useMemo(() => {
        const reportingDate = new Date(selectedYear, selectedMonth - 1, 1);
        reportingDate.setMonth(reportingDate.getMonth() - 8);
        return `${MONTHS_AR[reportingDate.getMonth()]} ${reportingDate.getFullYear()}`;
    }, [selectedYear, selectedMonth]);

    const isNavigationBlocked = useMemo(() => {
        return hasUserTypedNumber && !formData.recorder_name;
    }, [hasUserTypedNumber, formData.recorder_name]);

    const hasAnyUnsavedChanges = isDirty || isNavigationBlocked;

    useEffect(() => {
        setHasUnsavedChanges(hasAnyUnsavedChanges);

        const persistDraftIfDirty = () => {
            if (isDirtyRef.current && draftStorageKey && Object.keys(formDataRef.current).length > 2) {
                // Keep the original last-edit timestamp so background pagehide never makes an old draft look newer than another device's save
                saveLocalDraft(draftStorageKey, formDataRef.current, manuallyEditedFieldsRef.current, lastEditTimestampRef.current || Date.now());
            }
        };

        const handleBeforeUnload = (e: BeforeUnloadEvent) => {
            persistDraftIfDirty();
            if (hasAnyUnsavedChanges) {
                const message = 'You have unsaved data. Please save before exiting.';
                e.preventDefault();
                e.returnValue = message;
                return message;
            }
        };

        const handleVisibilityChange = () => {
            if (document.visibilityState === 'hidden') {
                persistDraftIfDirty();
            }
        };

        window.addEventListener('beforeunload', handleBeforeUnload);
        window.addEventListener('pagehide', persistDraftIfDirty);
        document.addEventListener('visibilitychange', handleVisibilityChange);

        return () => {
            window.removeEventListener('beforeunload', handleBeforeUnload);
            window.removeEventListener('pagehide', persistDraftIfDirty);
            document.removeEventListener('visibilitychange', handleVisibilityChange);
        };
    }, [hasAnyUnsavedChanges, setHasUnsavedChanges, draftStorageKey]);

    useEffect(() => {
        return () => {
            setHasUnsavedChanges(false);
        };
    }, [setHasUnsavedChanges]);

    // Debounced local draft backup while user is typing (protects even before Name of Recorder is filled)
    useEffect(() => {
        if (!isFormLoaded || !isDirty || !draftStorageKey) return;
        const timer = setTimeout(() => {
            saveLocalDraft(draftStorageKey, formData, manuallyEditedFields, lastEditTimestampRef.current || Date.now());
        }, 350);
        return () => clearTimeout(timer);
    }, [isFormLoaded, isDirty, draftStorageKey, formData, manuallyEditedFields]);

    useEffect(() => {
        const isContextChanged = loadedContextKeyRef.current !== formContextKey;

        if (!isContextChanged) {
            // Ignore background updates from other institutions where this report did not change
            if (loadedReportSigRef.current === currentReportSig) return;
            // Ignore our own save echoing back from Firebase
            if (lastSelfSaveSigRef.current && currentReportSig === lastSelfSaveSigRef.current) {
                loadedReportSigRef.current = currentReportSig;
                loadedReportUpdatedAtRef.current = currentReport?.updatedAt || loadedReportUpdatedAtRef.current;
                return;
            }

            if (isDirtyRef.current) {
                const remoteUpdatedAt = currentReport?.updatedAt || 0;
                // Case 1: An older untouched local draft was restored before Firebase finished syncing -> auto-replace with strictly newer official save
                if (isRestoredDraftRef.current && currentReport && remoteUpdatedAt > lastEditTimestampRef.current) {
                    if (draftStorageKey) clearLocalDraft(draftStorageKey);
                    // Fall through to load the newer official report seamlessly
                } else {
                    // Case 2: User is actively editing on this device while another device saved a newer version -> pause auto-save & alert without wiping screen
                    if (currentReport && remoteUpdatedAt > loadedReportUpdatedAtRef.current) {
                        setRemoteConflictReport(currentReport);
                    }
                    return;
                }
            }
        }

        setIsFormLoaded(false);
        setLastChangedField(null);
        setDraftRestoredNotice(false);
        setRemoteConflictReport(null);

        if (!activeInstitutionId) {
            loadedContextKeyRef.current = formContextKey;
            loadedReportSigRef.current = 'empty';
            loadedReportUpdatedAtRef.current = 0;
            localReportIdRef.current = null;
            isDirtyRef.current = false;
            isRestoredDraftRef.current = false;
            lastEditTimestampRef.current = 0;
            setIsDirty(false);
            setFormData({});
            setManuallyEditedFields(new Set());
            setHasUserTypedNumber(false);
            setIsFormLoaded(true);
            return;
        }
        
        if (justDeletedId && currentReport && currentReport.id === justDeletedId) return;
        if (justDeletedId && (!currentReport || currentReport.id !== justDeletedId)) setJustDeletedId(null);

        loadedContextKeyRef.current = formContextKey;
        loadedReportSigRef.current = currentReportSig;
        loadedReportUpdatedAtRef.current = currentReport?.updatedAt || 0;
        localReportIdRef.current = currentReport ? currentReport.id : null;

        const draft = draftStorageKey ? loadLocalDraft(draftStorageKey) : null;
        const reportUpdatedAt = currentReport?.updatedAt || 0;

        if (draft && draft.savedAt > reportUpdatedAt && draft.formData && Object.keys(draft.formData).length > 3) {
            setFormData({
                ...draft.formData,
                institution_name: activeInstitutionName || (draft.formData.institution_name as string) || '',
                target_month: (draft.formData.target_month as string) || targetMonth,
            });
            setManuallyEditedFields(new Set(draft.manuallyEditedFields || []));
            setHasUserTypedNumber(true);
            isDirtyRef.current = true;
            isRestoredDraftRef.current = true;
            lastEditTimestampRef.current = draft.savedAt;
            setIsDirty(true);
            setSaveStatus('idle');
            setDraftRestoredNotice(true);
        } else if (currentReport) {
            if (draftStorageKey) clearLocalDraft(draftStorageKey);
            setFormData({
                ...currentReport,
                institution_name: activeInstitutionName,
                target_month: currentReport.targetMonth || targetMonth,
                recorder_name: currentReport.entryPerson,
            });
            const manualFields = new Set((currentReport.manuallyEditedFields as string[]) || []);
            setManuallyEditedFields(manualFields);
            setHasUserTypedNumber(Object.keys(currentReport).length > 10);
            isDirtyRef.current = false;
            isRestoredDraftRef.current = false;
            lastEditTimestampRef.current = 0;
            setIsDirty(false);
            setSaveStatus('saved');
        } else {
            setHasUserTypedNumber(false);
            setManuallyEditedFields(new Set()); 
            setFormData({
                institution_name: activeInstitutionName,
                target_month: targetMonth,
                recorder_name: '',
            });
            isDirtyRef.current = false;
            isRestoredDraftRef.current = false;
            lastEditTimestampRef.current = 0;
            setIsDirty(false);
            setSaveStatus('idle');
        }
        
        const timer = setTimeout(() => setIsFormLoaded(true), 0);
        return () => clearTimeout(timer);
    }, [formContextKey, currentReportSig, currentReport, activeInstitutionName, targetMonth, activeInstitutionId, justDeletedId, draftStorageKey]);

    const getAllFocusableInputs = useCallback((): Array<HasDataset> => {
        if (!formRef.current) return [];
        
        const visibleContainer = activeTab === 1 ? 
            document.getElementById('page-1-content') : 
            document.getElementById('page-2-content');
        if (!visibleContainer) return [];

        const selector = 'input[data-local-row][data-local-col]:not([readonly]), textarea[data-local-row][data-local-col]:not([readonly]), div[contenteditable][data-local-row], select[data-local-row][data-local-col]';
        let allInputs: Array<HasDataset> = 
            Array.from(visibleContainer.querySelectorAll(selector)) as Array<HasDataset>;

        allInputs.sort((a, b) => {
            const aRow = parseInt(a.dataset.localRow || '0');
            const aCol = parseInt(a.dataset.localCol || '0');
            const bRow = parseInt(b.dataset.localRow || '0');
            const bCol = parseInt(b.dataset.localCol || '0');
            
            if (activeTab === 2) {
                if (aRow !== bRow) return aRow - bRow;
                return aCol - bCol;
            }

            const aMajorColElement = a.closest('[data-major-col]');
            const aMajorCol = aMajorColElement ? 
                ((aMajorColElement as HasDataset).dataset.majorCol === 'left' ? 0 : 1) : -1;
            const bMajorColElement = b.closest('[data-major-col]');
            const bMajorCol = bMajorColElement ? 
                ((bMajorColElement as HasDataset).dataset.majorCol === 'left' ? 0 : 1) : -1;
            
            if (aMajorCol !== bMajorCol) return aMajorCol - bMajorCol;
            if (aMajorCol === 0) {
                if (aRow !== bRow) return aRow - bRow;
                return aCol - bCol;
            }
            if (aCol !== bCol) return aCol - bCol;
            return aRow - bRow;
        });
        
        return allInputs;
    }, [activeTab]);

    useEffect(() => {
        if (activeTab === 2 && shouldFocusFirstOfPage2) {
            const timer = setTimeout(() => {
                const inputs = getAllFocusableInputs();
                if (inputs.length > 0) {
                    inputs[0].focus();
                }
                setShouldFocusFirstOfPage2(false);
            }, 100);
            return () => clearTimeout(timer);
        }
    }, [activeTab, shouldFocusFirstOfPage2, getAllFocusableInputs]);

    useEffect(() => {
        if (!isFormLoaded) return;
        const targetSources = ['total_on_register', 'children_died', 'children_transferred', 'children_left_country'];
        if (lastChangedField && targetSources.includes(lastChangedField)) {
            const total = typeof formData.total_on_register === 'number' ? formData.total_on_register : 0;
            const died = typeof formData.children_died === 'number' ? formData.children_died : 0;
            const transferred = typeof formData.children_transferred === 'number' ? formData.children_transferred : 0;
            const left = typeof formData.children_left_country === 'number' ? formData.children_left_country : 0;
            const calcTarget = Math.max(0, total - died - transferred - left);

            setFormData(prev => {
                const updated = { ...prev };
                let changed = false;
                if (updated.target_population !== calcTarget) { updated.target_population = calcTarget; changed = true; }
                ['tp_bcg', 'tp_hbv1'].forEach(key => {
                    if (!manuallyEditedFields.has(key)) {
                        const currentVal = typeof updated[key] === 'number' ? updated[key] : 0;
                        if (currentVal !== total) { updated[key] = total; changed = true; }
                    }
                });
                const targetDependentKeys = ['tp_hexa1', 'tp_rota1', 'tp_pcv1', 'tp_hexa2', 'tp_rota2', 'tp_opv1', 'tp_pcv2', 'tp_penta1', 'tp_opv2', 'tp_fully_immunized'];
                targetDependentKeys.forEach(key => {
                    if (!manuallyEditedFields.has(key)) {
                        const currentVal = typeof updated[key] === 'number' ? updated[key] : 0;
                        if (currentVal !== calcTarget) { updated[key] = calcTarget; changed = true; }
                    }
                });
                return changed ? updated : prev;
            });
        }
    }, [isFormLoaded, lastChangedField, formData.total_on_register, formData.children_died, formData.children_transferred, formData.children_left_country, manuallyEditedFields]);

    useEffect(() => {
        if (!isFormLoaded) return;
        const relevantSources = [
            '14m_0_target', '14m_0_vaccinated', '14m_3_target', '14m_3_vaccinated',
            '16m_0_target', '16m_0_vaccinated',
            '20m_0_target', '20m_0_vaccinated', 
            '26m_0_target', '26m_0_vaccinated'
        ];
        if (!lastChangedField || !relevantSources.includes(lastChangedField)) return;

        setFormData(prev => {
            const updated = { ...prev };
            let changed = false;
            
            // Logic for 14m group (Split as requested)
            if (lastChangedField.startsWith('14m')) {
                if (lastChangedField === '14m_0_target') {
                    const val = normalizeValueForComparison(prev['14m_0_target']);
                    [1, 2].forEach(i => {
                        const k = `14m_${i}_target`;
                        if (!manuallyEditedFields.has(k) && normalizeValueForComparison(updated[k]) !== val) { updated[k] = val; changed = true; }
                    });
                } else if (lastChangedField === '14m_0_vaccinated') {
                    const val = normalizeValueForComparison(prev['14m_0_vaccinated']);
                    [1, 2].forEach(i => {
                        const k = `14m_${i}_vaccinated`;
                        if (!manuallyEditedFields.has(k) && normalizeValueForComparison(updated[k]) !== val) { updated[k] = val; changed = true; }
                    });
                } else if (lastChangedField === '14m_3_target') {
                    const val = normalizeValueForComparison(prev['14m_3_target']);
                    const k = '14m_4_target';
                    if (!manuallyEditedFields.has(k) && normalizeValueForComparison(updated[k]) !== val) { updated[k] = val; changed = true; }
                } else if (lastChangedField === '14m_3_vaccinated') {
                    const val = normalizeValueForComparison(prev['14m_3_vaccinated']);
                    const k = '14m_4_vaccinated';
                    if (!manuallyEditedFields.has(k) && normalizeValueForComparison(updated[k]) !== val) { updated[k] = val; changed = true; }
                }
            } else {
                // Full auto-update for other groups
                const groups = [
                    ...(is2027OrLater ? [{ prefix: '16m', targetIndices: [1] }] : []),
                    { prefix: '20m', targetIndices: is2027OrLater ? [2, 3] : [1, 2, 3] },
                    { prefix: '26m', targetIndices: [1] }
                ];
                groups.forEach(group => {
                    if (lastChangedField.startsWith(group.prefix)) {
                        const targetSource = normalizeValueForComparison(prev[`${group.prefix}_0_target`]);
                        const vaccSource = normalizeValueForComparison(prev[`${group.prefix}_0_vaccinated`]);
                        if (lastChangedField === `${group.prefix}_0_target`) {
                            group.targetIndices.forEach(i => {
                                const targetKey = `${group.prefix}_${i}_target`;
                                if (!manuallyEditedFields.has(targetKey) && normalizeValueForComparison(updated[targetKey]) !== targetSource) {
                                    updated[targetKey] = targetSource; changed = true;
                                }
                            });
                        }
                        if (lastChangedField === `${group.prefix}_0_vaccinated`) {
                            group.targetIndices.forEach(i => {
                                const vaccKey = `${group.prefix}_${i}_vaccinated`;
                                if (!manuallyEditedFields.has(vaccKey) && normalizeValueForComparison(updated[vaccKey]) !== vaccSource) {
                                    updated[vaccKey] = vaccSource; changed = true;
                                }
                            });
                        }
                    }
                });
            }
            return changed ? updated : prev;
        });
    }, [isFormLoaded, is2027OrLater, lastChangedField, formData['14m_0_target'], formData['14m_0_vaccinated'], formData['14m_3_target'], formData['14m_3_vaccinated'], formData['16m_0_target'], formData['16m_0_vaccinated'], formData['20m_0_target'], formData['20m_0_vaccinated'], formData['26m_0_target'], formData['26m_0_vaccinated'], manuallyEditedFields]);

    useEffect(() => {
        if (!isFormLoaded) return;
        const tdapSources = ['p4_tdap_target_omani_pregnant', 'p4_tdap_target_non_omani_pregnant', 'p4_tdap_given_omani_pregnant', 'p4_tdap_given_non_omani_pregnant'];
        if (lastChangedField && tdapSources.includes(lastChangedField)) {
            const tOmani = Number(formData.p4_tdap_target_omani_pregnant || 0);
            const tNon = Number(formData.p4_tdap_target_non_omani_pregnant || 0);
            const gOmani = Number(formData.p4_tdap_given_omani_pregnant || 0);
            const gNon = Number(formData.p4_tdap_given_non_omani_pregnant || 0);
            setFormData(prev => {
                const updated = {...prev};
                updated.p4_tdap_target_total_pregnant = tOmani + tNon; 
                updated.p4_tdap_given_total_pregnant = gOmani + gNon; 
                return updated;
            });
        }
        if (lastChangedField && lastChangedField.startsWith('p4_flu_')) {
             setFormData(prev => {
                const updated = {...prev};
                let changed = false;
                activeInfluenzaCriteria.forEach(({ keyIndex: idx }) => {
                    const tO = Number(updated[`p4_flu_target_omani_${idx}`] || 0);
                    const tN = Number(updated[`p4_flu_target_non_omani_${idx}`] || 0);
                    const gO = Number(updated[`p4_flu_given_omani_${idx}`] || 0);
                    const gN = Number(updated[`p4_flu_given_non_omani_${idx}`] || 0);
                    const totalTarget = tO + tN;
                    const totalGiven = gO + gN;
                    if (updated[`p4_flu_target_total_${idx}`] !== totalTarget) { updated[`p4_flu_target_total_${idx}`] = totalTarget; changed = true; }
                    if (updated[`p4_flu_given_total_${idx}`] !== totalGiven) { updated[`p4_flu_given_total_${idx}`] = totalGiven; changed = true; }
                    let coverage = '';
                    if (totalTarget > 0) { coverage = ((totalGiven / totalTarget) * 100).toFixed(1) + '%'; }
                    if (updated[`p4_flu_coverage_${idx}`] !== coverage) { updated[`p4_flu_coverage_${idx}`] = coverage; changed = true; }
                });
                return changed ? updated : prev;
            });
        }
        if (lastChangedField && lastChangedField.startsWith('p4_used_vials_')) {
             setFormData(prev => {
                const updated = { ...prev };
                let changed = false;
                activeUsedVialsVaccines.forEach(v => {
                    const mono = Number(prev[`p4_used_vials_${v}_0`] || 0);
                    const dose10 = Number(prev[`p4_used_vials_${v}_1`] || 0);
                    const dose20 = Number(prev[`p4_used_vials_${v}_2`] || 0);
                    const sum = (mono * 1) + (dose10 * 10) + (dose20 * 20);
                    if (sum > 0) {
                        const targetKey = `p4_used_vials_doses_used_${v}`;
                        if (updated[targetKey] !== sum) { updated[targetKey] = sum; changed = true; }
                    }
                });
                return changed ? updated : prev;
            });
        }
    }, [isFormLoaded, lastChangedField, formData, activeInfluenzaCriteria, activeUsedVialsVaccines]);

    const markFormDirty = useCallback(() => {
        dirtyVersionRef.current += 1;
        isDirtyRef.current = true;
        isRestoredDraftRef.current = false;
        lastEditTimestampRef.current = Date.now();
        setIsDirty(true);
        setSaveStatus('idle');
    }, []);

    const handleInputChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => {
        const { name, value, type } = e.target;
        
        // Custom validation for temperature fields to only accept decimal numbers up to 3 decimal places
        if (name && name.startsWith('p4_temp_')) {
            const decimalRegex = /^-?\d*\.?\d{0,3}$/;
            if (!decimalRegex.test(value)) {
                return;
            }
        }

        setLastChangedField(name);
        setManuallyEditedFields(prev => new Set(prev).add(name));
        if (type === 'number' && value.trim() !== '') { setHasUserTypedNumber(true); }
        
        const finalValue = (type === 'number' && !name.startsWith('p4_temp_')) ? normalizeValueForComparison(value) : value;
        setFormData(prev => ({ ...prev, [name]: finalValue }));
        markFormDirty();
    };

    const performSave = useCallback(() => {
        if (!activeInstitutionId) return false;
        const currentData = formDataRef.current;
        const recorderName = String(currentData.recorder_name || '').trim();
        if (!recorderName) return false;

        const versionAtSave = dirtyVersionRef.current;
        const existingId = currentReport?.id || localReportIdRef.current;

        const savedMeta = existingId
            ? updateReport({
                  id: existingId,
                  institutionId: activeInstitutionId,
                  year: selectedYear,
                  month: selectedMonth,
                  entryPerson: recorderName,
                  updatedAt: Date.now(),
                  targetMonth,
                  ...currentData,
                  manuallyEditedFields: Array.from(manuallyEditedFieldsRef.current),
              } as MonthlyReport)
            : addReport({
                  institutionId: activeInstitutionId,
                  year: selectedYear,
                  month: selectedMonth,
                  entryPerson: recorderName,
                  targetMonth,
                  ...currentData,
                  manuallyEditedFields: Array.from(manuallyEditedFieldsRef.current),
              });

        localReportIdRef.current = savedMeta.id;
        const savedSig = `${savedMeta.id}_${savedMeta.updatedAt}`;
        lastSelfSaveSigRef.current = savedSig;
        loadedReportSigRef.current = savedSig;
        loadedReportUpdatedAtRef.current = savedMeta.updatedAt;

        if (dirtyVersionRef.current === versionAtSave) {
            isDirtyRef.current = false;
            isRestoredDraftRef.current = false;
            lastEditTimestampRef.current = 0;
            setIsDirty(false);
            setDraftRestoredNotice(false);
            setRemoteConflictReport(null);
            if (draftStorageKey) clearLocalDraft(draftStorageKey);
            setSaveStatus('saved');
        }
        return true;
    }, [activeInstitutionId, currentReport?.id, selectedYear, selectedMonth, targetMonth, updateReport, addReport, draftStorageKey]);

    const handleAcceptRemoteVersion = useCallback(() => {
        const remote = remoteConflictReport || currentReport;
        if (!remote) {
            setRemoteConflictReport(null);
            return;
        }
        if (draftStorageKey) clearLocalDraft(draftStorageKey);
        const sig = `${remote.id}_${remote.updatedAt || 0}`;
        loadedReportSigRef.current = sig;
        loadedReportUpdatedAtRef.current = remote.updatedAt || 0;
        localReportIdRef.current = remote.id;
        isDirtyRef.current = false;
        isRestoredDraftRef.current = false;
        lastEditTimestampRef.current = 0;
        setIsDirty(false);
        setDraftRestoredNotice(false);
        setRemoteConflictReport(null);
        setFormData({
            ...remote,
            institution_name: activeInstitutionName,
            target_month: remote.targetMonth || targetMonth,
            recorder_name: remote.entryPerson,
        });
        setManuallyEditedFields(new Set((remote.manuallyEditedFields as string[]) || []));
        setHasUserTypedNumber(Object.keys(remote).length > 10);
        setSaveStatus('saved');
    }, [remoteConflictReport, currentReport, draftStorageKey, activeInstitutionName, targetMonth]);

    const handleKeepLocalVersion = useCallback(() => {
        if (remoteConflictReport) {
            loadedReportUpdatedAtRef.current = remoteConflictReport.updatedAt || loadedReportUpdatedAtRef.current;
            loadedReportSigRef.current = `${remoteConflictReport.id}_${remoteConflictReport.updatedAt || 0}`;
            localReportIdRef.current = remoteConflictReport.id;
        }
        setRemoteConflictReport(null);
    }, [remoteConflictReport]);

    const requestContextChange = useCallback((action: () => void) => {
        if (!isDirtyRef.current) {
            action();
            return;
        }
        const recorderName = String(formDataRef.current.recorder_name || '').trim();
        if (recorderName && !remoteConflictReport) {
            // Flush-save automatically before switching so no data is ever lost
            performSave();
            action();
            return;
        }
        // Save local draft and ask confirmation before leaving unsaved form
        if (draftStorageKey) {
            saveLocalDraft(draftStorageKey, formDataRef.current, manuallyEditedFieldsRef.current, lastEditTimestampRef.current || Date.now());
        }
        setConfirmationModal({
            isOpen: true,
            title: 'Unsaved Changes',
            message: remoteConflictReport
                ? 'A newer version was saved from another device and you still have local unsaved edits. Switch anyway? Your draft will remain locally.'
                : 'You have unsaved entries and "Name of Recorder" is empty. Switch anyway? Your draft is kept locally on this device until you return.',
            confirmLabel: 'Switch Anyway',
            confirmVariant: 'warning',
            onConfirm: () => {
                setConfirmationModal({ isOpen: false, title: '', message: '', onConfirm: () => {} });
                action();
            }
        });
    }, [performSave, draftStorageKey, remoteConflictReport]);

    useEffect(() => {
        if (justDeletedId || !isFormLoaded || !isDirty || remoteConflictReport) return;
        const timer = setTimeout(() => {
            if (saveStatus === 'idle' && Object.keys(formData).length > 3 && activeInstitutionId && String(formData.recorder_name || '').trim()) {
                setSaveStatus('saving');
                performSave();
            }
        }, 2000);
        return () => clearTimeout(timer);
    }, [formData, saveStatus, isFormLoaded, isDirty, remoteConflictReport, activeInstitutionId, justDeletedId, performSave]);

    // When internet returns, automatically sync any dirty entries if recorder name is filled and there is no remote conflict
    useEffect(() => {
        const handleOnlineAutoSave = () => {
            if (isDirtyRef.current && !remoteConflictReport && activeInstitutionId && String(formDataRef.current.recorder_name || '').trim()) {
                setSaveStatus('saving');
                performSave();
            }
        };
        window.addEventListener('online', handleOnlineAutoSave);
        return () => window.removeEventListener('online', handleOnlineAutoSave);
    }, [activeInstitutionId, remoteConflictReport, performSave]);

    const handleInputKeyDown = useCallback((e: React.KeyboardEvent<HTMLElement>) => {
        if (e.key === 'Enter' && !e.shiftKey) {
            e.preventDefault();
            const currentTarget = e.target as HasDataset;
            const inputs = getAllFocusableInputs();
            const currentIndex = inputs.indexOf(currentTarget);
            
            // Explicitly handle "General Notes" field (row 300) transition to Page 2
            if (activeTab === 1 && currentTarget.dataset.localRow === '300') {
                setActiveTab(2);
                setShouldFocusFirstOfPage2(true);
                return;
            }

            if (currentIndex === -1) return;
            
            const nextInput = inputs[currentIndex + 1];
            if (nextInput) {
                nextInput.focus();
            } else if (activeTab === 1) {
                setActiveTab(2);
                setShouldFocusFirstOfPage2(true);
            }
        }
    }, [getAllFocusableInputs, activeTab]);

    const handleExportExcel = () => {
        exportMonthlyEntryToExcel({
            institutionName: activeInstitution?.name || '',
            reportingMonthLabel: `${MONTHS_AR[selectedMonth - 1]} ${selectedYear}`,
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
        });
    };

    const handlePrint = () => {
        const originalPage1Content = document.getElementById('page-1-content');
        const originalPage2Content = document.getElementById('page-2-content');
        if (!originalPage1Content || !originalPage2Content) return;

        const createPrintableClone = (sourceId: string) => {
            const source = document.getElementById(sourceId);
            if (!source) return null;
            const clone = source.cloneNode(true) as HTMLElement;
            clone.style.display = 'block';
            clone.querySelectorAll('svg').forEach(svg => svg.remove());
            clone.querySelectorAll('.no-print').forEach(el => el.remove());

            // Replace all input/textarea/select with text spans FIRST (preserving 1:1 DOM index match)
            const sourceElements = source.querySelectorAll('input, textarea, select');
            const cloneElements = clone.querySelectorAll('input, textarea, select');

            for (let i = 0; i < sourceElements.length; i++) {
                const s = sourceElements[i] as HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement;
                const c = cloneElements[i] as HTMLElement | undefined;
                if (!c || !c.parentNode) continue;

                const span = document.createElement('span');
                span.className = 'data-cell-pdf';

                if (s.classList.contains('print-box')) {
                    span.classList.add('print-box-style');
                }

                if (s.tagName === 'SELECT') {
                    const sel = s as HTMLSelectElement;
                    span.innerText = sel.options[sel.selectedIndex]?.text || '';
                } else if ((s as HTMLInputElement).type === 'checkbox') {
                    span.innerText = (s as HTMLInputElement).checked ? 'Yes' : 'No';
                } else {
                    span.innerText = s.value;
                }

                c.parentNode.replaceChild(span, c);
            }

            // Handle Custom Dropdowns (Institutions) AFTER input replacement
            const customDropdowns = clone.querySelectorAll('[data-major-col="left"] .relative.w-full');
            customDropdowns.forEach(dropdown => {
                const span = dropdown.querySelector('span');
                if (span) {
                    const textNode = document.createTextNode(span.innerText);
                    dropdown.parentNode?.replaceChild(textNode, dropdown);
                }
            });

            // Make contenteditable areas static for print
            clone.querySelectorAll('[contenteditable]').forEach(el => {
                el.removeAttribute('contenteditable');
            });

            return clone;
        };

        const page1Clone = createPrintableClone('page-1-content');
        const page2Clone = createPrintableClone('page-2-content');
        if (!page1Clone || !page2Clone) return;

        const htmlContent = `
            <!DOCTYPE html>
            <html dir="ltr" lang="en">
            <head>
                <meta charset="UTF-8">
                <title>EPI Report - ${activeInstitution?.name || ''}</title>
                <style>
                    @page { size: A3 portrait; margin: 0.8cm; }
                    * {
                        box-sizing: border-box;
                        -webkit-print-color-adjust: exact !important;
                        print-color-adjust: exact !important;
                        font-variant-numeric: tabular-nums;
                        -webkit-locale: "en-US";
                    }
                    body {
                        font-family: Arial, Helvetica, sans-serif;
                        background: white;
                        color: #000;
                        width: 100%;
                        margin: 0;
                        padding: 0;
                    }
                    .print-container { width: 100%; }
                    #pdf-page-2-content { page-break-before: always; break-before: page; margin-top: 0.4cm; }
                    .print-header {
                        margin-bottom: 0.6rem;
                        padding-bottom: 0.5rem;
                        border-bottom: 2px solid #000;
                        text-align: center;
                    }
                    .print-header h1 { margin: 0 0 0.25rem 0; font-size: 20px; font-weight: 700; }
                    .print-header p { margin: 0; font-size: 14px; }
                    #page-1-grid-container {
                        display: grid !important;
                        grid-template-columns: 1fr 1fr !important;
                        gap: 0.7cm !important;
                        width: 100% !important;
                        align-items: start;
                    }
                    .flex { display: flex; }
                    .flex-col { flex-direction: column; }
                    .flex-1 { flex: 1 1 0%; }
                    .items-center { align-items: center; }
                    .justify-between { justify-content: space-between; }
                    .gap-2 { gap: 0.35rem; }
                    .gap-3 { gap: 0.5rem; }
                    .gap-4 { gap: 0.75rem; }
                    .gap-6 { gap: 0.85rem; }
                    .space-y-4 > * + * { margin-top: 0.55rem; }
                    .space-y-6 > * + * { margin-top: 0.75rem; }
                    .p-1 { padding: 3px; }
                    .p-2 { padding: 5px; }
                    .border { border: 1px solid #000; }
                    .border-2 { border: 1.5px solid #000; }
                    .text-left { text-align: left !important; }
                    .text-center { text-align: center !important; }
                    .font-bold, .font-extrabold { font-weight: 700; }
                    .whitespace-nowrap { white-space: nowrap; }
                    table {
                        border-collapse: collapse;
                        width: 100%;
                        margin-bottom: 0.5rem;
                        font-size: 10px;
                        table-layout: auto;
                    }
                    #pdf-page-2-content table {
                        font-size: 9.5px;
                    }
                    table, th, td { border: 1px solid #000 !important; }
                    th {
                        background-color: #fef3c7 !important;
                        font-weight: bold;
                        text-align: center;
                        padding: 3px 2px;
                        word-break: break-word;
                    }
                    td {
                        text-align: center;
                        vertical-align: middle;
                        padding: 2.5px 3px;
                        word-break: break-word;
                    }
                    svg, .no-print { display: none !important; }
                    .data-cell-pdf {
                        display: inline-block;
                        min-height: 1.1em;
                        min-width: 14px;
                        font-size: 10px;
                        padding: 1px 2px;
                        text-align: center;
                        font-weight: 700;
                        color: #000 !important;
                    }
                    .print-box-style {
                        border: 1px solid #000 !important;
                        background-color: #ffffff !important;
                        padding: 1px 6px !important;
                        margin: 0 2px !important;
                        min-width: 60px !important;
                        display: inline-block !important;
                        font-weight: bold !important;
                        font-size: 10px !important;
                    }
                    th .print-box-style {
                        min-width: 36px !important;
                        padding: 1px 3px !important;
                        font-size: 8.5px !important;
                        margin-top: 2px !important;
                    }
                    .bg-amber-50 { background-color: #fffbeb !important; }
                    .bg-amber-100 { background-color: #fef3c7 !important; }
                    .bg-amber-200 { background-color: #fde68a !important; }
                    .bg-gray-50 { background-color: #f9fafb !important; }
                    .bg-gray-100 { background-color: #f3f4f6 !important; }
                    .bg-gray-200 { background-color: #e5e7eb !important; }
                    .print-tiny-text { font-size: 9px !important; line-height: 1.25; margin: 0; }
                </style>
            </head>
            <body>
                <div class="print-container">
                    <div id="pdf-content-page-1">
                        <div class="print-header">
                            <h1>Expanded Program on Immunization Report</h1>
                            <p><strong>Institution:</strong> ${activeInstitution?.name || ''} | <strong>Period:</strong> ${MONTHS_AR[selectedMonth - 1]} ${selectedYear}</p>
                        </div>
                        ${page1Clone.innerHTML}
                    </div>
                    <div id="pdf-page-2-content">
                        <div class="print-header">
                            <h1>Expanded Program on Immunization Report - Continued</h1>
                            <p><strong>Institution:</strong> ${activeInstitution?.name || ''} | <strong>Period:</strong> ${MONTHS_AR[selectedMonth - 1]} ${selectedYear}</p>
                        </div>
                        ${page2Clone.innerHTML}
                    </div>
                </div>
            </body>
            </html>
        `;

        const printWindow = window.open('', '_blank');
        if (printWindow) {
            printWindow.document.write(htmlContent);
            printWindow.document.close();
            setTimeout(() => { printWindow.print(); }, 600);
        } else {
            // Fallback hidden iframe when popups are blocked (e.g., embedded iframe environments)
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

    const handleSubmitReport = () => {
        if (!String(formData.recorder_name || '').trim()) {
            setSubmitMessage('Error: "Name of Recorder" is required to save.');
            setTimeout(() => setSubmitMessage(null), 4000);
            return;
        }
        const confirmText = remoteConflictReport
            ? '⚠️ تم حفظ نسخة أحدث لهذا التقرير من جهاز آخر. هل أنت متأكد من استبدالها ببيانات هذا الجهاز؟\nA newer version was saved from another device. Overwrite it with your current entries?'
            : 'Are you sure you want to save/update this report?';
        if (!window.confirm(confirmText)) return;
        setIsSubmitting(true);
        setSubmitMessage('Saving report...');
        performSave();
        setTimeout(() => {
            setIsSubmitting(false);
            const isOfflineNow = typeof navigator !== 'undefined' && navigator.onLine === false;
            setSubmitMessage(isOfflineNow ? 'Saved locally - will sync automatically when online!' : 'Saved successfully!');
            setTimeout(() => setSubmitMessage(null), 3500);
        }, 500);
    };

    const handleDeleteReport = () => {
        if (!currentReport) return;
        setConfirmationModal({
            isOpen: true, title: 'Confirm Deletion', message: 'Are you sure you want to delete this report? This action cannot be undone.',
            confirmLabel: 'Confirm Delete',
            confirmVariant: 'danger',
            onConfirm: () => {
                const idToDelete = currentReport.id;
                setJustDeletedId(idToDelete);
                context.deleteReport(idToDelete);
                if (draftStorageKey) clearLocalDraft(draftStorageKey);
                localReportIdRef.current = null;
                loadedReportSigRef.current = 'empty';
                loadedReportUpdatedAtRef.current = 0;
                lastSelfSaveSigRef.current = null;
                isDirtyRef.current = false;
                isRestoredDraftRef.current = false;
                lastEditTimestampRef.current = 0;
                setIsDirty(false);
                setDraftRestoredNotice(false);
                setRemoteConflictReport(null);
                setFormData({ institution_name: activeInstitutionName, target_month: targetMonth, recorder_name: '', });
                setConfirmationModal({ isOpen: false, title: '', message: '', onConfirm: () => {} });
                setSubmitMessage('Report deleted'); setTimeout(() => setSubmitMessage(null), 3000);
            }
        });
    };

    if (!activeInstitutionId && !allowInstitutionSelection) return <div>Invalid Configuration</div>;

    return (
        <div className="bg-white dark:bg-gray-800 shadow-md flex flex-col rounded-xl overflow-hidden">
            {confirmationModal.isOpen && (
                <Modal title={confirmationModal.title} onClose={() => setConfirmationModal({ ...confirmationModal, isOpen: false })} hideDefaultCloseButton={true}>
                    <p className={`py-4 text-lg font-bold text-center ${confirmationModal.confirmVariant === 'warning' ? 'text-amber-800 dark:text-amber-300' : 'text-red-800 dark:text-red-400'}`}>{confirmationModal.message}</p>
                    <div className="flex justify-center gap-3 pt-4 border-t dark:border-gray-700">
                        <button onClick={() => setConfirmationModal({ ...confirmationModal, isOpen: false })} className="px-6 py-2 bg-gray-200 text-gray-800 rounded-lg font-bold hover:bg-gray-300">Cancel</button>
                        <button onClick={confirmationModal.onConfirm} className={`px-6 py-2 text-white rounded-lg font-bold shadow-md transition-all active:scale-95 ${confirmationModal.confirmVariant === 'warning' ? 'bg-amber-600 hover:bg-amber-700' : 'bg-red-600 hover:bg-red-700'}`}>{confirmationModal.confirmLabel || 'Confirm Delete'}</button>
                    </div>
                </Modal>
            )}

            <header className="bg-white dark:bg-gray-900 border-b p-4 dark:border-gray-700">
                <div className="flex flex-col sm:flex-row justify-between items-center gap-4">
                    <div className="flex items-center gap-2 flex-wrap">
                        <h1 className="text-xl font-bold text-gray-800 dark:text-gray-100">Immunization Data Entry</h1>
                        <span className="text-sm text-gray-500 italic ml-2">
                            {saveStatus === 'saving'
                                ? 'Saving...'
                                : saveStatus === 'saved' && !isDirty
                                ? 'Saved'
                                : draftRestoredNotice
                                ? 'Draft restored (unsaved)'
                                : isDirty
                                ? 'Draft saved locally'
                                : ''}
                        </span>
                    </div>
                    <div className="flex gap-2">
                        <select value={selectedMonth} onChange={e => {
                            const newMonth = Number(e.target.value);
                            requestContextChange(() => setSelectedMonth(newMonth));
                        }} className="input-style w-32 py-1 text-base font-bold">
                            {MONTHS_AR.map((m, i) => {
                                const isFutureMonth = selectedYear === now.getFullYear() && (i + 1) >= now.getMonth() + 1;
                                if (isFutureMonth) return null;
                                return (
                                    <option key={i} value={i + 1}>
                                        {m}
                                    </option>
                                );
                            })}
                        </select>
                        <select value={selectedYear} onChange={e => {
                            const newYear = Number(e.target.value);
                            requestContextChange(() => {
                                setSelectedYear(newYear);
                                if (newYear === now.getFullYear() && selectedMonth >= now.getMonth() + 1) {
                                    setSelectedMonth(now.getMonth() === 0 ? 12 : now.getMonth());
                                }
                            });
                        }} className="input-style w-24 py-1 text-base font-bold">
                            {[2023, 2024, 2025, 2026, 2027, 2028].map(y => {
                                const isFutureYear = y > now.getFullYear() || (y === now.getFullYear() && now.getMonth() === 0);
                                if (isFutureYear) return null;
                                return (
                                    <option key={y} value={y}>
                                        {y}
                                    </option>
                                );
                            })}
                        </select>
                    </div>
                </div>
            </header>

            {remoteConflictReport && (
                <div className="no-print bg-amber-50 dark:bg-amber-900/40 border-b-2 border-amber-400 px-4 py-3 flex flex-col sm:flex-row items-center justify-between gap-3">
                    <div className="text-sm font-bold text-amber-900 dark:text-amber-200 text-right sm:text-left" dir="auto">
                        تم حفظ نسخة أحدث لهذا التقرير من جهاز آخر ({remoteConflictReport.entryPerson || 'Recorder'}). تم إيقاف الحفظ التلقائي مؤقتاً لحماية البيانات.
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                        <button
                            type="button"
                            onClick={handleAcceptRemoteVersion}
                            className="px-4 py-1.5 bg-green-700 hover:bg-green-800 text-white text-xs sm:text-sm font-bold rounded-lg shadow transition-colors"
                        >
                            تحميل النسخة الأحدث
                        </button>
                        <button
                            type="button"
                            onClick={handleKeepLocalVersion}
                            className="px-4 py-1.5 bg-white dark:bg-gray-800 border border-amber-500 text-amber-900 dark:text-amber-200 hover:bg-amber-100 text-xs sm:text-sm font-bold rounded-lg transition-colors"
                        >
                            إبقاء بياناتي الحالية
                        </button>
                    </div>
                </div>
            )}
            
            <main className="flex-grow p-4 bg-gray-50 dark:bg-gray-800 overflow-x-auto">
                <div className="flex justify-center mb-6">
                    <div className="bg-white dark:bg-gray-700 rounded-lg shadow p-1 flex">
                        <button onClick={() => setActiveTab(1)} className={`px-6 py-2 rounded-md font-semibold transition-colors ${activeTab === 1 ? 'bg-blue-600 text-white' : 'text-gray-600 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-600'}`}>Page 1</button>
                        <button onClick={() => setActiveTab(2)} className={`px-6 py-2 rounded-md font-semibold transition-colors ${activeTab === 2 ? 'bg-blue-600 text-white' : 'text-gray-600 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-600'}`}>Page 2</button>
                    </div>
                </div>

                <div ref={formRef} className="bg-white dark:bg-gray-900 p-4 shadow-sm min-w-[800px]">
                    <div id="page-1-content" style={{ display: activeTab === 1 ? 'block' : 'none' }}>
                        <div id="page-1-grid-container" className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                            <div className="flex flex-col gap-6" data-major-col="left">
                                <div className="space-y-4">
                                    <div className="flex items-center gap-2 bg-amber-50 dark:bg-amber-900/20 border border-black dark:border-gray-600 p-2 relative">
                                        <label className="font-bold whitespace-nowrap text-base dark:text-gray-200">Name of Institution:</label>
                                        {allowInstitutionSelection ? (
                                            <div className="relative w-full">
                                                <div className="w-full border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-800 p-2 rounded cursor-pointer flex justify-between items-center" onClick={() => setIsDropdownOpen(!isDropdownOpen)}>
                                                    <span className={`truncate text-lg font-bold ${!activeInstitution ? 'text-gray-400' : 'text-gray-900 dark:text-gray-100'}`}>{activeInstitution?.name || 'Select Institution...'}</span>
                                                    <svg className="w-4 h-4 ml-2 dark:text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" /></svg>
                                                </div>
                                                {isDropdownOpen && (
                                                    <div className="absolute z-10 w-full mt-1 bg-white dark:bg-gray-900 border border-gray-300 dark:border-gray-700 shadow-lg max-h-60 rounded overflow-hidden flex flex-col">
                                                        <input type="text" placeholder="Search..." value={instSearchTerm} onChange={(e) => setInstSearchTerm(e.target.value)} className="p-2 border-b border-gray-200 dark:border-gray-700 outline-none w-full text-base dark:bg-gray-800 dark:text-gray-200" autoFocus />
                                                        <div className="overflow-y-auto flex-1">
                                                            {availableInstitutions.map(inst => (
                                                                <div key={inst.id} className={`p-2 hover:bg-green-50 dark:hover:bg-green-800/50 cursor-pointer dark:text-gray-200 ${activeInstitutionId === inst.id ? 'bg-green-100 dark:bg-green-900/50 font-bold' : ''}`} onClick={() => {
                                                                    setIsDropdownOpen(false);
                                                                    setInstSearchTerm('');
                                                                    if (activeInstitutionId !== inst.id) {
                                                                        requestContextChange(() => setActiveInstitutionId(inst.id));
                                                                    }
                                                                }}>{inst.name}</div>
                                                            ))}
                                                            {availableInstitutions.length === 0 && ( <div className="p-2 text-gray-500 dark:text-gray-400 text-center text-sm">No results found</div> )}
                                                        </div>
                                                    </div>
                                                )}
                                            </div>
                                        ) : ( <input type="text" value={activeInstitution?.name || ''} readOnly className="w-full text-center bg-gray-200 dark:bg-gray-700 text-lg font-bold p-1 dark:text-gray-200" /> )}
                                    </div>
                                    <div className={`flex items-center gap-2 border border-black dark:border-gray-600 p-2 transition-colors ${!formData.recorder_name && isNavigationBlocked ? 'bg-red-50 dark:bg-red-900/50 border-red-500 dark:border-red-600' : 'bg-amber-50 dark:bg-amber-900/20'}`}>
                                        <label className="font-bold whitespace-nowrap text-base dark:text-gray-200">Name of Recorder <span className="text-red-600">*</span>:</label>
                                        <FormInput type="text" name="recorder_name" value={formData.recorder_name || ''} onChange={handleInputChange} onKeyDown={handleInputKeyDown} data-local-row={0} data-local-col={0} placeholder={!formData.recorder_name && isNavigationBlocked ? "Required to Save" : ""} className={!formData.recorder_name && isNavigationBlocked ? "bg-red-50 placeholder-red-400 font-bold" : ""} />
                                    </div>
                                    <p className="text-[10px] p-2 border border-black dark:border-gray-600 text-left print-tiny-text dark:text-gray-300">{textFields.assessment}</p>
                                    <p className="text-[10px] p-2 border border-black dark:border-gray-600 text-left print-tiny-text dark:text-gray-300">{textFields.coverage}</p>
                                    <table className="w-full border-collapse border border-black dark:border-gray-600 bg-amber-50 dark:bg-amber-900/20">
                                        <tbody>
                                            <tr><TdCell colSpan={2} className="font-bold text-black dark:text-gray-200 bg-amber-100 dark:bg-amber-900/40 text-left text-base">Target month</TdCell><TdCell className="bg-white dark:bg-gray-800"><input value={targetMonth} readOnly className="w-full text-center bg-gray-200 dark:bg-gray-700 text-lg font-bold p-1 dark:text-gray-200" /></TdCell></tr>
                                            <tr><TdCell colSpan={2} className="font-bold text-black dark:text-gray-200 bg-amber-100 dark:bg-amber-900/40 text-left text-base">Total on Register</TdCell><TdCell className="bg-white dark:bg-gray-800"><FormInput type="number" name="total_on_register" value={formData.total_on_register || ''} onChange={handleInputChange} onKeyDown={handleInputKeyDown} data-local-row={1} data-local-col={0} /></TdCell></tr>
                                            <tr><TdCell colSpan={2} className="font-bold text-black dark:text-gray-200 bg-amber-100 dark:bg-amber-900/40 text-left text-base">Children who have died</TdCell><TdCell className="bg-white dark:bg-gray-800"><FormInput type="number" name="children_died" value={formData.children_died || ''} onChange={handleInputChange} onKeyDown={handleInputKeyDown} data-local-row={2} data-local-col={0} /></TdCell></tr>
                                            <tr><TdCell colSpan={2} className="font-bold text-black dark:text-gray-200 bg-amber-100 dark:bg-amber-900/40 text-left text-base">Transferred out</TdCell><TdCell className="bg-white dark:bg-gray-800"><FormInput type="number" name="children_transferred" value={formData.children_transferred || ''} onChange={handleInputChange} onKeyDown={handleInputKeyDown} data-local-row={3} data-local-col={0} /></TdCell></tr>
                                            <tr><TdCell colSpan={2} className="font-bold text-black dark:text-gray-200 bg-amber-100 dark:bg-amber-900/40 text-left text-base">Left country</TdCell><TdCell className="bg-white dark:bg-gray-800"><FormInput type="number" name="children_left_country" value={formData.children_left_country || ''} onChange={handleInputChange} onKeyDown={handleInputKeyDown} data-local-row={4} data-local-col={0} /></TdCell></tr>
                                            <tr><TdCell colSpan={2} className="bg-amber-200 dark:bg-amber-800/50 font-bold text-black dark:text-gray-200 text-left text-base">TARGET POPULATION</TdCell><TdCell className="bg-white dark:bg-gray-800"><FormInput type="number" name="target_population" value={formData.target_population || ''} onChange={handleInputChange} onKeyDown={handleInputKeyDown} data-local-row={5} data-local-col={0} readOnly={true} className="bg-gray-200 dark:bg-gray-700 font-bold text-black dark:text-white pointer-events-none" /></TdCell></tr>
                                            {vaccineRows.map((row, index) => ( <tr key={row.name}><TdCell colSpan={2} className="text-left p-1 bg-amber-100 dark:bg-amber-900/40 font-bold text-black dark:text-gray-200 text-base">{row.label}</TdCell><TdCell className="bg-white dark:bg-gray-800"><FormInput type="number" name={row.name} value={formData[row.name] || ''} onChange={handleInputChange} onKeyDown={handleInputKeyDown} data-local-row={6 + index} data-local-col={0} /></TdCell></tr> ))}
                                            <tr><TdCell rowSpan={3} className="bg-amber-200 dark:bg-amber-800/50 font-bold text-black dark:text-gray-200 text-left align-middle text-base">Defaulters</TdCell><TdCell className="text-left bg-amber-100 dark:bg-amber-900/40 font-bold text-black dark:text-gray-200 text-base">Incorrect address</TdCell><TdCell className="bg-white dark:bg-gray-800"><FormInput type="number" name="defaulter_incorrect_address" value={formData.defaulter_incorrect_address || ''} onChange={handleInputChange} onKeyDown={handleInputKeyDown} data-local-row={17} data-local-col={0} /></TdCell></tr>
                                            <tr><TdCell className="text-left bg-amber-100 dark:bg-amber-900/40 font-bold text-black dark:text-gray-200 text-base">Not found</TdCell><TdCell className="bg-white dark:bg-gray-800"><FormInput type="number" name="defaulter_not_found" value={formData.defaulter_not_found || ''} onChange={handleInputChange} onKeyDown={handleInputKeyDown} data-local-row={18} data-local-col={0} /></TdCell></tr>
                                            <tr><TdCell className="text-left bg-amber-100 dark:bg-amber-900/40 font-bold text-black dark:text-gray-200 text-base">Refused</TdCell><TdCell className="bg-white dark:bg-gray-800"><FormInput type="number" name="defaulter_refused" value={formData.defaulter_refused || ''} onChange={handleInputChange} onKeyDown={handleInputKeyDown} data-local-row={19} data-local-col={0} /></TdCell></tr>
                                            <tr><TdCell colSpan={2} className="bg-amber-200 dark:bg-amber-800/50 font-bold text-black dark:text-gray-200 p-1 text-left text-base">TARGET POPULATION fully immunized</TdCell><TdCell className="bg-white dark:bg-gray-800"><FormInput type="number" name="tp_fully_immunized" value={formData.tp_fully_immunized || ''} onChange={handleInputChange} onKeyDown={handleInputKeyDown} data-local-row={20} data-local-col={0} /></TdCell></tr>
                                        </tbody>
                                    </table>
                                </div>
                                <div>
                                    <table className="w-full border-collapse border border-black dark:border-gray-600 bg-white dark:bg-gray-900">
                                        <thead className="bg-amber-100 dark:bg-amber-900/40">
                                            <tr><th className="border border-black dark:border-gray-600 p-1 font-bold text-black dark:text-gray-200 text-base text-left w-1/2 align-bottom">Children remaining in your catchment's area<br/>I.e. TARGET POPULATION for:</th><th className="border border-black dark:border-gray-600 p-1 font-bold text-black dark:text-gray-200 text-base">Target population</th><th className="border border-black dark:border-gray-600 p-1 font-bold text-black dark:text-gray-200 text-base">Target population vaccinated</th><th className="border border-black dark:border-gray-600 p-1 font-bold text-black dark:text-gray-200 text-base">Remarks</th></tr>
                                        </thead>
                                        {activePage2Groups.map((group, groupIndex) => (
                                            <tbody key={group.monthKey}>
                                                <tr>
                                                    <th colSpan={4} className="border border-black dark:border-gray-600 p-1 text-left bg-amber-200 dark:bg-amber-800/50 font-bold text-black dark:text-gray-200 text-base">
                                                        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-1">
                                                            <span className="text-lg">{group.monthKey}: {group.items.map(item => item.label).join(', ')}</span>
                                                            <div className="flex items-center gap-2 print-force-black">
                                                                <input 
                                                                    type="text"
                                                                    name={`${group.monthKey}_target_month_str`} 
                                                                    value={formData[`${group.monthKey}_target_month_str`] || ''} 
                                                                    onChange={handleInputChange}
                                                                    onKeyDown={handleInputKeyDown}
                                                                    data-local-row={21 + (groupIndex * 15) - 1}
                                                                    data-local-col={0}
                                                                    placeholder="Target Month"
                                                                    className="py-1 px-2 text-lg font-bold border-2 border-gray-400 rounded-md bg-white dark:bg-gray-800 text-black dark:text-white w-48 text-center placeholder-gray-500 focus:border-green-600 transition-colors print-box"
                                                                />
                                                            </div>
                                                        </div>
                                                    </th>
                                                </tr>
                                                {group.items.map((item, rowIdx) => (
                                                    <tr key={item.keyIndex}><TdCell className="text-left bg-white dark:bg-gray-800 font-bold text-black dark:text-gray-200 text-base">{item.label}</TdCell><TdCell className="bg-white dark:bg-gray-800"><FormInput type="number" name={`${group.monthKey}_${item.keyIndex}_target`} value={formData[`${group.monthKey}_${item.keyIndex}_target`] || ''} onChange={handleInputChange} onKeyDown={handleInputKeyDown} data-local-row={21 + (groupIndex * 15) + rowIdx} data-local-col={0} /></TdCell><TdCell className="bg-white dark:bg-gray-800"><FormInput type="number" name={`${group.monthKey}_${item.keyIndex}_vaccinated`} value={formData[`${group.monthKey}_${item.keyIndex}_vaccinated`] || ''} onChange={handleInputChange} onKeyDown={handleInputKeyDown} data-local-row={21 + (groupIndex * 15) + rowIdx} data-local-col={1} /></TdCell><TdCell className="bg-white dark:bg-gray-800"><FormInput type="text" name={`${group.monthKey}_${item.keyIndex}_remarks`} value={formData[`${group.monthKey}_${item.keyIndex}_remarks`] || ''} onChange={handleInputChange} onKeyDown={handleInputKeyDown} data-local-row={21 + (groupIndex * 15) + rowIdx} data-local-col={2} /></TdCell></tr>
                                                ))}
                                            </tbody>
                                        ))}
                                    </table>
                                </div>
                            </div>
                            <div data-major-col="right">
                                <div className="space-y-4">
                                    <table className="w-full border-collapse border border-black dark:border-gray-600 bg-amber-50 dark:bg-amber-900/20">
                                        <thead><tr><th colSpan={3} className="border border-black dark:border-gray-600 p-1 font-bold text-black dark:text-gray-200 bg-amber-200 dark:bg-amber-800/50 text-base">Mothers Immunization</th></tr></thead>
                                        <tbody>
                                            <tr><TdCell colSpan={2} className="text-left p-1 bg-amber-100 dark:bg-amber-900/40 font-bold text-black dark:text-gray-200 text-base">Vit. A (200,000 IU) given to mothers</TdCell><TdCell className="dark:bg-gray-800"><FormInput type="number" name="p3_mothers_vit_a" value={formData.p3_mothers_vit_a || ''} onChange={handleInputChange} onKeyDown={handleInputKeyDown} data-local-row={0} data-local-col={0} /></TdCell></tr>
                                            <tr><TdCell colSpan={2} className="text-left p-1 bg-amber-100 dark:bg-amber-900/40 font-bold text-black dark:text-gray-200 text-base">MMR vaccine given to mothers</TdCell><TdCell className="dark:bg-gray-800"><FormInput type="number" name="p3_mothers_mmr" value={formData.p3_mothers_mmr || ''} onChange={handleInputChange} onKeyDown={handleInputKeyDown} data-local-row={1} data-local-col={0} /></TdCell></tr>
                                        </tbody>
                                    </table>
                                    <table className="w-full border-collapse border border-black dark:border-gray-600 bg-amber-50 dark:bg-amber-900/20">
                                        <thead><tr><th colSpan={5} className="bg-amber-200 dark:bg-amber-800/50 p-1 font-bold text-black dark:text-gray-200 text-base">Child Immunization Doses</th></tr><tr><th rowSpan={2} className="border border-black dark:border-gray-600 p-1 font-bold text-black dark:text-gray-200 bg-amber-100 dark:bg-amber-900/40 text-base">Immunization</th><th colSpan={2} className="border border-black dark:border-gray-600 p-1 font-bold text-black dark:text-gray-200 bg-amber-100 dark:bg-amber-900/40 text-base">&le; 1 Yr</th><th colSpan={2} className="border border-black dark:border-gray-600 p-1 font-bold text-black dark:text-gray-200 bg-amber-100 dark:bg-amber-900/40 text-base">&gt; 1 Yr</th></tr><tr><th className="border border-black dark:border-gray-600 p-1 font-bold text-black dark:text-gray-200 bg-amber-100 dark:bg-amber-900/40 text-base">SU</th><th className="border border-black dark:border-gray-600 p-1 font-bold text-black dark:text-gray-200 bg-amber-100 dark:bg-amber-900/40 text-base">OT</th><th className="border border-black dark:border-gray-600 p-1 font-bold text-black dark:text-gray-200 bg-amber-100 dark:bg-amber-900/40 text-base">SU</th><th className="border border-black dark:border-gray-600 p-1 font-bold text-black dark:text-gray-200 bg-amber-100 dark:bg-amber-900/40 text-base">OT</th></tr></thead>
                                        <tbody>
                                            {activeChildImmunizationData.map((item, index) => {
                                                const baseRow = 2 + (index * 5);
                                                if (item.type === 'normal') {
                                                    return ( <tr key={item.key}><TdCell className="text-left font-bold text-black dark:text-gray-200 text-base">{item.label}</TdCell><TdCell className="dark:bg-gray-800"><FormInput type="number" name={`p3_child_${item.key}_le1_su`} value={formData[`p3_child_${item.key}_le1_su`] || ''} onChange={handleInputChange} onKeyDown={handleInputKeyDown} data-local-row={baseRow} data-local-col={0} /></TdCell><TdCell className="dark:bg-gray-800"><FormInput type="number" name={`p3_child_${item.key}_le1_ot`} value={formData[`p3_child_${item.key}_le1_ot`] || ''} onChange={handleInputChange} onKeyDown={handleInputKeyDown} data-local-row={baseRow} data-local-col={1} /></TdCell><TdCell className="dark:bg-gray-800"><FormInput type="number" name={`p3_child_${item.key}_gt1_su`} value={formData[`p3_child_${item.key}_gt1_su`] || ''} onChange={handleInputChange} onKeyDown={handleInputKeyDown} data-local-row={baseRow} data-local-col={2} /></TdCell><TdCell className="dark:bg-gray-800"><FormInput type="number" name={`p3_child_${item.key}_gt1_ot`} value={formData[`p3_child_${item.key}_gt1_ot`] || ''} onChange={handleInputChange} onKeyDown={handleInputKeyDown} data-local-row={baseRow} data-local-col={3} /></TdCell></tr> );
                                                }
                                                if (item.type === 'grouped') {
                                                    return ( <React.Fragment key={item.key}>{item.rows.map((row, idx) => { const rowNum = baseRow + idx; return ( <tr key={row.key}>{idx === 0 && ( <TdCell className="text-left p-1 font-bold text-black dark:text-gray-200 text-base" rowSpan={item.rows.length}>{item.label}</TdCell> )}<TdCell className="dark:bg-gray-800"><FormInput type="number" name={`p3_child_${row.key}_le1_su`} value={formData[`p3_child_${row.key}_le1_su`] || ''} onChange={handleInputChange} onKeyDown={handleInputKeyDown} data-local-row={rowNum} data-local-col={0} /></TdCell><TdCell className="dark:bg-gray-800"><FormInput type="number" name={`p3_child_${row.key}_le1_ot`} value={formData[`p3_child_${row.key}_le1_ot`] || ''} onChange={handleInputChange} onKeyDown={handleInputKeyDown} data-local-row={rowNum} data-local-col={1} /></TdCell><TdCell className="dark:bg-gray-800"><FormInput type="number" name={`p3_child_${row.key}_gt1_su`} value={formData[`p3_child_${row.key}_gt1_su`] || ''} onChange={handleInputChange} onKeyDown={handleInputKeyDown} data-local-row={rowNum} data-local-col={2} /></TdCell><TdCell className="dark:bg-gray-800"><FormInput type="number" name={`p3_child_${row.key}_gt1_ot`} value={formData[`p3_child_${row.key}_gt1_ot`] || ''} onChange={handleInputChange} onKeyDown={handleInputKeyDown} data-local-row={rowNum} data-local-col={3} /></TdCell></tr> ); })}</React.Fragment> );
                                                }
                                                if (item.type === 'merged_gt1_only') {
                                                    return ( <tr key={item.key}><TdCell className="text-left p-1 font-bold text-black dark:text-gray-200 text-base">{item.label}</TdCell><TdCell colSpan={2}><DisabledCell /></TdCell><TdCell className="dark:bg-gray-800"><FormInput type="number" name={`p3_child_${item.key}_gt1_su`} value={formData[`p3_child_${item.key}_gt1_su`] || ''} onChange={handleInputChange} onKeyDown={handleInputKeyDown} data-local-row={baseRow} data-local-col={0} /></TdCell><TdCell className="dark:bg-gray-800"><FormInput type="number" name={`p3_child_${item.key}_gt1_ot`} value={formData[`p3_child_${item.key}_gt1_ot`] || ''} onChange={handleInputChange} onKeyDown={handleInputKeyDown} data-local-row={baseRow} data-local-col={1} /></TdCell></tr> );
                                                }
                                                return null;
                                            })}
                                        </tbody>
                                    </table>
                                    <table className="w-full border-collapse border border-black dark:border-gray-600 bg-amber-50 dark:bg-amber-900/20">
                                        <thead><tr><th colSpan={2} className="border border-black dark:border-gray-600 p-1 font-bold text-black dark:text-gray-200 bg-amber-200 dark:bg-amber-800/50 text-base">Dt-child & T-d Adult doses given</th></tr><tr><th className="border border-black dark:border-gray-600 p-1 font-bold text-black dark:text-gray-200 bg-amber-100 dark:bg-amber-900/40 text-base">TT immunization</th><th className="border border-black dark:border-gray-600 p-1 font-bold text-black dark:text-gray-200 bg-amber-100 dark:bg-amber-900/40 text-base">Wound Management</th></tr></thead>
                                        <tbody>
                                            {adultImmunizationRows.map((row, index) => ( <tr key={row.key}><TdCell className="text-left p-1 font-bold text-black dark:text-gray-200 text-base">{row.label}</TdCell><TdCell className="dark:bg-gray-800"><FormInput type="number" name={`p3_adult_${row.key}_wound`} value={formData[`p3_adult_${row.key}_wound`] || ''} onChange={handleInputChange} onKeyDown={handleInputKeyDown} data-local-row={250 + index} data-local-col={0} /></TdCell></tr> ))}
                                        </tbody>
                                    </table>
                                    <table className="w-full border-collapse border border-black dark:border-gray-600 bg-amber-50 dark:bg-amber-900/20">
                                        <thead><tr><th className="border border-black dark:border-gray-600 p-1 font-bold text-black dark:text-gray-200 bg-amber-200 dark:bg-amber-800/50 text-base">General Notes</th></tr></thead>
                                        <tbody><tr><TdCell><SimpleRichTextEditor value={formData.general_notes as string || ''} onChange={(val) => { setFormData(prev => ({ ...prev, general_notes: val })); markFormDirty(); }} onKeyDown={handleInputKeyDown} data-local-row={300} data-local-col={0} /></TdCell></tr></tbody>
                                    </table>
                                </div>
                            </div>
                        </div>
                    </div>
                    <div id="page-2-content" style={{ display: activeTab === 2 ? 'block' : 'none' }}>
                        <div className="space-y-6">
                            <table className="w-full border-collapse border border-black dark:border-gray-600 bg-white dark:bg-gray-900 text-sm table-fixed">
                                <colgroup><col className="w-[16%]" /><col className="w-[12%]" /><col className="w-[12%]" /><col className="w-[12%]" /><col className="w-[12%]" /><col className="w-[12%]" /><col className="w-[12%]" /><col className="w-[12%]" /></colgroup>
                                <thead>
                                    <tr><th colSpan={8} className="bg-amber-200 dark:bg-amber-800/50 p-1 border border-black dark:border-gray-600 font-bold text-black dark:text-gray-200 text-xl">T-dap doses given in the reporting month</th></tr>
                                    <tr><th className="bg-amber-100 dark:bg-amber-900/40 p-1 border border-black dark:border-gray-600 font-bold text-black dark:text-gray-200 text-sm">Patient Criteria</th><th colSpan={3} className="bg-amber-100 dark:bg-amber-900/40 p-1 border border-black dark:border-gray-600 font-bold text-black dark:text-gray-200 text-sm">Target</th><th colSpan={3} className="bg-amber-100 dark:bg-amber-900/40 p-1 border border-black dark:border-gray-600 font-bold text-black dark:text-gray-200 text-sm">Doses Given</th><th className="bg-amber-100 dark:bg-amber-900/40 p-1 border border-black dark:border-gray-600 font-bold text-black dark:text-gray-200 text-sm">Remarks</th></tr>
                                    <tr><th className="bg-amber-100 dark:bg-amber-900/40 border border-black dark:border-gray-600 font-bold text-black dark:text-gray-200 text-sm">Pregnant</th><th className="bg-amber-50 dark:bg-amber-900/20 border border-black dark:border-gray-600 font-bold text-black dark:text-gray-200 text-sm">Omani</th><th className="bg-amber-50 dark:bg-amber-900/20 border border-black dark:border-gray-600 font-bold text-black dark:text-gray-200 text-sm">Non-Omani</th><th className="bg-amber-200 dark:bg-amber-800/50 border border-black dark:border-gray-600 font-bold text-black dark:text-gray-200 text-sm">Total</th><th className="bg-amber-50 dark:bg-amber-900/20 border border-black dark:border-gray-600 font-bold text-black dark:text-gray-200 text-sm">Omani</th><th className="bg-amber-50 dark:bg-amber-900/20 border border-black dark:border-gray-600 font-bold text-black dark:text-gray-200 text-sm">Non-Omani</th><th className="bg-amber-200 dark:bg-amber-800/50 border border-black dark:border-gray-600 font-bold text-black dark:text-gray-200 text-sm">Total</th><th className="bg-amber-50 dark:bg-amber-900/20 border border-black dark:border-gray-600 font-bold text-black dark:text-gray-200 text-sm"></th></tr>
                                </thead>
                                <tbody><tr><td className="border border-black dark:border-gray-600 p-0"><FormInput type="text" name="p4_tdap_pregnant_col1" value={formData.p4_tdap_pregnant_col1 || ''} onChange={handleInputChange} onKeyDown={handleInputKeyDown} data-local-row={400} data-local-col={-1} placeholder="..." /></td><td className="border border-black dark:border-gray-600 p-0"><FormInput type="number" name="p4_tdap_target_omani_pregnant" value={formData.p4_tdap_target_omani_pregnant || ''} onChange={handleInputChange} onKeyDown={handleInputKeyDown} data-local-row={400} data-local-col={0} /></td><td className="border border-black dark:border-gray-600 p-0"><FormInput type="number" name="p4_tdap_target_non_omani_pregnant" value={formData.p4_tdap_target_non_omani_pregnant || ''} onChange={handleInputChange} onKeyDown={handleInputKeyDown} data-local-row={400} data-local-col={1} /></td><td className="border border-black dark:border-gray-600 p-0 bg-gray-200 dark:bg-gray-700 font-bold text-center text-black dark:text-gray-100 text-xl">{formData.p4_tdap_target_total_pregnant || 0}</td><td className="border border-black dark:border-gray-600 p-0"><FormInput type="number" name="p4_tdap_given_omani_pregnant" value={formData.p4_tdap_given_omani_pregnant || ''} onChange={handleInputChange} onKeyDown={handleInputKeyDown} data-local-row={400} data-local-col={2} /></td><td className="border border-black dark:border-gray-600 p-0"><FormInput type="number" name="p4_tdap_given_non_omani_pregnant" value={formData.p4_tdap_given_non_omani_pregnant || ''} onChange={handleInputChange} onKeyDown={handleInputKeyDown} data-local-row={400} data-local-col={3} /></td><td className="border border-black dark:border-gray-600 p-0 bg-gray-200 dark:bg-gray-700 font-bold text-center text-black dark:text-gray-100 text-xl">{formData.p4_tdap_given_total_pregnant || 0}</td><td className="border border-black dark:border-gray-600 p-0"><FormInput type="text" name="p4_tdap_remarks" value={formData.p4_tdap_remarks || ''} onChange={handleInputChange} onKeyDown={handleInputKeyDown} data-local-row={400} data-local-col={4} /></td></tr></tbody>
                            </table>
                            <table className="w-full border-collapse border border-black dark:border-gray-600 bg-white dark:bg-gray-900 text-sm table-fixed">
                                <colgroup><col className="w-[16%]" /><col className="w-[12%]" /><col className="w-[12%]" /><col className="w-[12%]" /><col className="w-[12%]" /><col className="w-[12%]" /><col className="w-[12%]" /><col className="w-[12%]" /></colgroup>
                                <thead>
                                    <tr><th colSpan={8} className="bg-amber-200 dark:bg-amber-800/50 p-1 border border-black dark:border-gray-600 font-bold text-black dark:text-gray-200 text-xl">Influenza doses given in the reporting month</th></tr>
                                    <tr><th className="bg-amber-100 dark:bg-amber-900/40 p-1 border border-black dark:border-gray-600 font-bold text-black dark:text-gray-200 text-sm">Patient Criteria</th><th colSpan={3} className="bg-amber-100 dark:bg-amber-900/40 p-1 border border-black dark:border-gray-600 font-bold text-black dark:text-gray-200 text-sm">Target</th><th colSpan={3} className="bg-amber-100 dark:bg-amber-900/40 p-1 border border-black dark:border-gray-600 font-bold text-black dark:text-gray-200 text-sm">Doses Given</th><th className="bg-amber-100 dark:bg-amber-900/40 p-1 border border-black dark:border-gray-600 font-bold text-black dark:text-gray-200 text-sm">Coverage</th></tr>
                                    <tr><th className="bg-amber-100 dark:bg-amber-900/40 border border-black dark:border-gray-600 font-bold text-black dark:text-gray-200 text-sm"></th><th className="bg-amber-50 dark:bg-amber-900/20 border border-black dark:border-gray-600 font-bold text-black dark:text-gray-200 text-sm">Omani</th><th className="bg-amber-50 dark:bg-amber-900/20 border border-black dark:border-gray-600 font-bold text-black dark:text-gray-200 text-sm">Non-Omani</th><th className="bg-amber-200 dark:bg-amber-800/50 border border-black dark:border-gray-600 font-bold text-black dark:text-gray-200 text-sm">Total</th><th className="bg-amber-50 dark:bg-amber-900/20 border border-black dark:border-gray-600 font-bold text-black dark:text-gray-200 text-sm">Omani</th><th className="bg-amber-50 dark:bg-amber-900/20 border border-black dark:border-gray-600 font-bold text-black dark:text-gray-200 text-sm">Non-Omani</th><th className="bg-amber-200 dark:bg-amber-800/50 border border-black dark:border-gray-600 font-bold text-black dark:text-gray-200 text-sm">Total</th><th className="bg-amber-50 dark:bg-amber-900/20 border border-black dark:border-gray-600 font-bold text-black dark:text-gray-200 text-sm"></th></tr>
                                </thead>
                                <tbody>{activeInfluenzaCriteria.map((item, rowIdx) => ( <tr key={item.keyIndex}><td className="border border-black dark:border-gray-600 p-1 font-bold text-black dark:text-gray-200 text-left text-sm">{item.label}</td><td className="border border-black dark:border-gray-600 p-0"><FormInput type="number" name={`p4_flu_target_omani_${item.keyIndex}`} value={formData[`p4_flu_target_omani_${item.keyIndex}`] || ''} onChange={handleInputChange} onKeyDown={handleInputKeyDown} data-local-row={500 + rowIdx} data-local-col={0} /></td><td className="border border-black dark:border-gray-600 p-0"><FormInput type="number" name={`p4_flu_target_non_omani_${item.keyIndex}`} value={formData[`p4_flu_target_non_omani_${item.keyIndex}`] || ''} onChange={handleInputChange} onKeyDown={handleInputKeyDown} data-local-row={500 + rowIdx} data-local-col={1} /></td><td className="border border-black dark:border-gray-600 p-0 bg-gray-200 dark:bg-gray-700 font-bold text-center text-black dark:text-gray-100 text-xl">{formData[`p4_flu_target_total_${item.keyIndex}`] || 0}</td><td className="border border-black dark:border-gray-600 p-0"><FormInput type="number" name={`p4_flu_given_omani_${item.keyIndex}`} value={formData[`p4_flu_given_omani_${item.keyIndex}`] || ''} onChange={handleInputChange} onKeyDown={handleInputKeyDown} data-local-row={500 + rowIdx} data-local-col={2} /></td><td className="border border-black dark:border-gray-600 p-0"><FormInput type="number" name={`p4_flu_given_non_omani_${item.keyIndex}`} value={formData[`p4_flu_given_non_omani_${item.keyIndex}`] || ''} onChange={handleInputChange} onKeyDown={handleInputKeyDown} data-local-row={500 + rowIdx} data-local-col={3} /></td><td className="border border-black dark:border-gray-600 p-0 bg-gray-200 dark:bg-gray-700 font-bold text-center text-black dark:text-gray-100 text-xl">{formData[`p4_flu_given_total_${item.keyIndex}`] || 0}</td><td className="border border-black dark:border-gray-600 p-0"><FormInput type="text" name={`p4_flu_coverage_${item.keyIndex}`} value={formData[`p4_flu_coverage_${item.keyIndex}`] || ''} readOnly={true} className="bg-gray-200 dark:bg-gray-700 font-bold text-center" onChange={handleInputChange} onKeyDown={handleInputKeyDown} data-local-row={500 + rowIdx} data-local-col={4} /></td></tr> ))}</tbody>
                            </table>
                            <table className="w-full border-collapse border border-black dark:border-gray-600 bg-white dark:bg-gray-900 text-sm">
                                <thead>
                                    <tr><th colSpan={activeUsedVialsVaccines.length + 1} className="bg-amber-200 dark:bg-amber-800/50 p-1 border border-black dark:border-gray-600 font-bold text-black dark:text-gray-200 text-xl">Used Vials in the reporting month</th></tr>
                                    <tr><th className="bg-amber-100 dark:bg-amber-900/40 p-1 border border-black dark:border-gray-600 w-32 font-bold text-black dark:text-gray-200 text-sm">No. of doses per vial</th>{activeUsedVialsVaccines.map(v => ( <th key={v} className="bg-amber-100 dark:bg-amber-900/40 p-1 border border-black dark:border-gray-600 font-bold text-black dark:text-gray-200 text-sm">{v}</th> ))}</tr>
                                </thead>
                                <tbody>
                                    {['Mono dose', '10 doses', '20 doses', 'Multi dose'].map((rowLabel, rIdx) => ( <tr key={rowLabel}><td className="border border-black dark:border-gray-600 p-1 font-bold text-black dark:text-gray-200 bg-white dark:bg-gray-800 text-left text-sm">{rowLabel}</td>{activeUsedVialsVaccines.map((v, cIdx) => ( <td key={v} className="border border-black dark:border-gray-600 p-0"><FormInput type="number" name={`p4_used_vials_${v}_${rIdx}`} value={formData[`p4_used_vials_${v}_${rIdx}`] || ''} onChange={handleInputChange} onKeyDown={handleInputKeyDown} data-local-row={600 + rIdx} data-local-col={cIdx} /></td> ))}</tr> ))}
                                    <tr><td className="border border-black dark:border-gray-600 p-1 font-bold text-black dark:text-gray-200 bg-gray-50 dark:bg-gray-700 text-left text-sm">No. Doses Used (a x b)</td>{activeUsedVialsVaccines.map((v, cIdx) => ( <td key={v} className="border border-black dark:border-gray-600 p-0"><FormInput type="number" name={`p4_used_vials_doses_used_${v}`} value={formData[`p4_used_vials_doses_used_${v}`] || ''} onChange={handleInputChange} onKeyDown={handleInputKeyDown} data-local-row={604} data-local-col={cIdx} /></td> ))}</tr>
                                    <tr><td className="border border-black dark:border-gray-600 p-1 font-bold text-black dark:text-gray-200 bg-gray-50 dark:bg-gray-700 text-left text-sm">No. of Doses Given (c)</td>{activeUsedVialsVaccines.map((v, cIdx) => ( <td key={v} className="border border-black dark:border-gray-600 p-0"><FormInput type="number" name={`p4_used_vials_doses_given_${v}`} value={formData[`p4_used_vials_doses_given_${v}`] || ''} onChange={handleInputChange} onKeyDown={handleInputKeyDown} data-local-row={605} data-local-col={cIdx} /></td> ))}</tr>
                                    <tr><td className="border border-black dark:border-gray-600 p-1 font-bold text-black dark:text-gray-200 bg-white dark:bg-gray-800 text-left text-sm">Wastage rate %</td>{activeUsedVialsVaccines.map((v) => { const totalPotential = Number(formData[`p4_used_vials_doses_used_${v}`] || 0); const given = Number(formData[`p4_used_vials_doses_given_${v}`] || 0); let rate = ''; if (totalPotential > 0) { const w = ((totalPotential - given) / totalPotential) * 100; rate = w.toFixed(1); } return ( <td key={v} className="border border-black dark:border-gray-600 p-1 bg-gray-100 dark:bg-gray-700 font-bold text-center dark:text-gray-200">{rate}</td> ); })}</tr>
                                </tbody>
                            </table>
                            <table className="w-full border-collapse border border-black dark:border-gray-600 bg-white dark:bg-gray-900 text-sm">
                                <thead>
                                    <tr><th colSpan={activeOtherEpiConfig.keys.length + 1} className="bg-amber-200 dark:bg-amber-800/50 p-1 border-2 border-black dark:border-gray-400 font-bold text-black dark:text-gray-200 text-xl w-full">Other than EPI vaccines Monthly Report</th></tr>
                                    {activeOtherEpiConfig.headers.map((row, rIdx) => ( <tr key={rIdx}>{row.map((cell, cIdx) => { if (!cell) return null; return ( 
                                        <th key={cIdx} rowSpan={cell.rowSpan} colSpan={cell.colSpan} className="border border-black dark:border-gray-600 p-1 bg-amber-100 dark:bg-amber-900/40 text-center font-bold text-black dark:text-gray-200 text-sm">
                                            {cell.text}
                                            {cell.isOthers && (
                                                <div className="mt-1">
                                                    <FormInput 
                                                        type="text" 
                                                        name="p4_other_vaccine_specify" 
                                                        value={formData.p4_other_vaccine_specify || ''} 
                                                        onChange={handleInputChange} 
                                                        onKeyDown={handleInputKeyDown} 
                                                        data-local-row={700} 
                                                        data-local-col={-1} 
                                                        placeholder="(Specify Type)" 
                                                        className="text-sm py-1 h-auto border border-gray-400 rounded italic font-normal print-box"
                                                    />
                                                </div>
                                            )}
                                        </th> 
                                    ); })}</tr> ))}
                                </thead>
                                <tbody>
                                    <tr><td className="border border-black dark:border-gray-600 p-1 bg-amber-50 dark:bg-amber-900/20 text-left font-bold text-black dark:text-gray-200 w-48 text-sm">a= doses Administered</td>{activeOtherEpiConfig.keys.map((k, i) => ( <td key={k} className="border border-black dark:border-gray-600 p-0"><FormInput type="number" name={`p4_other_${k}_admin`} value={formData[`p4_other_${k}_admin`] || ''} onChange={handleInputChange} onKeyDown={handleInputKeyDown} data-local-row={701} data-local-col={i} /></td> ))}</tr>
                                    <tr><td className="border border-black dark:border-gray-600 p-1 bg-amber-50 dark:bg-amber-900/20 text-left font-bold text-black dark:text-gray-200 text-sm">b= usable doses</td>{activeOtherEpiConfig.keys.map((k, i) => ( <td key={k} className="border border-black dark:border-gray-600 p-0"><FormInput type="number" name={`p4_other_${k}_usable`} value={formData[`p4_other_${k}_usable`] || ''} onChange={handleInputChange} onKeyDown={handleInputKeyDown} data-local-row={702} data-local-col={i} /></td> ))}</tr>
                                    <tr><td className="border border-black dark:border-gray-600 p-1 bg-amber-50 dark:bg-amber-900/20 text-left font-bold text-black dark:text-gray-200 text-sm">No. of Doses</td>{activeOtherEpiConfig.keys.map((k, i) => ( <td key={k} className="border border-black dark:border-gray-600 p-0"><FormInput type="number" name={`p4_other_${k}_doses`} value={formData[`p4_other_${k}_doses`] || ''} onChange={handleInputChange} onKeyDown={handleInputKeyDown} data-local-row={703} data-local-col={i} /></td> ))}</tr>
                                </tbody>
                            </table>
                            <div className="flex gap-4">
                                <div className="flex-1">
                                    <table className="w-full border-collapse border-2 border-black dark:border-gray-500 bg-white dark:bg-gray-900 text-sm shadow-sm">
                                        <thead><tr><th colSpan={4} className="bg-amber-200 dark:bg-amber-800/50 p-2 border-b-2 border-black dark:border-gray-500 font-extrabold text-black dark:text-white">Maximum & Minimum temperature</th></tr></thead>
                                        <tbody>
                                            <tr>
                                                {['f1_min', 'f1_max', 'f2_min', 'f2_max'].map((suff, i) => (
                                                    <td key={suff} className="border border-black dark:border-gray-600 p-2 font-bold text-center">
                                                        <div className="mb-1 text-[10px] uppercase text-gray-500">{suff.split('_')[1]}:</div>
                                                        <div className="border border-gray-400 dark:border-gray-500 rounded overflow-hidden">
                                                            <FormInput type="text" name={`p4_temp_${suff}`} value={formData[`p4_temp_${suff}`] || ''} onChange={handleInputChange} onKeyDown={handleInputKeyDown} data-local-row={800} data-local-col={i} className="py-1" inputMode="decimal" placeholder="0.000" />
                                                        </div>
                                                    </td>
                                                ))}
                                            </tr>
                                        </tbody>
                                    </table>
                                </div>
                                <div className="flex-1">
                                    <table className="w-full border-collapse border-2 border-black dark:border-gray-500 bg-white dark:bg-gray-900 text-sm shadow-sm">
                                        <thead><tr><th colSpan={2} className="bg-amber-200 dark:bg-amber-800/50 p-2 border-b-2 border-black dark:border-gray-500 font-extrabold text-black dark:text-white">Update of defaulter from last month</th></tr></thead>
                                        <tbody>
                                            {['8 Month', '14 Month', '20 Month', '25 Month'].map((label, idx) => (
                                                <tr key={label}>
                                                    <td className="border border-black dark:border-gray-600 p-2 bg-gray-50 dark:bg-gray-800 font-bold w-1/2">{label}</td>
                                                    <td className="border border-black dark:border-gray-600 p-2">
                                                        <div className="border border-gray-400 dark:border-gray-500 rounded overflow-hidden">
                                                            <FormInput type="number" name={`p4_defaulter_${label.replace(' ', '_')}`} value={formData[`p4_defaulter_${label.replace(' ', '_')}`] || ''} onChange={handleInputChange} onKeyDown={handleInputKeyDown} data-local-row={810 + idx} data-local-col={0} className="py-1" />
                                                        </div>
                                                    </td>
                                                </tr>
                                            ))}
                                        </tbody>
                                    </table>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            </main>
            
            <footer className="bg-white dark:bg-gray-900 shadow-top sticky bottom-0 z-20 py-4 px-4 sm:px-6 lg:px-8 border-t dark:border-gray-700">
                <div className="max-w-full mx-auto flex justify-between items-center flex-wrap gap-3">
                    <div className="flex items-center gap-3">{submitMessage && ( <span className={`text-sm font-medium ${ submitMessage.includes('failed') || submitMessage.includes('Error') ? 'text-red-600' : 'text-green-600' }`}>{submitMessage}</span> )}</div>
                    <div className="flex items-center gap-3 flex-wrap w-full sm:w-auto justify-end">
                        {currentReport && ( <button type="button" onClick={handleDeleteReport} disabled={isSubmitting} className="bg-red-600 text-white px-5 py-3 rounded shadow-md hover:bg-red-700 flex-1 sm:flex-none disabled:bg-gray-400 disabled:cursor-not-allowed">Delete</button> )}
                        <button type="button" onClick={handleSubmitReport} disabled={isSubmitting || (!activeInstitutionId && allowInstitutionSelection)} className="bg-green-700 text-white px-8 py-3 rounded shadow-lg font-bold hover:bg-green-800 disabled:bg-gray-400 disabled:cursor-not-allowed flex-1 sm:flex-none">{isSubmitting ? 'Saving...' : (currentReport ? 'Update Data' : 'Save New Data')}</button>
                        <button type="button" onClick={handleExportExcel} disabled={!activeInstitutionId && allowInstitutionSelection} className="bg-blue-600 text-white px-5 py-3 rounded shadow-md hover:bg-blue-700 flex-1 sm:flex-none disabled:bg-gray-400 disabled:cursor-not-allowed">Excel</button>
                        <button type="button" onClick={handlePrint} disabled={!activeInstitutionId && allowInstitutionSelection} className="bg-gray-700 text-white px-5 py-3 rounded shadow-md hover:bg-gray-800 flex-1 sm:flex-none disabled:bg-gray-400 disabled:cursor-not-allowed">PDF (2 Pages)</button>
                    </div>
                </div>
            </footer>
        </div>
    );
};
