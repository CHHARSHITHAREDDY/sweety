process.env.NODE_ENV = 'test';
process.env.JWT_SECRET = 'test-secret-key-for-sweety';

const { describe, it, beforeEach } = require('node:test');
const assert = require('node:assert/strict');
const request = require('supertest');
const { newDb } = require('pg-mem');
const fs = require('fs');
const path = require('path');

const { createApp } = require('../src/app');
const { getTodayString } = require('../src/utils/dates');

const schemaSql = fs.readFileSync(
  path.join(__dirname, '../src/db/schema.sql'),
  'utf8'
);

async function createTestApp() {
  const db = newDb();
  const pgAdapter = db.adapters.createPg();
  const pool = new pgAdapter.Pool();
  await pool.query(schemaSql);
  const app = createApp(pool);
  return { app, pool };
}

function addDays(dateStr, delta) {
  const [y, m, d] = dateStr.split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d));
  dt.setUTCDate(dt.getUTCDate() + delta);
  const yy = dt.getUTCFullYear();
  const mm = String(dt.getUTCMonth() + 1).padStart(2, '0');
  const dd = String(dt.getUTCDate()).padStart(2, '0');
  return `${yy}-${mm}-${dd}`;
}

async function registerUser(app, payload) {
  const res = await request(app).post('/api/auth/register').send(payload);
  return res;
}

