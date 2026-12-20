import express from 'express';
import fs from 'fs';
import path from 'path';
import dotenv from 'dotenv';
import { GoogleGenAI } from '@google/genai';

dotenv.config();

const app = express();
app.use(express.json({ limit: '1mb' }));

const PORT = Number(process.env.PORT || 3000);
const isProduction = process.env.NODE_ENV === 'production';

function getGeminiClient(): GoogleGenAI | null {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
    return null;
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
  });
}

const ACTION_SCHEMA = {
  type: 'object',
  properties: {
    spokenReply: {
      type: 'string',
      description: 'Short natural spoken confirmation or answer to read aloud to the user.',
    },
    actions: {
      type: 'array',
      description: 'Ordered list of phone actions to execute.',
      items: {
        type: 'object',
        properties: {
          type: {
            type: 'string',
            enum: [
              'call_contact',
              'answer_call',
              'decline_call',
              'end_call',
              'set_call_speaker',
              'set_call_mute',
              'set_call_hold',
              'send_message',
              'read_messages',
              'mark_messages_read',
              'set_toggle',
              'set_volume',
              'adjust_volume',
              'set_brightness',
              'adjust_brightness',
              'set_mute',
              'set_lock',
              'take_screenshot',
              'open_app',
              'navigate_to',
              'web_search',
              'set_alarm',
              'clear_alarms',
              'set_timer',
              'clear_timers',
              'media_control',
              'create_note',
              'read_status',
              'custom_reply',
            ],
          },
          target: {
            type: 'string',
            description:
              'Contact name, toggle key (wifi, bluetooth, cellular, airplane, flashlight, dnd, batterySaver, autoRotate, location, hotspot), app id (home, phone, messages, camera, maps, music, clock, notes, settings, calculator, browser, email), alarm HH:MM 24h time, media command (play, pause, next, prev), destination, or search query.',
          },
          phoneNumber: {
            type: 'string',
            description: 'Phone number when calling or messaging.',
          },
          value: {
            type: 'string',
            description: 'Boolean ("true"/"false") or numeric level (e.g. "40" for percent, "-15" for delta).',
          },
          text: {
            type: 'string',
            description: 'Message body, note text, alarm/timer label, or spoken reply text.',
          },
          durationSec: {
            type: 'number',
            description: 'Timer duration in seconds.',
          },
          summary: {
            type: 'string',
            description: 'Concise 2-6 word label of this action for the activity log.',
          },
        },
        required: ['type', 'summary'],
      },
    },
  },
  required: ['spokenReply', 'actions'],
};

app.get('/api/health', (_req, res) => {
  res.json({ ok: true, aiConfigured: Boolean(getGeminiClient()) });
});

