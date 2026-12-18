import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { env } from '../config/env.js';
import { pool } from '../db/pool.js';

const USERNAME_PATTERN = /^[a-zA-Z0-9_.-]{3,32}$/;

function createHttpError(statusCode, message) {
  const error = new Error(message);
  error.statusCode = statusCode;
  return error;
}

function signToken(user) {
  return jwt.sign(
    {
      sub: user.id,
      username: user.username,
      role: user.role,
    },
    env.jwt.secret,
    { expiresIn: env.jwt.expiresIn }
  );
}

function formatUser(row) {
  return {
    id: row.id,
    username: row.username,
    full_name: row.full_name,
    role: row.role,
    created_at: row.created_at,
  };
}

export async function registerStudent({ username, fullName, password }) {
  const normalizedUsername = typeof username === 'string' ? username.trim().toLowerCase() : '';
  const normalizedFullName = typeof fullName === 'string' ? fullName.trim() : '';

  if (!USERNAME_PATTERN.test(normalizedUsername)) {
    throw createHttpError(
      400,
      'Username must be 3-32 characters and contain only letters, digits, underscores, dots, or hyphens'
    );
  }
  if (normalizedFullName.length < 2 || normalizedFullName.length > 120) {
    throw createHttpError(400, 'full_name must be between 2 and 120 characters');
  }
  if (typeof password !== 'string' || password.length < 6) {
    throw createHttpError(400, 'Password must be at least 6 characters');
  }

  const existing = await pool.query('SELECT id FROM users WHERE username = $1', [normalizedUsername]);
  if (existing.rowCount > 0) {
    throw createHttpError(409, 'Username already exists');
  }

  const passwordHash = await bcrypt.hash(password, 10);
  const insertResult = await pool.query(
    `INSERT INTO users (username, full_name, password_hash, role)
     VALUES ($1, $2, $3, 'student')
     RETURNING id, username, full_name, role, created_at`,
    [normalizedUsername, normalizedFullName, passwordHash]
  );

  const user = formatUser(insertResult.rows[0]);
  const token = signToken(user);

  return { token, user };
}

export async function loginUser({ username, password }) {
  const normalizedUsername = typeof username === 'string' ? username.trim().toLowerCase() : '';
  if (!normalizedUsername || typeof password !== 'string' || password.length === 0) {
    throw createHttpError(400, 'username and password are required');
  }

  const result = await pool.query(
    `SELECT id, username, full_name, password_hash, role, created_at
     FROM users
     WHERE username = $1`,
    [normalizedUsername]
  );
  if (result.rowCount === 0) {
    throw createHttpError(401, 'Invalid username or password');
  }

  const row = result.rows[0];
  const matched = await bcrypt.compare(password, row.password_hash);
  if (!matched) {
    throw createHttpError(401, 'Invalid username or password');
  }

  const user = formatUser(row);
  const token = signToken(user);

  return { token, user };
}
