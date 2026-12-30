const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { env } = require('../config/env');
const { validateRegisterInput, validateLoginInput } = require('../utils/validators');

const SALT_ROUNDS = 10;

function signToken(user) {
  return jwt.sign(
    { userId: user.id, email: user.email },
    env.jwtSecret,
    { expiresIn: env.jwtExpiresIn }
  );
}

function serializeUser(row) {
  return {
    id: row.id,
    name: row.name,
    email: row.email,
    createdAt: row.created_at,
  };
}

function createAuthController(pool) {
  async function register(req, res, next) {
    try {
      const { isValid, errors, data } = validateRegisterInput(req.body);
      if (!isValid) {
        const firstError = Object.values(errors)[0];
        return res.status(400).json({ error: firstError, errors });
      }

      const existing = await pool.query(
        'SELECT id FROM users WHERE email = $1',
        [data.email]
      );
      if (existing.rows.length > 0) {
        return res.status(409).json({
          error: 'An account with this email already exists.',
          errors: { email: 'An account with this email already exists.' },
        });
      }

      const passwordHash = await bcrypt.hash(data.password, SALT_ROUNDS);
      const inserted = await pool.query(
        `INSERT INTO users (name, email, password_hash)
         VALUES ($1, $2, $3)
         RETURNING id, name, email, created_at`,
        [data.name, data.email, passwordHash]
      );

      const user = serializeUser(inserted.rows[0]);
      const token = signToken(user);

      return res.status(201).json({ token, user });
    } catch (err) {
      if (err.code === '23505') {
        return res.status(409).json({
          error: 'An account with this email already exists.',
          errors: { email: 'An account with this email already exists.' },
        });
      }
      return next(err);
    }
  }

  async function login(req, res, next) {
    try {
      const { isValid, errors, data } = validateLoginInput(req.body);
      if (!isValid) {
        const firstError = Object.values(errors)[0];
        return res.status(400).json({ error: firstError, errors });
      }

      const result = await pool.query(
        `SELECT id, name, email, password_hash, created_at
         FROM users
         WHERE email = $1`,
        [data.email]
      );

      if (result.rows.length === 0) {
        return res.status(401).json({ error: 'Invalid email or password.' });
      }

      const userRow = result.rows[0];
      const passwordMatches = await bcrypt.compare(data.password, userRow.password_hash);
      if (!passwordMatches) {
        return res.status(401).json({ error: 'Invalid email or password.' });
      }

      const user = serializeUser(userRow);
      const token = signToken(user);

      return res.status(200).json({ token, user });
    } catch (err) {
      return next(err);
    }
  }

  async function me(req, res, next) {
    try {
      const result = await pool.query(
        'SELECT id, name, email, created_at FROM users WHERE id = $1',
        [req.user.id]
      );
      if (result.rows.length === 0) {
        return res.status(404).json({ error: 'User not found.' });
      }
      return res.status(200).json({ user: serializeUser(result.rows[0]) });
    } catch (err) {
      return next(err);
    }
  }

  return { register, login, me };
}

module.exports = { createAuthController };
