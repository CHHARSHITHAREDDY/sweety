const {
  isValidDateString,
  getTodayString,
  isFutureDate,
  getReportRanges,
} = require('../utils/dates');
const { serializeReading } = require('./readingController');

function sortByDateAscSlotAsc(a, b) {
  if (a.date !== b.date) return a.date < b.date ? -1 : 1;
  return a.slotOrder - b.slotOrder;
}

function buildSummary(range, rows) {
  const readings = rows.map(serializeReading).sort(sortByDateAscSlotAsc);

  if (readings.length === 0) {
    return {
      startDate: range.startDate,
      endDate: range.endDate,
      label: range.label,
      count: 0,
      highest: null,
      lowest: null,
      average: null,
      readings: [],
    };
  }

  let highest = readings[0].value;
  let lowest = readings[0].value;
  let sum = 0;

  for (const reading of readings) {
    if (reading.value > highest) highest = reading.value;
    if (reading.value < lowest) lowest = reading.value;
    sum += reading.value;
  }

  const average = Math.round((sum / readings.length) * 10) / 10;

  return {
    startDate: range.startDate,
    endDate: range.endDate,
    label: range.label,
    count: readings.length,
    highest,
    lowest,
    average,
    readings,
  };
}

function createReportController(pool) {
  async function fetchRangeRows(userId, startDate, endDate) {
    const result = await pool.query(
      `SELECT id, user_id, reading_date, slot, value, created_at, updated_at
       FROM readings
       WHERE user_id = $1 AND reading_date >= $2 AND reading_date <= $3
       ORDER BY reading_date ASC`,
      [userId, startDate, endDate]
    );
    return result.rows;
  }

  async function getReports(req, res, next) {
    try {
      const today = getTodayString();
      const selectedDate = req.query.date ? String(req.query.date).trim() : today;

      if (!isValidDateString(selectedDate)) {
        return res.status(400).json({ error: 'Please provide a valid date in YYYY-MM-DD format.' });
      }

      if (isFutureDate(selectedDate, today)) {
        return res.status(400).json({ error: 'Date cannot be in the future.' });
      }

      const ranges = getReportRanges(selectedDate);

      const [dailyRows, mtdRows, prevMonthRows] = await Promise.all([
        fetchRangeRows(req.user.id, ranges.daily.startDate, ranges.daily.endDate),
        fetchRangeRows(req.user.id, ranges.monthToDate.startDate, ranges.monthToDate.endDate),
        fetchRangeRows(req.user.id, ranges.previousMonth.startDate, ranges.previousMonth.endDate),
      ]);

      return res.status(200).json({
        selectedDate,
        daily: buildSummary(ranges.daily, dailyRows),
        monthToDate: buildSummary(ranges.monthToDate, mtdRows),
        previousMonth: buildSummary(ranges.previousMonth, prevMonthRows),
      });
    } catch (err) {
      return next(err);
    }
  }

  return { getReports };
}

module.exports = { createReportController };
