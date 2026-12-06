export const brand = { name: 'BarberBooking', city: 'Jabalpur', tagline: 'Good grooming. Your time.' } as const;
export const dataMode = import.meta.env['VITE_DATA_MODE'] === 'http' ? 'http' : 'mock';
export const apiBaseUrl = import.meta.env['VITE_API_BASE_URL'] || '/api/v1';
export const money = (paise: number) => new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 }).format(paise / 100);
export const indiaDate = (date = new Date()) => new Intl.DateTimeFormat('en-CA', {timeZone: 'Asia/Kolkata', year: 'numeric', month: '2-digit', day: '2-digit'}).format(date);
export const formatTime = (iso: string) => new Intl.DateTimeFormat('en-IN', {timeZone:'Asia/Kolkata', hour:'numeric',minute:'2-digit'}).format(new Date(iso));
export const formatDate = (iso: string) => new Intl.DateTimeFormat('en-IN', {timeZone:'Asia/Kolkata',day:'numeric',month:'short',year:'numeric'}).format(new Date(iso));
export function nextDate(offset: number) { const d = new Date(); d.setDate(d.getDate()+offset); return indiaDate(d); }
