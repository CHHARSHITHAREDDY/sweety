const {
  SLOT_KEYS,
  MIN_GLUCOSE_VALUE,
  MAX_GLUCOSE_VALUE,
} = require('../constants/slots');
const { isValidDateString, isFutureDate, getTodayString } = require('./dates');

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function validateRegisterInput(body = {}) {
  const errors = {};
  const name = typeof body.name === 'string' ? body.name.trim() : '';
  const email = typeof body.email === 'string' ? body.email.trim().toLowerCase() : '';
  const password = typeof body.password === 'string' ? body.password : '';

  if (!name) {
    errors.name = 'Please enter your name.';
  } else if (name.length < 2) {
    errors.name = 'Name must be at least 2 characters.';
  } else if (name.length > 120) {
    errors.name = 'Name must be 120 characters or fewer.';
  }

  if (!email) {
    errors.email = 'Please enter your email address.';
  } else if (!EMAIL_REGEX.test(email)) {
    errors.email = 'Please enter a valid email address.';
  }

  if (!password) {
    errors.password = 'Please enter a password.';
  } else if (password.length < 6) {
    errors.password = 'Password must be at least 6 characters.';
  } else if (password.length > 128) {
    errors.password = 'Password must be 128 characters or fewer.';
  }

  return {
    isValid: Object.keys(errors).length === 0,
    errors,
    data: { name, email, password },
  };
}

function validateLoginInput(body = {}) {
  const errors = {};
  const email = typeof body.email === 'string' ? body.email.trim().toLowerCase() : '';
  const password = typeof body.password === 'string' ? body.password : '';

  if (!email) {
    errors.email = 'Please enter your email address.';
  } else if (!EMAIL_REGEX.test(email)) {
    errors.email = 'Please enter a valid email address.';
  }

  if (!password) {
    errors.password = 'Please enter your password.';
  }

  return {
    isValid: Object.keys(errors).length === 0,
    errors,
    data: { email, password },
  };
}

function validateReadingInput(body = {}, todayStr = getTodayString()) {
  const errors = {};
  const date = typeof body.date === 'string' ? body.date.trim() : '';
  const slot = typeof body.slot === 'string' ? body.slot.trim() : '';
  const rawValue = body.value;

  // Date validation
  if (!date) {
    errors.date = 'Please select a date.';
  } else if (!isValidDateString(date)) {
    errors.date = 'Please provide a valid date in YYYY-MM-DD format.';
  } else if (isFutureDate(date, todayStr)) {
    errors.date = 'Date cannot be in the future.';
  }

  // Slot validation
  if (!slot) {
    errors.slot = 'Please select a time slot.';
  } else if (!SLOT_KEYS.includes(slot)) {
    errors.slot = 'Please select a valid time slot.';
  }

  // Value validation
  let parsedValue = null;
  if (rawValue === undefined || rawValue === null || String(rawValue).trim() === '') {
    errors.value = 'Please enter a glucose value.';
  } else {
    const strValue = String(rawValue).trim();
    if (!/^-?\d+$/.test(strValue)) {
      errors.value = `Value must be between ${MIN_GLUCOSE_VALUE} and ${MAX_GLUCOSE_VALUE} mg/dl.`;
    } else {
      const numeric = Number(strValue);
      if (
        !Number.isInteger(numeric) ||
        numeric < MIN_GLUCOSE_VALUE ||
        numeric > MAX_GLUCOSE_VALUE
      ) {
        errors.value = `Value must be between ${MIN_GLUCOSE_VALUE} and ${MAX_GLUCOSE_VALUE} mg/dl.`;
      } else {
        parsedValue = numeric;
      }
    }
  }

  return {
    isValid: Object.keys(errors).length === 0,
    errors,
    data: { date, slot, value: parsedValue },
  };
}

function parsePaginationParams(query = {}) {
  const rawPage = query.page !== undefined ? Number(query.page) : 1;
  const rawLimit = query.limit !== undefined ? Number(query.limit) : 20;

  const page = Number.isInteger(rawPage) && rawPage >= 1 ? rawPage : 1;
  const limit = Number.isInteger(rawLimit) && rawLimit >= 1 ? Math.min(rawLimit, 100) : 20;
  const offset = (page - 1) * limit;

  return { page, limit, offset };
}

module.exports = {
  validateRegisterInput,
  validateLoginInput,
  validateReadingInput,
  parsePaginationParams,
};
