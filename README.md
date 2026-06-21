# Official Webhook Receiver (Emergency Response)

This repository contains an "official" webhook receiver you can deploy to capture and log all commands run in your server for emergency response auditing.

Features
- Validates a shared token (x-webhook-token) and optional HMAC signature (x-signature)
- Appends human-readable log lines to logs/commands.log
- Appends daily JSONL files (logs/YYYY-MM-DD.jsonl) with full payloads
- Simple to deploy (Docker, Node host)

Quick start
1. Copy .env.example to .env and set WEBHOOK_SECRET and PORT.
2. Install and run:
   npm install
   npm start

3. Deploy to a public host (Render, Railway, Heroku, Fly, etc.). The public URL (e.g. https://your-app.example.com/webhook) is your webhook link.

Bot example
- See example/bot-discord-js.js for a Discord.js snippet that POSTs to this webhook whenever a command runs.

Security notes (IMPORTANT)
- Use a long random WEBHOOK_SECRET and keep it secret.
- Keep ENABLE_HMAC=true (default) so requests are signed with HMAC using the same secret.
- Do NOT log sensitive data (user tokens, DMs). Only log command name, safe args, user id/tag and timestamps.
- Run behind HTTPS (host platform provides TLS) so secrets are not exposed in transit.

Deployment (Docker)
- Build and run using Dockerfile or docker-compose.yml included.

If you want I can:
- Add automated tests, CI, or a GitHub Action to deploy.
- Add a small web UI to browse logs (requires auth).
