const bcrypt = require('bcryptjs');
const { pool } = require('../config/db');
const { migrate } = require('./migrate');
const { formatLocalDate, getTodayString, getReportRanges } = require('../utils/dates');

const DEMO_USER = {
  name: 'Aarav Sharma',
  email: 'demo@sweety.app',
  password: 'Sweety@123',
};

const SLOT_BASELINES = {
  morning_fasting: 96,
  after_breakfast: 138,
  after_lunch: 146,
  after_dinner: 132,
};

const SLOT_KEYS = Object.keys(SLOT_BASELINES);

/**
 * Generates deterministic pseudo-random sample readings so seeding
 * is consistent and populates both Previous Month and Month-to-Date.
 */
function buildSampleReadings(todayStr = getTodayString()) {
  const ranges = getReportRanges(todayStr);
  const readings = [];

  const [startYear, startMonth, startDay] = ranges.previousMonth.startDate.split('-').map(Number);
  const [endYear, endMonth, endDay] = todayStr.split('-').map(Number);

  const cursor = new Date(Date.UTC(startYear, startMonth - 1, startDay));
  const end = new Date(Date.UTC(endYear, endMonth - 1, endDay));

  let dayIndex = 0;
  while (cursor <= end) {
    const dateStr = formatLocalDate(
      new Date(cursor.getUTCFullYear(), cursor.getUTCMonth(), cursor.getUTCDate())
    );
    const isToday = dateStr === todayStr;

    // Leave the 4th slot empty on today so reviewers can easily try adding one.
    const slotsForDay = isToday
      ? SLOT_KEYS.slice(0, 3)
      : dayIndex % 7 === 3
        ? SLOT_KEYS.slice(0, 3)
        : SLOT_KEYS;

    for (let s = 0; s < slotsForDay.length; s += 1) {
      const slot = slotsForDay[s];
      const wave = Math.sin((dayIndex + 1) * 0.7 + s * 1.3) * 18;
      const spike = (dayIndex % 11 === 0 && slot === 'after_lunch') ? 48 : 0;
      const dip = (dayIndex % 13 === 0 && slot === 'morning_fasting') ? -20 : 0;
      const rawValue = Math.round(SLOT_BASELINES[slot] + wave + spike + dip);
      const value = Math.min(600, Math.max(40, rawValue));

      readings.push({ date: dateStr, slot, value });
    }

    cursor.setUTCDate(cursor.getUTCDate() + 1);
    dayIndex += 1;
  }

  return readings;
}

async function seed(targetPool = pool) {
  await migrate(targetPool);

  let userId;
  const existing = await targetPool.query(
    'SELECT id FROM users WHERE email = $1',
    [DEMO_USER.email]
  );

  if (existing.rows.length > 0) {
    userId = existing.rows[0].id;
  } else {
    const passwordHash = await bcrypt.hash(DEMO_USER.password, 10);
    const inserted = await targetPool.query(
      `INSERT INTO users (name, email, password_hash)
       VALUES ($1, $2, $3)
       RETURNING id`,
      [DEMO_USER.name, DEMO_USER.email, passwordHash]
    );
    userId = inserted.rows[0].id;
  }

  const samples = buildSampleReadings();
  let insertedCount = 0;

  for (const sample of samples) {
    const result = await targetPool.query(
      `INSERT INTO readings (user_id, reading_date, slot, value)
       VALUES ($1, $2, $3, $4)
       ON CONFLICT (user_id, reading_date, slot) DO NOTHING
       RETURNING id`,
      [userId, sample.date, sample.slot, sample.value]
    );
    insertedCount += result.rowCount || result.rows.length;
  }

  return { userId, demoUser: DEMO_USER, totalSamples: samples.length, insertedCount };
}

if (require.main === module) {
  seed()
    .then(({ demoUser, totalSamples, insertedCount }) => {
      console.log('Seed completed successfully.');
      console.log(`Demo account: ${demoUser.email} / ${demoUser.password}`);
      console.log(`Readings processed: ${totalSamples} (newly inserted: ${insertedCount})`);
      return pool.end();
    })
    .catch((err) => {
      console.error('Seed failed:', err.message);
      pool.end().finally(() => process.exit(1));
    });
}

module.exports = { seed, buildSampleReadings, DEMO_USER };
