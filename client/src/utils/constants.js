export const SLOTS = [
  { key: 'morning_fasting', label: 'Morning (fasting)', shortLabel: 'Fasting' },
  { key: 'after_breakfast', label: 'After breakfast', shortLabel: 'Breakfast' },
  { key: 'after_lunch', label: 'After lunch', shortLabel: 'Lunch' },
  { key: 'after_dinner', label: 'After dinner', shortLabel: 'Dinner' },
];

export const SLOT_BY_KEY = Object.fromEntries(SLOTS.map((slot) => [slot.key, slot]));

export const MIN_GLUCOSE_VALUE = 40;
export const MAX_GLUCOSE_VALUE = 600;
export const MAX_READINGS_PER_DAY = 4;

const MONTH_NAMES = [
  'Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun',
  'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec',
];

export function getTodayString() {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function formatReadableDate(dateStr) {
  if (!dateStr) return '';
  const [year, month, day] = dateStr.split('-').map(Number);
  return `${day} ${MONTH_NAMES[month - 1]} ${year}`;
}

export function formatShortDate(dateStr) {
  if (!dateStr) return '';
  const [, month, day] = dateStr.split('-').map(Number);
  return `${day} ${MONTH_NAMES[month - 1]}`;
}

export function formatAverage(avg) {
  if (avg === null || avg === undefined) return '—';
  return Number(avg).toFixed(1);
}

export function getSlotLabel(slotKey) {
  return SLOT_BY_KEY[slotKey]?.label || slotKey;
}

export function getGlucoseStatus(value, slotKey) {
  const isFasting = slotKey === 'morning_fasting';
  if (value < 70) {
    return { label: 'Low', className: 'badge-low' };
  }
  if (isFasting) {
    if (value <= 130) return { label: 'In range', className: 'badge-normal' };
    if (value <= 180) return { label: 'Elevated', className: 'badge-elevated' };
    return { label: 'High', className: 'badge-high' };
  }
  if (value <= 180) return { label: 'In range', className: 'badge-normal' };
  if (value <= 220) return { label: 'Elevated', className: 'badge-elevated' };
  return { label: 'High', className: 'badge-high' };
}
