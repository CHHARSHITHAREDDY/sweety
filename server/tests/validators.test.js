const { describe, it } = require('node:test');
const assert = require('node:assert/strict');

const {
  validateRegisterInput,
  validateLoginInput,
  validateReadingInput,
  parsePaginationParams,
} = require('../src/utils/validators');
const { getReportRanges, isValidDateString } = require('../src/utils/dates');

describe('validators', () => {
  it('validates registration fields', () => {
    const bad = validateRegisterInput({ name: '', email: 'bad-email', password: '123' });
    assert.equal(bad.isValid, false);
    assert.ok(bad.errors.name);
    assert.ok(bad.errors.email);
    assert.ok(bad.errors.password);

    const good = validateRegisterInput({
      name: '  Aarav  ',
      email: '  AARAV@Example.com ',
      password: 'Password1',
    });
    assert.equal(good.isValid, true);
    assert.equal(good.data.name, 'Aarav');
    assert.equal(good.data.email, 'aarav@example.com');
  });

  it('validates login fields', () => {
    const bad = validateLoginInput({ email: '', password: '' });
    assert.equal(bad.isValid, false);
    assert.ok(bad.errors.email);
    assert.ok(bad.errors.password);
  });

  it('rejects missing glucose value with exact error message', () => {
    const result = validateReadingInput(
      { date: '2026-10-15', slot: 'morning_fasting', value: '' },
      '2026-10-15'
    );
    assert.equal(result.isValid, false);
    assert.equal(result.errors.value, 'Please enter a glucose value.');
  });

  it('rejects out-of-range and non-integer glucose values', () => {
    for (const invalidValue of [39, 601, 120.5, 'abc', -10, '100.0']) {
      const result = validateReadingInput(
        { date: '2026-10-15', slot: 'after_lunch', value: invalidValue },
        '2026-10-15'
      );
      assert.equal(result.isValid, false, `Expected ${invalidValue} to be invalid`);
      assert.equal(result.errors.value, 'Value must be between 40 and 600 mg/dl.');
    }

    for (const validValue of [40, 125, '240', 600]) {
      const result = validateReadingInput(
        { date: '2026-10-15', slot: 'after_lunch', value: validValue },
        '2026-10-15'
      );
      assert.equal(result.isValid, true, `Expected ${validValue} to be valid`);
    }
  });

  it('rejects future dates with exact error message', () => {
    const result = validateReadingInput(
      { date: '2026-10-16', slot: 'morning_fasting', value: 110 },
      '2026-10-15'
    );
    assert.equal(result.isValid, false);
    assert.equal(result.errors.date, 'Date cannot be in the future.');
  });

  it('parses and clamps pagination parameters', () => {
    assert.deepEqual(parsePaginationParams({}), { page: 1, limit: 20, offset: 0 });
    assert.deepEqual(parsePaginationParams({ page: '3', limit: '10' }), { page: 3, limit: 10, offset: 20 });
    assert.deepEqual(parsePaginationParams({ page: '-1', limit: '500' }), { page: 1, limit: 100, offset: 0 });
  });
});

describe('dates', () => {
  it('validates real calendar dates strictly', () => {
    assert.equal(isValidDateString('2026-10-15'), true);
    assert.equal(isValidDateString('2024-02-29'), true);
    assert.equal(isValidDateString('2026-02-29'), false);
    assert.equal(isValidDateString('2026-13-01'), false);
    assert.equal(isValidDateString('15-10-2026'), false);
  });

  it('computes Daily, Month-to-Date, and Previous Month ranges accurately', () => {
    const oct = getReportRanges('2026-10-15');
    assert.equal(oct.daily.startDate, '2026-10-15');
    assert.equal(oct.daily.endDate, '2026-10-15');
    assert.equal(oct.daily.label, '15 Oct 2026');
    assert.equal(oct.monthToDate.startDate, '2026-10-01');
    assert.equal(oct.monthToDate.endDate, '2026-10-15');
    assert.equal(oct.monthToDate.label, '1 Oct – 15 Oct 2026');
    assert.equal(oct.previousMonth.startDate, '2026-09-01');
    assert.equal(oct.previousMonth.endDate, '2026-09-30');
    assert.equal(oct.previousMonth.label, '1 Sep – 30 Sep 2026');

    // Year rollover (Jan -> Dec previous year)
    const jan = getReportRanges('2026-01-10');
    assert.equal(jan.previousMonth.startDate, '2025-12-01');
    assert.equal(jan.previousMonth.endDate, '2025-12-31');

    // Leap year February
    const marLeap = getReportRanges('2024-03-05');
    assert.equal(marLeap.previousMonth.startDate, '2024-02-01');
    assert.equal(marLeap.previousMonth.endDate, '2024-02-29');
  });
});