describe('Sweety API integration tests', () => {
  let app;
  let pool;

  beforeEach(async () => {
    const setup = await createTestApp();
    app = setup.app;
    pool = setup.pool;
  });

  it('registers a user with hashed password, logs in, and protects routes', async () => {
    const unauth = await request(app).get('/api/readings');
    assert.equal(unauth.status, 401);

    const reg = await registerUser(app, {
      name: 'Priya Nair',
      email: 'priya@example.com',
      password: 'Password123',
    });
    assert.equal(reg.status, 201);
    assert.ok(reg.body.token);
    assert.equal(reg.body.user.email, 'priya@example.com');
    assert.equal(reg.body.user.password_hash, undefined);

    // Ensure password is hashed with bcrypt in DB
    const dbUser = await pool.query('SELECT password_hash FROM users WHERE email = $1', ['priya@example.com']);
    assert.notEqual(dbUser.rows[0].password_hash, 'Password123');
    assert.match(dbUser.rows[0].password_hash, /^\$2[ab]\$/);

    // Duplicate email fails
    const dup = await registerUser(app, {
      name: 'Priya Two',
      email: 'PRIYA@example.com',
      password: 'Password123',
    });
    assert.equal(dup.status, 409);

    // Wrong password fails
    const wrongLogin = await request(app)
      .post('/api/auth/login')
      .send({ email: 'priya@example.com', password: 'WrongPassword' });
    assert.equal(wrongLogin.status, 401);

    // Valid login succeeds
    const goodLogin = await request(app)
      .post('/api/auth/login')
      .send({ email: 'priya@example.com', password: 'Password123' });
    assert.equal(goodLogin.status, 200);
    assert.ok(goodLogin.body.token);

    // /me endpoint works
    const me = await request(app)
      .get('/api/auth/me')
      .set('Authorization', `Bearer ${goodLogin.body.token}`);
    assert.equal(me.status, 200);
    assert.equal(me.body.user.name, 'Priya Nair');
  });

  it('enforces all 5 reading validation rules', async () => {
    const today = getTodayString();
    const tomorrow = addDays(today, 1);

    const reg = await registerUser(app, {
      name: 'Test User',
      email: 'test@example.com',
      password: 'Password123',
    });
    const auth = `Bearer ${reg.body.token}`;

    // 1. Value required
    const missingVal = await request(app)
      .post('/api/readings')
      .set('Authorization', auth)
      .send({ date: today, slot: 'morning_fasting', value: '' });
    assert.equal(missingVal.status, 400);
    assert.equal(missingVal.body.error, 'Please enter a glucose value.');

    // 2. Value whole number between 40 and 600
    const lowVal = await request(app)
      .post('/api/readings')
      .set('Authorization', auth)
      .send({ date: today, slot: 'morning_fasting', value: 30 });
    assert.equal(lowVal.status, 400);
    assert.equal(lowVal.body.error, 'Value must be between 40 and 600 mg/dl.');

    const decimalVal = await request(app)
      .post('/api/readings')
      .set('Authorization', auth)
      .send({ date: today, slot: 'morning_fasting', value: 120.5 });
    assert.equal(decimalVal.status, 400);
    assert.equal(decimalVal.body.error, 'Value must be between 40 and 600 mg/dl.');

    // 3. Date cannot be in the future
    const futureDate = await request(app)
      .post('/api/readings')
      .set('Authorization', auth)
      .send({ date: tomorrow, slot: 'morning_fasting', value: 100 });
    assert.equal(futureDate.status, 400);
    assert.equal(futureDate.body.error, 'Date cannot be in the future.');

    // 4. Only one reading per slot per day
    const ok1 = await request(app)
      .post('/api/readings')
      .set('Authorization', auth)
      .send({ date: today, slot: 'after_lunch', value: 145 });
    assert.equal(ok1.status, 201);

    const dupSlot = await request(app)
      .post('/api/readings')
      .set('Authorization', auth)
      .send({ date: today, slot: 'after_lunch', value: 150 });
    assert.equal(dupSlot.status, 409);
    assert.equal(dupSlot.body.error, 'You already have an After lunch reading for this date.');

    // 5. Maximum 4 readings per day
    await request(app).post('/api/readings').set('Authorization', auth)
      .send({ date: today, slot: 'morning_fasting', value: 95 });
    await request(app).post('/api/readings').set('Authorization', auth)
      .send({ date: today, slot: 'after_breakfast', value: 130 });
    await request(app).post('/api/readings').set('Authorization', auth)
      .send({ date: today, slot: 'after_dinner', value: 128 });

    const fifth = await request(app)
      .post('/api/readings')
      .set('Authorization', auth)
      .send({ date: today, slot: 'after_lunch', value: 160 });
    assert.equal(fifth.status, 400);
    assert.equal(fifth.body.error, 'You can add only 4 readings per day.');
  });

  it('supports editing, deleting, and strict user data isolation', async () => {
    const today = getTodayString();
    const userA = await registerUser(app, {
      name: 'User A',
      email: 'a@example.com',
      password: 'Password123',
    });
    const userB = await registerUser(app, {
      name: 'User B',
      email: 'b@example.com',
      password: 'Password123',
    });

    const authA = `Bearer ${userA.body.token}`;
    const authB = `Bearer ${userB.body.token}`;

    const created = await request(app)
      .post('/api/readings')
      .set('Authorization', authA)
      .send({ date: today, slot: 'morning_fasting', value: 102 });
    assert.equal(created.status, 201);
    const id = created.body.reading.id;

    // User B cannot see, update, or delete User A's reading
    const listB = await request(app).get('/api/readings').set('Authorization', authB);
    assert.equal(listB.status, 200);
    assert.equal(listB.body.readings.length, 0);

    const updateByB = await request(app)
      .put(`/api/readings/${id}`)
      .set('Authorization', authB)
      .send({ date: today, slot: 'morning_fasting', value: 200 });
    assert.equal(updateByB.status, 404);

    const deleteByB = await request(app)
      .delete(`/api/readings/${id}`)
      .set('Authorization', authB);
    assert.equal(deleteByB.status, 404);

    // User A can edit same reading's value without duplicate error
    const updated = await request(app)
      .put(`/api/readings/${id}`)
      .set('Authorization', authA)
      .send({ date: today, slot: 'morning_fasting', value: 112 });
    assert.equal(updated.status, 200);
    assert.equal(updated.body.reading.value, 112);

    // User A can delete reading
    const deleted = await request(app)
      .delete(`/api/readings/${id}`)
      .set('Authorization', authA);
    assert.equal(deleted.status, 200);

    const listA = await request(app).get('/api/readings').set('Authorization', authA);
    assert.equal(listA.body.readings.length, 0);
  });

  it('paginates GET /api/readings accurately', async () => {
    const reg = await registerUser(app, {
      name: 'Paged User',
      email: 'paged@example.com',
      password: 'Password123',
    });
    const auth = `Bearer ${reg.body.token}`;

    // Insert 7 readings across past dates
    for (let i = 0; i < 7; i += 1) {
      const date = addDays(getTodayString(), -i);
      const res = await request(app)
        .post('/api/readings')
        .set('Authorization', auth)
        .send({ date, slot: 'morning_fasting', value: 90 + i * 5 });
      assert.equal(res.status, 201);
    }

    const page1 = await request(app)
      .get('/api/readings?page=1&limit=3')
      .set('Authorization', auth);
    assert.equal(page1.status, 200);
    assert.equal(page1.body.readings.length, 3);
    assert.deepEqual(page1.body.pagination, {
      page: 1,
      limit: 3,
      total: 7,
      totalPages: 3,
      hasNextPage: true,
      hasPrevPage: false,
    });

    const page3 = await request(app)
      .get('/api/readings?page=3&limit=3')
      .set('Authorization', auth);
    assert.equal(page3.status, 200);
    assert.equal(page3.body.readings.length, 1);
    assert.equal(page3.body.pagination.hasNextPage, false);
    assert.equal(page3.body.pagination.hasPrevPage, true);
  });

  it('computes Daily, Month-to-Date, Monthly reports and empty states', async () => {
    const reg = await registerUser(app, {
      name: 'Report User',
      email: 'report@example.com',
      password: 'Password123',
    });
    const auth = `Bearer ${reg.body.token}`;

    // Empty state first
    const empty = await request(app)
      .get('/api/reports?date=2026-10-15')
      .set('Authorization', auth);
    assert.equal(empty.status, 200);
    assert.equal(empty.body.daily.count, 0);
    assert.equal(empty.body.daily.average, null);
    assert.equal(empty.body.monthToDate.count, 0);
    assert.equal(empty.body.previousMonth.count, 0);

    // Seed readings for 15 Oct 2026 (Daily), 10 Oct 2026 (MTD), 20 Sep 2026 (Previous Month)
    const fixtures = [
      { date: '2026-10-15', slot: 'after_lunch', value: 151 },
      { date: '2026-10-15', slot: 'morning_fasting', value: 99 },
      { date: '2026-10-15', slot: 'after_dinner', value: 130 },
      { date: '2026-10-10', slot: 'morning_fasting', value: 100 },
      { date: '2026-09-20', slot: 'morning_fasting', value: 92 },
      { date: '2026-09-20', slot: 'after_breakfast', value: 141 },
    ];
    for (const f of fixtures) {
      const res = await request(app)
        .post('/api/readings')
        .set('Authorization', auth)
        .send(f);
      assert.equal(res.status, 201);
    }

    const report = await request(app)
      .get('/api/reports?date=2026-10-15')
      .set('Authorization', auth);
    assert.equal(report.status, 200);

    // Daily: 99, 151, 130 -> avg 126.7, sorted by slot order
    assert.equal(report.body.daily.count, 3);
    assert.equal(report.body.daily.lowest, 99);
    assert.equal(report.body.daily.highest, 151);
    assert.equal(report.body.daily.average, 126.7);
    assert.deepEqual(
      report.body.daily.readings.map((r) => r.slot),
      ['morning_fasting', 'after_lunch', 'after_dinner']
    );

    // MTD: 100, 99, 151, 130 -> avg 120.0
    assert.equal(report.body.monthToDate.count, 4);
    assert.equal(report.body.monthToDate.lowest, 99);
    assert.equal(report.body.monthToDate.highest, 151);
    assert.equal(report.body.monthToDate.average, 120);

    // Previous month (Sep 2026): 92, 141 -> avg 116.5
    assert.equal(report.body.previousMonth.count, 2);
    assert.equal(report.body.previousMonth.lowest, 92);
    assert.equal(report.body.previousMonth.highest, 141);
    assert.equal(report.body.previousMonth.average, 116.5);
    assert.equal(report.body.previousMonth.label, '1 Sep – 30 Sep 2026');
  });
});
