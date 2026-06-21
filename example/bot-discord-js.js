/*
Minimal Discord.js example: send command events to the official webhook receiver.
Requires Node 18+ (global fetch available) and discord.js v14.
*/

const { Client, GatewayIntentBits } = require('discord.js');
require('dotenv').config();

const client = new Client({ intents: [GatewayIntentBits.Guilds, GatewayIntentBits.GuildMessages, GatewayIntentBits.MessageContent] });

const WEBHOOK_URL = process.env.WEBHOOK_URL;
const WEBHOOK_SECRET = process.env.WEBHOOK_SECRET; // also sent as x-webhook-token header

client.on('ready', () => console.log(`Logged in as ${client.user.tag}`));

client.on('messageCreate', async (message) => {
  if (message.author.bot) return;
  if (!message.content.startsWith('!')) return; // prefix example

  const parts = message.content.slice(1).trim().split(/\s+/);
  const command = parts.shift().toLowerCase();
  const args = parts;

  // Execute your command logic here... (omitted)
  try {
    await message.reply(`Command received: ${command}`);
  } catch (err) {
    console.error('Reply error', err);
  }

  // Non-blocking log to webhook receiver
  if (WEBHOOK_URL && WEBHOOK_SECRET) {
    const payload = {
      guildId: message.guild?.id || null,
      guildName: message.guild?.name || null,
      channelId: message.channel.id,
      channelName: message.channel.name || null,
      userId: message.author.id,
      userTag: message.author.tag,
      command,
      args,
      timestamp: new Date().toISOString(),
    };

    // Compute HMAC signature (sha256=hex)
    const encoder = new TextEncoder();
    const body = JSON.stringify(payload);
    // Node 18+ global crypto.subtle not available; use crypto from 'crypto' if needed
    try {
      // Use legacy require to compute HMAC synchronously
      const crypto = require('crypto');
      const sig = 'sha256=' + crypto.createHmac('sha256', WEBHOOK_SECRET).update(body).digest('hex');

      fetch(WEBHOOK_URL, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-webhook-token': WEBHOOK_SECRET,
          'x-signature': sig,
        },
        body,
      }).catch(err => console.error('Failed to POST webhook:', err));
    } catch (err) {
      console.error('HMAC error:', err);
    }
  }
});

client.login(process.env.DISCORD_TOKEN);