app.post('/api/command/parse', async (req, res) => {
  try {
    const command = typeof req.body?.command === 'string' ? req.body.command.trim() : '';
    const contacts = Array.isArray(req.body?.contacts) ? req.body.contacts : [];
    const deviceSummary = req.body?.deviceSummary && typeof req.body.deviceSummary === 'object'
      ? req.body.deviceSummary
      : {};

    if (!command) {
      res.status(400).json({ error: 'Command text is required.' });
      return;
    }

    const ai = getGeminiClient();
    if (!ai) {
      res.status(503).json({
        error:
          'Smart command parsing requires a Gemini API key configured in Settings > Secrets. Standard phone commands still work locally.',
      });
      return;
    }

    const contactListText = contacts
      .slice(0, 40)
      .map(
        (c: { name?: string; phone?: string; aliases?: string[] }) =>
          `- ${c.name || 'Unknown'} (${c.phone || 'no number'})${
            Array.isArray(c.aliases) && c.aliases.length ? ` aliases: ${c.aliases.join(', ')}` : ''
          }`
      )
      .join('\n');

    const language = typeof req.body?.language === 'string' ? req.body.language : 'en-IN';
    const deviceModel = typeof req.body?.deviceModel === 'string' ? req.body.deviceModel : 'Oppo F33 Pro 5G';

    const systemInstruction = `You are VoxPilot's voice command interpreter for controlling an Android smartphone (${deviceModel}).
You understand English, Hindi (Devanagari), and Hinglish (mixed Hindi + English) naturally.
Convert ANY natural-language spoken command into structured phone actions.
Rules:
1. Resolve people using the saved contacts list (including Hindi/Hinglish aliases).
2. Always reply in the SAME language the user used (Hindi in Devanagari if they spoke Hindi, Hinglish/English if they spoke Hinglish or English).
3. For situational or multi-step requests (e.g. "phone app kholo aur Rahul ko message bhejo main aa raha hoon", "I'm going into a meeting"), return all relevant actions in order.
4. If the user asks a general question or wants guidance (not a hardware action), return one action of type "custom_reply" with a concise, helpful spokenReply and text.
5. Keep spokenReply crisp, natural, and under 2 short sentences so it sounds great read aloud.
6. For alarm targets use 24-hour HH:MM format. For toggle/mute/lock/speaker/hold values use "true" or "false".`;

    const prompt = `User command (preferred speech lang: ${language}): "${command}"

Saved contacts:
${contactListText || 'None'}

Current phone state:
${JSON.stringify(deviceSummary)}`;

    const interaction = await ai.interactions.create({
      model: 'gemini-helium',
      input: prompt,
      system_instruction: systemInstruction,
      generation_config: { thinking_level: 'low' },
      response_format: {
        type: 'text',
        mime_type: 'application/json',
        schema: ACTION_SCHEMA,
      },
      store: false,
    });

    const rawText = interaction.output_text?.trim();
    if (!rawText) {
      res.status(502).json({ error: 'Empty response from command parser.' });
      return;
    }

    const parsed = JSON.parse(rawText);
    const normalizedActions = Array.isArray(parsed.actions)
      ? parsed.actions.map((a: Record<string, unknown>) => {
          let value: string | number | boolean | undefined = undefined;
          if (typeof a.value === 'string') {
            if (a.value === 'true') value = true;
            else if (a.value === 'false') value = false;
            else if (/^-?\d+(\.\d+)?$/.test(a.value.trim())) value = Number(a.value.trim());
            else value = a.value;
          } else if (typeof a.value === 'boolean' || typeof a.value === 'number') {
            value = a.value;
          }
          return {
            type: String(a.type),
            target: typeof a.target === 'string' ? a.target : undefined,
            phoneNumber: typeof a.phoneNumber === 'string' ? a.phoneNumber : undefined,
            value,
            text: typeof a.text === 'string' ? a.text : undefined,
            durationSec: typeof a.durationSec === 'number' ? a.durationSec : undefined,
            summary: typeof a.summary === 'string' ? a.summary : String(a.type),
          };
        })
      : [];

    res.json({
      spokenReply:
        typeof parsed.spokenReply === 'string' && parsed.spokenReply.trim()
          ? parsed.spokenReply.trim()
          : 'Command executed.',
      actions: normalizedActions,
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Unable to parse command right now.';
    const status = /PERMISSION_DENIED|API_KEY_INVALID|401|403/i.test(message) ? 403 : 500;
    const friendly =
      status === 403
        ? 'Check your Gemini API key in Settings > Secrets and try again.'
        : /RESOURCE_EXHAUSTED|429/i.test(message)
        ? 'API quota reached. Please check your key in Settings > Secrets.'
        : `Command parsing failed: ${message}`;
    res.status(status).json({ error: friendly });
  }
});

async function startServer() {
  if (!isProduction) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    const indexHtml = path.join(distDir, 'index.html');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      if (fs.existsSync(indexHtml)) {
        res.sendFile(indexHtml);
      } else {
        res.status(404).send('Build output not found.');
      }
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`VoxPilot server listening on http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
