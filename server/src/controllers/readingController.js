const {
  MAX_READINGS_PER_DAY,
  getSlotLabel,
  getSlotOrder,
  getArticleForSlot,
} = require('../constants/slots');
const { isValidDateString, toDateString } = require('../utils/dates');
const { validateReadingInput, parsePaginationParams } = require('../utils/validators');

function serializeReading(row) {
  return {
    id: row.id,
    userId: row.user_id,
    date: toDateString(row.reading_date),
    slot: row.slot,
    slotLabel: getSlotLabel(row.slot),
    slotOrder: getSlotOrder(row.slot),
    value: Number(row.value),
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

function buildDuplicateSlotMessage(slot) {
  const label = getSlotLabel(slot);
  const article = getArticleForSlot(label);
  return `You already have ${article} ${label} reading for this date.`;
}

function sortByDateDescSlotAsc(a, b) {
  if (a.date !== b.date) return a.date < b.date ? 1 : -1;
  return a.slotOrder - b.slotOrder;
}

function createReadingController(pool) {
  async function listReadings(req, res, next) {
    try {
      const { page, limit, offset } = parsePaginationParams(req.query);
      const { date, startDate, endDate } = req.query;

      const conditions = ['user_id = $1'];
      const params = [req.user.id];

      if (date) {
        if (!isValidDateString(String(date))) {
          return res.status(400).json({ error: 'Please provide a valid date in YYYY-MM-DD format.' });
        }
        params.push(String(date));
        conditions.push(`reading_date = $${params.length}`);
      }

      if (startDate) {
        if (!isValidDateString(String(startDate))) {
          return res.status(400).json({ error: 'Please provide a valid startDate in YYYY-MM-DD format.' });
        }
        params.push(String(startDate));
        conditions.push(`reading_date >= $${params.length}`);
      }

      if (endDate) {
        if (!isValidDateString(String(endDate))) {
          return res.status(400).json({ error: 'Please provide a valid endDate in YYYY-MM-DD format.' });
        }
        params.push(String(endDate));
        conditions.push(`reading_date <= $${params.length}`);
      }

      const whereClause = conditions.join(' AND ');

      const countResult = await pool.query(
        `SELECT COUNT(*)::int AS total FROM readings WHERE ${whereClause}`,
        params
      );
      const total = Number(countResult.rows[0]?.total || 0);
      const totalPages = total === 0 ? 1 : Math.ceil(total / limit);

      const dataParams = [...params, limit, offset];
      const slotOrderSql = `
        CASE slot
          WHEN 'morning_fasting' THEN 1
          WHEN 'after_breakfast' THEN 2
          WHEN 'after_lunch' THEN 3
          WHEN 'after_dinner' THEN 4
          ELSE 99
        END
      `;

      const rowsResult = await pool.query(
        `SELECT id, user_id, reading_date, slot, value, created_at, updated_at
         FROM readings
         WHERE ${whereClause}
         ORDER BY reading_date DESC, ${slotOrderSql} ASC
         LIMIT $${dataParams.length - 1} OFFSET $${dataParams.length}`,
        dataParams
      );

      const readings = rowsResult.rows.map(serializeReading).sort(sortByDateDescSlotAsc);

      return res.status(200).json({
        readings,
        pagination: {
          page,
          limit,
          total,
          totalPages,
          hasNextPage: page < totalPages,
          hasPrevPage: page > 1,
        },
      });
    } catch (err) {
      return next(err);
    }
  }

  async function getReadingById(req, res, next) {
    try {
      const id = Number(req.params.id);
      if (!Number.isInteger(id) || id <= 0) {
        return res.status(400).json({ error: 'Invalid reading ID.' });
      }

      const result = await pool.query(
        `SELECT id, user_id, reading_date, slot, value, created_at, updated_at
         FROM readings
         WHERE id = $1 AND user_id = $2`,
        [id, req.user.id]
      );

      if (result.rows.length === 0) {
        return res.status(404).json({ error: 'Reading not found.' });
      }

      return res.status(200).json({ reading: serializeReading(result.rows[0]) });
    } catch (err) {
      return next(err);
    }
  }

  async function createReading(req, res, next) {
    try {
      const { isValid, errors, data } = validateReadingInput(req.body);
      if (!isValid) {
        const firstError = Object.values(errors)[0];
        return res.status(400).json({ error: firstError, errors });
      }

      const dayRows = await pool.query(
        `SELECT id, slot FROM readings
         WHERE user_id = $1 AND reading_date = $2`,
        [req.user.id, data.date]
      );

      if (dayRows.rows.length >= MAX_READINGS_PER_DAY) {
        const msg = `You can add only ${MAX_READINGS_PER_DAY} readings per day.`;
        return res.status(400).json({ error: msg, errors: { date: msg } });
      }

      const duplicate = dayRows.rows.find((row) => row.slot === data.slot);
      if (duplicate) {
        const msg = buildDuplicateSlotMessage(data.slot);
        return res.status(409).json({ error: msg, errors: { slot: msg } });
      }

      const inserted = await pool.query(
        `INSERT INTO readings (user_id, reading_date, slot, value)
         VALUES ($1, $2, $3, $4)
         RETURNING id, user_id, reading_date, slot, value, created_at, updated_at`,
        [req.user.id, data.date, data.slot, data.value]
      );

      return res.status(201).json({ reading: serializeReading(inserted.rows[0]) });
    } catch (err) {
      if (err.code === '23505') {
        const msg = buildDuplicateSlotMessage(req.body?.slot);
        return res.status(409).json({ error: msg, errors: { slot: msg } });
      }
      return next(err);
    }
  }

  async function updateReading(req, res, next) {
    try {
      const id = Number(req.params.id);
      if (!Number.isInteger(id) || id <= 0) {
        return res.status(400).json({ error: 'Invalid reading ID.' });
      }

      const existing = await pool.query(
        `SELECT id, user_id, reading_date, slot, value
         FROM readings
         WHERE id = $1 AND user_id = $2`,
        [id, req.user.id]
      );
      if (existing.rows.length === 0) {
        return res.status(404).json({ error: 'Reading not found.' });
      }

      const { isValid, errors, data } = validateReadingInput(req.body);
      if (!isValid) {
        const firstError = Object.values(errors)[0];
        return res.status(400).json({ error: firstError, errors });
      }

      const dayRows = await pool.query(
        `SELECT id, slot FROM readings
         WHERE user_id = $1 AND reading_date = $2 AND id <> $3`,
        [req.user.id, data.date, id]
      );

      if (dayRows.rows.length >= MAX_READINGS_PER_DAY) {
        const msg = `You can add only ${MAX_READINGS_PER_DAY} readings per day.`;
        return res.status(400).json({ error: msg, errors: { date: msg } });
      }

      const duplicate = dayRows.rows.find((row) => row.slot === data.slot);
      if (duplicate) {
        const msg = buildDuplicateSlotMessage(data.slot);
        return res.status(409).json({ error: msg, errors: { slot: msg } });
      }

      const updated = await pool.query(
        `UPDATE readings
         SET reading_date = $1, slot = $2, value = $3, updated_at = NOW()
         WHERE id = $4 AND user_id = $5
         RETURNING id, user_id, reading_date, slot, value, created_at, updated_at`,
        [data.date, data.slot, data.value, id, req.user.id]
      );

      return res.status(200).json({ reading: serializeReading(updated.rows[0]) });
    } catch (err) {
      if (err.code === '23505') {
        const msg = buildDuplicateSlotMessage(req.body?.slot);
        return res.status(409).json({ error: msg, errors: { slot: msg } });
      }
      return next(err);
    }
  }

  async function deleteReading(req, res, next) {
    try {
      const id = Number(req.params.id);
      if (!Number.isInteger(id) || id <= 0) {
        return res.status(400).json({ error: 'Invalid reading ID.' });
      }

      const deleted = await pool.query(
        `DELETE FROM readings
         WHERE id = $1 AND user_id = $2
         RETURNING id`,
        [id, req.user.id]
      );

      if (deleted.rows.length === 0) {
        return res.status(404).json({ error: 'Reading not found.' });
      }

      return res.status(200).json({
        message: 'Reading deleted successfully.',
        id: deleted.rows[0].id,
      });
    } catch (err) {
      return next(err);
    }
  }

  return {
    listReadings,
    getReadingById,
    createReading,
    updateReading,
    deleteReading,
  };
}

module.exports = { createReadingController, serializeReading };
