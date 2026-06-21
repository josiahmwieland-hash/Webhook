/*
Official webhook receiver for logging commands (emergency response)
- Validates a shared token (x-webhook-token) and an optional HMAC signature (x-signature)
- Appends events to logs/commands.log and a daily JSONL file
- Exposes /health

Environment variables (see .env.example):
- PORT
- WEBHOOK_SECRET (required)
- ENABLE_HMAC=true|false (default true)
- TRUST_IP (optional: comma-separated trusted proxy IPs)
*/

const express = require('express');
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const morgan = require('morgan');
require('dotenv').config();

const PORT = process.env.PORT || 3000;
const SECRET = process.env.WEBHOOK_SECRET;
const ENABLE_HMAC = process.env.ENABLE_HMAC !== 'false';

if (!SECRET) {
  console.error('WEBHOOK_SECRET is required. Set it in your environment or .env file.');
  process.exit(1);
}

const app = express();

// Capture raw body for HMAC verification
app.use(express.json({ verify: (req, res, buf) => { req.rawBody = buf; } }));
app.use(morgan('tiny'));

const logsDir = path.join(__dirname, 'logs');
if (!fs.existsSync(logsDir)) fs.mkdirSync(logsDir, { recursive: true });
const logFile = path.join(logsDir, 'commands.log');

function appendLog(entry) {
  fs.appendFileSync(logFile, entry + '\n', { encoding: 'utf8' });
}

function verifyHmacSignature(rawBody, signature) {
  if (!signature) return false;
  const expected = 'sha256=' + crypto.createHmac('sha256', SECRET).update(rawBody).digest('hex');
  try {
    const sigBuf = Buffer.from(signature);
    const expBuf = Buffer.from(expected);
    if (sigBuf.length !== expBuf.length) return false;
    return crypto.timingSafeEqual(sigBuf, expBuf);
  } catch (e) {
    return false;
  }
}

app.post('/webhook', (req, res) => {
  const token = req.header('x-webhook-token');
  if (!token || token !== SECRET) {
    return res.status(401).json({ error: 'Unauthorized: invalid token' });
  }

  if (ENABLE_HMAC) {
    const sig = req.header('x-signature');
    if (!verifyHmacSignature(req.rawBody || Buffer.from(''), sig)) {
      return res.status(401).json({ error: 'Unauthorized: invalid signature' });
    }
  }

  const payload = req.body || {};
  const now = new Date().toISOString();

  // Normalize payload fields commonly sent by bots
  const guild = payload.guildId || payload.guild?.id || payload.guildId || 'dm';
  const channel = payload.channelId || payload.channel?.id || payload.channelName || 'unknown';
  const user = payload.userTag || (payload.user && payload.user.tag) || payload.userId || payload.user || 'unknown';
  const command = payload.command || payload.action || payload.type || 'unknown';
  const args = payload.args || payload.arguments || [];

  const logLine = `${now} | guild=${guild} | channel=${channel} | user=${user} | command=${command} | args=${JSON.stringify(args)}`;
  appendLog(logLine);

  // Daily JSONL
  const dayFile = path.join(logsDir, `${new Date().toISOString().slice(0,10)}.jsonl`);
  fs.appendFileSync(dayFile, JSON.stringify({ timestamp: now, payload }) + '\n');

  return res.json({ ok: true });
});

app.get('/health', (req, res) => res.send('ok'));

app.listen(PORT, () => {
  console.log(`Webhook receiver listening on port ${PORT}`);
});
