
import { User, UserRole, MonthlyReport } from './types';

export const MONTHS_AR = [
  "January", "February", "March", "April", "May", "June",
  "July", "August", "September", "October", "November", "December"
];

export const DEFAULT_APP_NAME = 'Expand Program on Immunization';

export const INITIAL_USERS: User[] = [
    { id: 1, name: 'Main Supervisor', role: UserRole.SUPERVISOR, updatedAt: Date.now() },
];

export const MOCK_USERS: User[] = [
    { id: 1, name: 'Main Supervisor', role: UserRole.SUPERVISOR, updatedAt: Date.now() },
    { id: 2, name: 'Al-Huda Health Institution', role: UserRole.INSTITUTION, updatedAt: Date.now(), pin: '123' },
    { id: 3, name: 'Al-Noor Medical Center', role: UserRole.INSTITUTION, updatedAt: Date.now(), pin: '123' },
];

export const MOCK_REPORTS: MonthlyReport[] = [];

// New EPI Logo: Green Background, Thin Gold Ring, White center with Dark Blue "EPI" Text
export const DEFAULT_FAVICON_URL = "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 100 100'%3E%3Ccircle cx='50' cy='50' r='48' fill='%23006A4E' stroke='white' stroke-width='1'/%3E%3Ccircle cx='50' cy='50' r='38' fill='white' stroke='%23D4AF37' stroke-width='2.5'/%3E%3Ctext x='50' y='63' text-anchor='middle' font-family='Arial, sans-serif' font-weight='900' font-size='34' fill='%23003366'%3EEPI%3C/text%3E%3C/svg%3E";

export const REMEMBERED_LOGIN_PASSWORD_KEY = 'halaqaRememberedLoginPassword';
export const REMEMBER_ME_PREFERENCE_KEY = 'halaqaRememberMePreference';
export const CUSTOM_LOGO_KEY = 'halaqaCustomLogo';
export const CURRENT_USER_KEY = 'halaqaCurrentUser';

export const QURAN_SURAHS: string[] = [];
