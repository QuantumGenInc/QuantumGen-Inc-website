/**
 * QuantumGen Inc — Website Backend
 * Serves the static site, stores contact submissions in Neon Postgres,
 * AND emails each new submission to your inbox.
 *
 * Env vars (see .env.example):
 *   DATABASE_URL  - Neon Postgres connection string (required for storage)
 *   NOTIFY_TO     - where to email submissions
 *   ADMIN_KEY     - protects /api/messages
 *   SMTP_*        - email sending (optional; messages still save without it)
 */
const express = require('express');
const path = require('path');
const nodemailer = require('nodemailer');
const { Pool } = require('pg');

const app = express();
const PORT = process.env.PORT || 3000;
const ADMIN_KEY = process.env.ADMIN_KEY || 'change-me-please';
const NOTIFY_TO = process.env.NOTIFY_TO || 'info@quantumgeninc.org';

// --- Database: Neon Postgres ---
if (!process.env.DATABASE_URL) {
  console.warn('DATABASE_URL not set - the contact form will fail to save until it is configured. See server/.env.example');
}
const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
  ssl: { rejectUnauthorized: false }, // Neon requires SSL
});

// Create the table once on startup (safe to run repeatedly)
async function initDb() {
  if (!process.env.DATABASE_URL) return;
  await pool.query(`
    CREATE TABLE IF NOT EXISTS messages (
      id SERIAL PRIMARY KEY,
      name TEXT NOT NULL,
      email TEXT NOT NULL,
      phone TEXT,
      subject TEXT,
      message TEXT NOT NULL,
      emailed BOOLEAN DEFAULT FALSE,
      created_at TIMESTAMPTZ DEFAULT NOW()
    )
  `);
  console.log('Database ready (Neon Postgres)');
}
initDb().catch((e) => console.error('DB init failed:', e.message));

// --- Email transport (SMTP via nodemailer) ---
let transporter = null;
if (process.env.SMTP_HOST && process.env.SMTP_USER && process.env.SMTP_PASS) {
  transporter = nodemailer.createTransport({
    host: process.env.SMTP_HOST,
    port: Number(process.env.SMTP_PORT || 587),
    secure: Number(process.env.SMTP_PORT) === 465,
    auth: { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS },
  });
  transporter.verify()
    .then(() => console.log('Email transport ready ->', NOTIFY_TO))
    .catch((err) => console.warn('Email transport NOT ready:', err.message));
} else {
  console.warn('SMTP vars not set - messages will be SAVED but not emailed. See server/.env.example');
}

function esc(s) {
  return String(s || '').replace(/[<>&]/g, (c) => ({ '<': '&lt;', '>': '&gt;', '&': '&amp;' }[c]));
}

async function sendNotification(m) {
  if (!transporter) return false;
  const html = `
    <div style="font-family:Arial,sans-serif;max-width:600px;margin:auto;border:1px solid #e2e7f2;border-radius:12px;overflow:hidden">
      <div style="background:#0F1A2E;color:#fff;padding:22px 26px">
        <h2 style="margin:0;font-size:18px">New contact form submission</h2>
        <p style="margin:6px 0 0;color:#5FC0FF;font-size:13px">QuantumGen Inc website</p>
      </div>
      <div style="padding:26px">
        <p><strong>Name:</strong> ${esc(m.name)}</p>
        <p><strong>Email:</strong> ${esc(m.email)}</p>
        <p><strong>Phone:</strong> ${esc(m.phone) || '-'}</p>
        <p><strong>Subject:</strong> ${esc(m.subject) || '-'}</p>
        <p><strong>Message:</strong></p>
        <p style="background:#F6F8FC;border-radius:8px;padding:14px;white-space:pre-wrap">${esc(m.message)}</p>
        <p style="color:#8a93a6;font-size:12px;margin-top:20px">Received ${new Date().toLocaleString()}</p>
      </div>
    </div>`;
  await transporter.sendMail({
    from: `"QuantumGen Website" <${process.env.SMTP_USER}>`,
    to: NOTIFY_TO,
    replyTo: m.email,
    subject: `New inquiry: ${m.subject || 'General'} - ${m.name}`,
    html,
  });
  return true;
}

app.use(express.json({ limit: '50kb' }));
app.use(express.static(path.join(__dirname, '..')));

const hits = new Map();
function rateLimit(req, res, next) {
  const ip = req.ip;
  const now = Date.now();
  const windowMs = 10 * 60 * 1000;
  const arr = (hits.get(ip) || []).filter((t) => now - t < windowMs);
  if (arr.length >= 5) return res.status(429).json({ error: 'Too many submissions. Please try again later.' });
  arr.push(now);
  hits.set(ip, arr);
  next();
}

app.post('/api/contact', rateLimit, async (req, res) => {
  const { name, email, phone, subject, message } = req.body || {};
  if (!name || !email || !message) {
    return res.status(400).json({ error: 'Name, email, and message are required.' });
  }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return res.status(400).json({ error: 'Please provide a valid email address.' });
  }
  const clip = (s, n) => String(s || '').slice(0, n);
  const record = {
    name: clip(name, 120), email: clip(email, 160), phone: clip(phone, 40),
    subject: clip(subject, 80), message: clip(message, 5000),
  };

  try {
    // 1) Save to Neon first so a message is never lost
    const result = await pool.query(
      'INSERT INTO messages (name, email, phone, subject, message) VALUES ($1,$2,$3,$4,$5) RETURNING id',
      [record.name, record.email, record.phone, record.subject, record.message]
    );
    const id = result.rows[0].id;

    // 2) Then try to email
    try {
      const sent = await sendNotification(record);
      if (sent) await pool.query('UPDATE messages SET emailed = TRUE WHERE id = $1', [id]);
    } catch (err) {
      console.error('Email send failed (message still saved):', err.message);
    }

    res.json({ ok: true });
  } catch (err) {
    console.error('DB save failed:', err.message);
    res.status(500).json({ error: 'Could not save your message. Please try again later.' });
  }
});

app.get('/api/messages', async (req, res) => {
  if (req.query.key !== ADMIN_KEY) return res.status(401).json({ error: 'Unauthorized' });
  try {
    const result = await pool.query('SELECT * FROM messages ORDER BY id DESC');
    res.json(result.rows);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.listen(PORT, () => {
  console.log(`QuantumGen site running at http://localhost:${PORT}`);
  console.log(`View messages: http://localhost:${PORT}/api/messages?key=${ADMIN_KEY}`);
});
