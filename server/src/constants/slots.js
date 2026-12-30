const SLOTS = [
  { key: 'morning_fasting', label: 'Morning (fasting)', order: 1 },
  { key: 'after_breakfast', label: 'After breakfast', order: 2 },
  { key: 'after_lunch', label: 'After lunch', order: 3 },
  { key: 'after_dinner', label: 'After dinner', order: 4 },
];

const SLOT_BY_KEY = Object.fromEntries(SLOTS.map((slot) => [slot.key, slot]));

const SLOT_KEYS = SLOTS.map((slot) => slot.key);

const MAX_READINGS_PER_DAY = 4;
const MIN_GLUCOSE_VALUE = 40;
const MAX_GLUCOSE_VALUE = 600;

function getSlotLabel(slotKey) {
  return SLOT_BY_KEY[slotKey]?.label || slotKey;
}

function getSlotOrder(slotKey) {
  return SLOT_BY_KEY[slotKey]?.order || 99;
}

function getArticleForSlot(label) {
  if (!label) return 'a';
  return /^[aeiou]/i.test(label) ? 'an' : 'a';
}

module.exports = {
  SLOTS,
  SLOT_BY_KEY,
  SLOT_KEYS,
  MAX_READINGS_PER_DAY,
  MIN_GLUCOSE_VALUE,
  MAX_GLUCOSE_VALUE,
  getSlotLabel,
  getSlotOrder,
  getArticleForSlot,
};
