const DATE_REGEX = /^\d{4}-\d{2}-\d{2}$/;

const MONTH_NAMES = [
  'Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun',
  'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec',
];

/**
 * Formats a local Date instance as 'YYYY-MM-DD' without UTC shift.
 */
function formatLocalDate(date = new Date()) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

/**
 * Normalizes a database DATE value (string or Date) to 'YYYY-MM-DD'.
 */
function toDateString(value) {
  if (typeof value === 'string') {
    const match = value.match(/^(\d{4}-\d{2}-\d{2})/);
    if (match) return match[1];
  }
  if (value instanceof Date && !Number.isNaN(value.getTime())) {
    return formatLocalDate(value);
  }
  return String(value);
}

/**
 * Strictly validates that a string is a real calendar date in 'YYYY-MM-DD' format.
 */
function isValidDateString(dateStr) {
  if (typeof dateStr !== 'string' || !DATE_REGEX.test(dateStr)) {
    return false;
  }
  const [year, month, day] = dateStr.split('-').map(Number);
  if (month < 1 || month > 12 || day < 1 || day > 31) {
    return false;
  }
  const check = new Date(Date.UTC(year, month - 1, day));
  return (
    check.getUTCFullYear() === year &&
    check.getUTCMonth() === month - 1 &&
    check.getUTCDate() === day
  );
}

function getTodayString() {
  return formatLocalDate(new Date());
}

function isFutureDate(dateStr, todayStr = getTodayString()) {
  return dateStr > todayStr;
}

/**
 * Formats 'YYYY-MM-DD' to e.g. '15 Oct 2026'.
 */
function formatReadableDate(dateStr) {
  const [year, month, day] = dateStr.split('-').map(Number);
  return `${day} ${MONTH_NAMES[month - 1]} ${year}`;
}

/**
 * Formats a range like '1 Oct – 15 Oct 2026' or '1 Dec 2025 – 31 Dec 2025'.
 */
function formatReadableRange(startDate, endDate) {
  if (startDate === endDate) {
    return formatReadableDate(startDate);
  }
  const [sYear, sMonth, sDay] = startDate.split('-').map(Number);
  const [eYear, eMonth, eDay] = endDate.split('-').map(Number);
  if (sYear === eYear) {
    return `${sDay} ${MONTH_NAMES[sMonth - 1]} – ${eDay} ${MONTH_NAMES[eMonth - 1]} ${eYear}`;
  }
  return `${sDay} ${MONTH_NAMES[sMonth - 1]} ${sYear} – ${eDay} ${MONTH_NAMES[eMonth - 1]} ${eYear}`;
}

/**
 * Returns the date ranges for Daily, Month-to-date, and Previous Month reports.
 */
function getReportRanges(selectedDate) {
  const [year, month] = selectedDate.split('-').map(Number);

  // Month-to-date: 1st of selected month -> selectedDate
  const mtdStart = `${year}-${String(month).padStart(2, '0')}-01`;
  const mtdEnd = selectedDate;

  // Previous month: handles Jan -> Dec of previous year and leap years
  const prevYear = month === 1 ? year - 1 : year;
  const prevMonth = month === 1 ? 12 : month - 1;
  const daysInPrevMonth = new Date(Date.UTC(prevYear, prevMonth, 0)).getUTCDate();

  const prevStart = `${prevYear}-${String(prevMonth).padStart(2, '0')}-01`;
  const prevEnd = `${prevYear}-${String(prevMonth).padStart(2, '0')}-${String(daysInPrevMonth).padStart(2, '0')}`;

  return {
    daily: {
      startDate: selectedDate,
      endDate: selectedDate,
      label: formatReadableDate(selectedDate),
    },
    monthToDate: {
      startDate: mtdStart,
      endDate: mtdEnd,
      label: formatReadableRange(mtdStart, mtdEnd),
    },
    previousMonth: {
      startDate: prevStart,
      endDate: prevEnd,
      label: formatReadableRange(prevStart, prevEnd),
    },
  };
}

module.exports = {
  formatLocalDate,
  toDateString,
  isValidDateString,
  getTodayString,
  isFutureDate,
  formatReadableDate,
  formatReadableRange,
  getReportRanges,
};
