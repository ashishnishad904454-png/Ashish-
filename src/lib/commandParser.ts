import type {
  Contact,
  CustomCommand,
  ParseResult,
  PhoneAction,
  PhoneAppId,
  ToggleKey,
} from '../types/phone';

const TOGGLE_SYNONYMS: Array<{ key: ToggleKey; label: string; labelHi: string; patterns: RegExp[] }> = [
  {
    key: 'wifi',
    label: 'Wi-Fi',
    labelHi: 'वाइफाई',
    patterns: [/\bwi[\s-]?fi\b/i, /\bwireless\b/i, /वाइ[\s-]?फाई|वाई[\s-]?फाई|वाइफाइ/],
  },
  {
    key: 'bluetooth',
    label: 'Bluetooth',
    labelHi: 'ब्लूटूथ',
    patterns: [/\bbluetooth\b/i, /\bbt\b/i, /ब्लूटूथ/],
  },
  {
    key: 'cellular',
    label: 'Mobile Data',
    labelHi: 'मोबाइल डेटा',
    patterns: [/\bcellular\b/i, /\bmobile data\b/i, /\bdata\b/i, /मोबाइल डेटा|डेटा|नेट/],
  },
  {
    key: 'airplane',
    label: 'Airplane Mode',
    labelHi: 'एयरप्लेन मोड',
    patterns: [
      /\bairplane(?: mode)?\b/i,
      /\bflight(?: mode)?\b/i,
      /एयरप्लेन(?: मोड)?|फ्लाइट(?: मोड)?/,
    ],
  },
  {
    key: 'flashlight',
    label: 'Flashlight',
    labelHi: 'टॉर्च',
    patterns: [/\bflashlight\b/i, /\btorch\b/i, /\blight\b/i, /टॉर्च|फ्लैशलाइट|फ्लैश|लाइट/],
  },
  {
    key: 'dnd',
    label: 'Do Not Disturb',
    labelHi: 'डू नॉट डिस्टर्ब',
    patterns: [
      /\bdo not disturb\b/i,
      /\bdnd\b/i,
      /\bsilent mode\b/i,
      /\bquiet mode\b/i,
      /डू नॉट डिस्टर्ब|साइलेंट(?: मोड)?/,
    ],
  },
  {
    key: 'batterySaver',
    label: 'Battery Saver',
    labelHi: 'बैटरी सेवर',
    patterns: [/\bbattery saver\b/i, /\bpower sav(?:er|ing)\b/i, /\blow power(?: mode)?\b/i, /बैटरी सेवर|पावर सेवर/],
  },
  {
    key: 'autoRotate',
    label: 'Auto-Rotate',
    labelHi: 'ऑटो-रोटेट',
    patterns: [/\bauto[\s-]?rotate\b/i, /\bscreen rotation\b/i, /ऑटो[\s-]?रोटेट|रोटेशन/],
  },
  {
    key: 'location',
    label: 'Location',
    labelHi: 'लोकेशन',
    patterns: [/\blocation\b/i, /\bgps\b/i, /लोकेशन|जीपीएस/],
  },
  {
    key: 'hotspot',
    label: 'Hotspot',
    labelHi: 'हॉटस्पॉट',
    patterns: [/\bhotspot\b/i, /\btethering\b/i, /हॉटस्पॉट/],
  },
];

const APP_SYNONYMS: Array<{ id: PhoneAppId; label: string; patterns: RegExp[] }> = [
  { id: 'camera', label: 'Camera', patterns: [/\bcamera\b/i, /\bselfie\b/i, /कैमरा|सेल्फी/] },
  { id: 'maps', label: 'Maps', patterns: [/\bmaps?\b/i, /\bgps app\b/i, /\bnavigation\b/i, /मैप|मैप्स|नक्शा/] },
  { id: 'music', label: 'Music', patterns: [/\bmusic\b/i, /\bspotify\b/i, /\bplayer\b/i, /\bsongs?\b/i, /\bgaana\b/i, /म्यूजिक|गाना|गाने/] },
  { id: 'clock', label: 'Clock', patterns: [/\bclock\b/i, /\balarms?\b/i, /\btimers?\b/i, /क्लॉक|घड़ी|अलार्म|टाइमर/] },
  { id: 'notes', label: 'Notes', patterns: [/\bnotes?\b/i, /\bmemo\b/i, /नोट|नोट्स/] },
  { id: 'phone', label: 'Phone', patterns: [/\bphone(?:\s+app)?\b/i, /\bdialer\b/i, /\bcalls?\b/i, /फ़ोन|फोन|डायलर|कॉल/] },
  { id: 'messages', label: 'Messages', patterns: [/\bmessages?(?:\s+app)?\b/i, /\bsms\b/i, /\btexts?\b/i, /मैसेज|संदेश|एसएमएस/] },
  { id: 'settings', label: 'Settings', patterns: [/\bsettings?\b/i, /\bpreferences?\b/i, /सेटिंग|सेटिंग्स/] },
  { id: 'calculator', label: 'Calculator', patterns: [/\bcalculator\b/i, /\bcalc\b/i, /कैलकुलेटर/] },
  { id: 'browser', label: 'Browser', patterns: [/\bbrowser\b/i, /\bchrome\b/i, /\bsafari\b/i, /\binternet\b/i, /ब्राउज़र|ब्राउजर|क्रोम/] },
  { id: 'email', label: 'Email', patterns: [/\bemail\b/i, /\bmail\b/i, /\bgmail\b/i, /\binbox\b/i, /ईमेल|मेल|जीमेल/] },
  { id: 'home', label: 'Home', patterns: [/\bhome screen\b/i, /\bhome\b/i, /होम/] },
];

export function containsDevanagari(text: string): boolean {
  return /[\u0900-\u097F]/.test(text);
}

export function stripWakeWord(raw: string, wakeWord: string): { cleaned: string; hadWakeWord: boolean } {
  const trimmed = raw.trim();
  if (!wakeWord.trim()) {
    return { cleaned: trimmed, hadWakeWord: false };
  }
  const escaped = wakeWord.trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const pattern = new RegExp(`^\\s*(?:ok(?:ay)?\\s+|hey\\s+|हे\\s+|सुनो\\s+)?(?:${escaped}|vox|वॉक्स|हे वॉक्स|ओके वॉक्स)[\\s,.:!?-]*`, 'i');
  if (pattern.test(trimmed)) {
    return { cleaned: trimmed.replace(pattern, '').trim(), hadWakeWord: true };
  }
  return { cleaned: trimmed, hadWakeWord: false };
}

export function resolveContact(query: string, contacts: Contact[]): Contact | null {
  const normalized = query
    .trim()
    .toLowerCase()
    .replace(/^(my|the|mere|meri|मेरे|मेरी)\s+/, '')
    .replace(/\s*(ko|को|se|से)$/i, '')
    .replace(/[.,!?।]+$/, '');
  if (!normalized) return null;

  for (const c of contacts) {
    if (c.name.toLowerCase() === normalized) return c;
  }
  for (const c of contacts) {
    if (c.aliases.some((a) => a.toLowerCase() === normalized)) return c;
  }
  for (const c of contacts) {
    if (
      c.name.toLowerCase().includes(normalized) ||
      normalized.includes(c.name.toLowerCase().split(' ')[0])
    ) {
      return c;
    }
  }
  for (const c of contacts) {
    if (c.aliases.some((a) => normalized.includes(a.toLowerCase()) || a.toLowerCase().includes(normalized))) {
      return c;
    }
  }
  return null;
}

function normalizePhoneNumber(text: string): string | null {
  const candidate = text.trim();
  const digits = candidate.replace(/[^\d+]/g, '');
  if (digits.replace(/\D/g, '').length >= 7) {
    return candidate.replace(/\s+/g, ' ').trim();
  }
  return null;
}

function formatAlarmTime(raw: string): string | null {
  const m = raw.match(/(\d{1,2})(?::(\d{2}))?\s*(a\.?m\.?|p\.?m\.?|बजे|सुबह|शाम|रात)?/i);
  if (!m) return null;
  let hours = parseInt(m[1], 10);
  const mins = m[2] ? parseInt(m[2], 10) : 0;
  const suffix = (m[3] || '').toLowerCase().replace(/\./g, '');

  if (Number.isNaN(hours) || Number.isNaN(mins) || mins < 0 || mins > 59) return null;
  if ((suffix === 'pm' || /शाम|रात/.test(raw)) && hours < 12) hours += 12;
  if ((suffix === 'am' || /सुबह/.test(raw)) && hours === 12) hours = 0;
  if (hours < 0 || hours > 23) return null;

  return `${String(hours).padStart(2, '0')}:${String(mins).padStart(2, '0')}`;
}

function parseDurationSeconds(text: string): number | null {
  let total = 0;
  const hourMatch = text.match(/(\d+(?:\.\d+)?)\s*(?:hours?|hrs?|h|घंट[ेा]|घंटों)/i);
  const minMatch = text.match(/(\d+(?:\.\d+)?)\s*(?:minutes?|mins?|m|मिनट)/i);
  const secMatch = text.match(/(\d+(?:\.\d+)?)\s*(?:seconds?|secs?|s|सेकंड|सेकण्ड)/i);

  if (hourMatch) total += Math.round(parseFloat(hourMatch[1]) * 3600);
  if (minMatch) total += Math.round(parseFloat(minMatch[1]) * 60);
  if (secMatch) total += Math.round(parseFloat(secMatch[1]));

  return total > 0 ? total : null;
}

function formatDurationLabel(seconds: number): string {
  if (seconds >= 3600) {
    const h = Math.floor(seconds / 3600);
    const m = Math.round((seconds % 3600) / 60);
    return m > 0 ? `${h} hr ${m} min` : `${h} hr`;
  }
  if (seconds >= 60) {
    const m = Math.floor(seconds / 60);
    const s = seconds % 60;
    return s > 0 ? `${m} min ${s} sec` : `${m} min`;
  }
  return `${seconds} sec`;
}

function splitChainedClauses(input: string): string[] {
  // Split on "and", "then", "और", "aur", "फिर", "phir" — but only when the first part isn't already a message/note body!
  if (
    /^\s*(text|sms|message|send\s+(?:a\s+)?(?:text|message|sms)|reply|take\s+a\s+note|note\s*:|add\s+note)/i.test(
      input
    )
  ) {
    return [input.trim()];
  }
  // If someone says "मम्मी को मैसेज भेजो कि खाना और पानी लाना", do not split inside the message text.
  if (
    /^\s*[^\s]+(?:\s+[^\s]+)?\s+(?:ko|को)\s+(?:message|sms|text|मैसेज|संदेश)/i.test(input)
  ) {
    return [input.trim()];
  }

  const parts = input
    .split(/\s*(?:\band\s+then\b|\bthen\b|\band\b|\baur\b|\bphir\b|और|फिर|,)\s*/i)
    .map((p) => p.trim())
    .filter(Boolean);
  return parts.length > 0 ? parts : [input.trim()];
}

function parseSingleClause(clause: string, contacts: Contact[]): PhoneAction | null {
  const cleaned = clause.trim().replace(/[.!?।]+$/, '');
  const lower = cleaned.toLowerCase();
  if (!lower) return null;
  const isHindi = containsDevanagari(cleaned);

  // 1. Answer / Decline / End call controls (English + Hindi + Hinglish)
  if (
    /^(answer|pick up|accept)(\s+the)?(\s+call)?$/.test(lower) ||
    /^(call|phone|कॉल|फोन|फ़ोन)\s*(uthao|utha lo|pick karo|उठाओ|उठा लो|रिसीव करो|उठा दीजिए)$/.test(lower)
  ) {
    return {
      type: 'answer_call',
      summary: isHindi ? 'कॉल उठाया गया' : 'Answered incoming call',
    };
  }
  if (
    /^(decline|reject|ignore)(\s+the)?(\s+call)?$/.test(lower) ||
    /^(call|phone|कॉल|फोन|फ़ोन)\s*(mat uthao|reject karo|काट दो|मना करो|रिजेक्ट करो)$/.test(lower)
  ) {
    return {
      type: 'decline_call',
      summary: isHindi ? 'कॉल अस्वीकार किया गया' : 'Declined incoming call',
    };
  }
  if (
    /^(hang up|end call|end the call|disconnect|cut the call|drop the call)$/.test(lower) ||
    /^(call|phone|कॉल|फोन|फ़ोन)\s*(kaato|kaat do|band karo|rakh do|काटो|काट दो|बंद करो|रख दो)$/.test(lower)
  ) {
    return {
      type: 'end_call',
      summary: isHindi ? 'कॉल समाप्त किया गया' : 'Ended call',
    };
  }

  // Speakerphone (English + Hindi + Hinglish)
  if (/\bspeaker(?:\s+phone)?\b|स्पीकर/.test(lower)) {
    const off = /\boff\b|\bdisable\b|\bstop\b|\bband\b|बंद|ऑफ/.test(lower);
    return {
      type: 'set_call_speaker',
      value: !off,
      summary: isHindi
        ? off
          ? 'स्पीकर बंद किया गया'
          : 'स्पीकर चालू किया गया'
        : off
        ? 'Speakerphone off'
        : 'Speakerphone on',
    };
  }

  // Call Hold
  if (/\bhold\b|होल्ड/.test(lower) && /\b(call|unhold|off|put|take|resume|karo|कॉल|करो|रखो)\b/.test(lower)) {
    const off = /\boff\b|\bunhold\b|\bresume\b|\btake\b|\bhatao\b|हटाओ|बंद/.test(lower);
    return {
      type: 'set_call_hold',
      value: !off,
      summary: isHindi
        ? off
          ? 'कॉल फिर से शुरू किया गया'
          : 'कॉल होल्ड पर रखा गया'
        : off
        ? 'Call resumed'
        : 'Call placed on hold',
    };
  }

  // Call Mute
  if (/\b(unmute|mute)\b|म्यूट|अनम्यूट/.test(lower) && /\bcall|mic|microphone\b|कॉल|माइक/.test(lower)) {
    const unmute = /\bunmute\b|अनम्यूट/.test(lower);
    return {
      type: 'set_call_mute',
      value: !unmute,
      summary: isHindi
        ? unmute
          ? 'माइक अनम्यूट किया गया'
          : 'माइक म्यूट किया गया'
        : unmute
        ? 'Call mic unmuted'
        : 'Call mic muted',
    };
  }

  // 2. Hindi / Hinglish Outgoing Call: "मम्मी को कॉल करो", "rahul ko phone lagao"
  const hiCallMatch = cleaned.match(
    /^(.+?)\s+(?:ko|को)\s+(?:call|phone|dial|कॉल|फोन|फ़ोन)\s*(?:karo|lagao|milao|laga do|करो|लगाओ|मिलाओ|लगा दो|कीजिए)?$/i
  );
  if (hiCallMatch) {
    const targetRaw = hiCallMatch[1].trim();
    const contact = resolveContact(targetRaw, contacts);
    if (contact) {
      return {
        type: 'call_contact',
        target: contact.name,
        phoneNumber: contact.phone,
        summary: isHindi ? `${contact.name} को कॉल लगाया` : `Calling ${contact.name} (${contact.phone})`,
      };
    }
    const rawNum = normalizePhoneNumber(targetRaw);
    const label = rawNum || targetRaw;
    return {
      type: 'call_contact',
      target: label,
      phoneNumber: rawNum || '',
      summary: isHindi ? `${label} को कॉल लगाया` : `Calling ${label}`,
    };
  }

  // English Outgoing Call (skip if phrase is actually opening/closing the phone app in Hindi/Hinglish)
  const callMatch = cleaned.match(/^(?:please\s+)?(?:call|dial|phone|ring)\s+(.+)$/i);
  if (
    callMatch &&
    !/\b(?:app|kholo|khol do|open karo|band karo|mute karo|silent karo)\b|खोलो|बंद करो|ऐप/i.test(
      callMatch[1]
    )
  ) {
    const targetRaw = callMatch[1].replace(/\s+on\s+(?:mobile|phone|speaker)$/i, '').trim();
    const contact = resolveContact(targetRaw, contacts);
    if (contact) {
      return {
        type: 'call_contact',
        target: contact.name,
        phoneNumber: contact.phone,
        summary: `Calling ${contact.name} (${contact.phone})`,
      };
    }
    const rawNumber = normalizePhoneNumber(targetRaw);
    if (rawNumber) {
      return {
        type: 'call_contact',
        target: rawNumber,
        phoneNumber: rawNumber,
        summary: `Calling ${rawNumber}`,
      };
    }
    return {
      type: 'call_contact',
      target: targetRaw,
      phoneNumber: '',
      summary: `Calling ${targetRaw}`,
    };
  }

  // 3. Read / mark messages (English + Hindi + Hinglish)
  if (
    /^(?:read|check|show)\s+(?:my\s+)?(?:new\s+|unread\s+)?(?:messages?|texts?|sms)$/.test(lower) ||
    /(?:mere\s+|naye\s+|मेरे\s+|नए\s+)?(?:messages?|texts?|sms|मैसेज|संदेश)\s*(?:padho|sunao|batao|dikhao|पढ़ो|सुनाओ|बताओ|दिखाओ)/.test(lower)
  ) {
    return {
      type: 'read_messages',
      summary: isHindi ? 'नए मैसेज पढ़े जा रहे हैं' : 'Reading unread messages',
    };
  }
  if (/^mark\s+(?:all\s+)?(?:messages?|texts?)\s+(?:as\s+)?read$/.test(lower)) {
    return { type: 'mark_messages_read', summary: 'Marked messages as read' };
  }

  // 4. Hindi / Hinglish Send Message:
  // "राहुल को मैसेज भेजो कि मैं आ रहा हूं"
  // "rahul ko message bhejo main ghar pahunch gaya"
  const hiMsgMatch = cleaned.match(
    /^(.+?)\s+(?:ko|को)\s+(?:message|sms|text|मैसेज|संदेश|एसएमएस)\s+(?:bhejo|bhej do|karo|send karo|likho|भेजो|भेज दो|करो|लिखो)(?:\s+(?:ki|ke|that|कि))?\s+(.+)$/i
  );
  if (hiMsgMatch) {
    const targetRaw = hiMsgMatch[1].trim();
    const body = hiMsgMatch[2].trim();
    const contact = resolveContact(targetRaw, contacts);
    const resolvedName = contact?.name ?? targetRaw;
    return {
      type: 'send_message',
      target: resolvedName,
      phoneNumber: contact?.phone ?? (normalizePhoneNumber(targetRaw) || ''),
      text: body,
      summary: isHindi
        ? `${resolvedName} को मैसेज: "${body}"`
        : `Message to ${resolvedName}: "${body}"`,
    };
  }

  // Reverse Hindi form: "मैसेज भेजो राहुल को मैं आ रहा हूं"
  const hiMsgReverse = cleaned.match(
    /^(?:message|sms|text|मैसेज|संदेश)\s+(?:bhejo|send karo|भेजो)\s+(.+?)\s+(?:ko|को)(?:\s+(?:ki|कि))?\s+(.+)$/i
  );
  if (hiMsgReverse) {
    const targetRaw = hiMsgReverse[1].trim();
    const body = hiMsgReverse[2].trim();
    const contact = resolveContact(targetRaw, contacts);
    const resolvedName = contact?.name ?? targetRaw;
    return {
      type: 'send_message',
      target: resolvedName,
      phoneNumber: contact?.phone ?? (normalizePhoneNumber(targetRaw) || ''),
      text: body,
      summary: isHindi
        ? `${resolvedName} को मैसेज: "${body}"`
        : `Message to ${resolvedName}: "${body}"`,
    };
  }

  // Reply to message
  const replyMatch = cleaned.match(
    /^reply(?:\s+to\s+([a-z0-9\u0900-\u097F\s+'-]+?))?(?:\s+saying|\s+that|:)\s+(.+)$/i
  );
  if (replyMatch) {
    const targetRaw = replyMatch[1]?.trim() || '';
    const msgText = replyMatch[2].trim();
    const contact = targetRaw ? resolveContact(targetRaw, contacts) : null;
    return {
      type: 'send_message',
      target: contact?.name ?? (targetRaw || 'LATEST'),
      phoneNumber: contact?.phone ?? '',
      text: msgText,
      summary: `Reply to ${contact?.name ?? (targetRaw || 'latest sender')}: "${msgText}"`,
    };
  }

  // English Send message / text / SMS
  const msgMatch = cleaned.match(
    /^(?:send\s+(?:a\s+)?(?:text|message|sms)\s+to|text|sms|message)\s+(.+)$/i
  );
  if (msgMatch) {
    const rest = msgMatch[1].trim();
    const splitWithSep = rest.match(/^(.+?)\s+(?:saying|that|message|ki|कि|:)\s+(.+)$/i);
    if (splitWithSep) {
      const contactRaw = splitWithSep[1].trim();
      const body = splitWithSep[2].trim();
      const contact = resolveContact(contactRaw, contacts);
      return {
        type: 'send_message',
        target: contact?.name ?? contactRaw,
        phoneNumber: contact?.phone ?? (normalizePhoneNumber(contactRaw) || ''),
        text: body,
        summary: `Message to ${contact?.name ?? contactRaw}: "${body}"`,
      };
    }

    // Match longest contact name/alias at beginning
    const sortedCandidates: Array<{ phrase: string; contact: Contact }> = [];
    for (const c of contacts) {
      sortedCandidates.push({ phrase: c.name, contact: c });
      for (const alias of c.aliases) {
        sortedCandidates.push({ phrase: alias, contact: c });
      }
    }
    sortedCandidates.sort((a, b) => b.phrase.length - a.phrase.length);

    for (const item of sortedCandidates) {
      const p = item.phrase.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      const m = rest.match(new RegExp(`^(?:my\\s+)?${p}\\s+(.+)$`, 'i'));
      if (m) {
        const body = m[1].trim();
        return {
          type: 'send_message',
          target: item.contact.name,
          phoneNumber: item.contact.phone,
          text: body,
          summary: `Message to ${item.contact.name}: "${body}"`,
        };
      }
    }

    const spaceIdx = rest.indexOf(' ');
    if (spaceIdx > 0) {
      const firstToken = rest.slice(0, spaceIdx).trim();
      const body = rest.slice(spaceIdx + 1).trim();
      return {
        type: 'send_message',
        target: firstToken,
        phoneNumber: normalizePhoneNumber(firstToken) || '',
        text: body,
        summary: `Message to ${firstToken}: "${body}"`,
      };
    }
  }

  // 5. Open App (Check BEFORE toggle so "फोन ऐप खोलो" / "open phone app" matches accurately)
  const hiOpenMatch = cleaned.match(
    /^(.+?)\s*(?:app|ऐप)?\s*(?:kholo|khol do|open karo|chalu karo|खोलो|खोल दो|ओपन करो|चालू करो)$/i
  );
  if (hiOpenMatch) {
    const appQuery = hiOpenMatch[1].trim();
    for (const app of APP_SYNONYMS) {
      if (app.patterns.some((re) => re.test(appQuery))) {
        return {
          type: 'open_app',
          target: app.id,
          summary: isHindi ? `${app.label} ऐप खोला गया` : `Opened ${app.label}`,
        };
      }
    }
  }

  const openMatch = lower.match(/^(?:open|launch|start|go to|show)\s+(?:the\s+)?(.+)$/);
  if (openMatch) {
    const appQuery = openMatch[1].trim();
    for (const app of APP_SYNONYMS) {
      if (app.patterns.some((re) => re.test(appQuery))) {
        return {
          type: 'open_app',
          target: app.id,
          summary: `Opened ${app.label}`,
        };
      }
    }
  }

  // 6. Mute / Unmute phone
  if (
    /^(?:mute|silence)(?:\s+(?:my\s+)?(?:phone|ringer|sound|volume))?$/.test(lower) ||
    /(?:phone|फोन|फ़ोन)\s*(?:mute karo|silent karo|म्यूट करो|साइलेंट करो)/.test(lower)
  ) {
    return { type: 'set_mute', value: true, summary: isHindi ? 'फोन म्यूट किया गया' : 'Phone muted' };
  }
  if (
    /^(?:unmute|restore sound)(?:\s+(?:my\s+)?(?:phone|ringer|sound|volume))?$/.test(lower) ||
    /(?:phone|फोन|फ़ोन)\s*(?:unmute karo|अनम्यूट करो)/.test(lower)
  ) {
    return { type: 'set_mute', value: false, summary: isHindi ? 'फोन की आवाज चालू की गई' : 'Phone unmuted' };
  }

  // Screenshot & Lock
  if (/\b(?:take|capture)\s+(?:a\s+)?screenshot\b|\bscreenshot\b|स्क्रीनशॉट/.test(lower)) {
    return {
      type: 'take_screenshot',
      summary: isHindi ? 'स्क्रीनशॉट लिया गया' : 'Captured screenshot',
    };
  }
  if (/\block\s+(?:the\s+|my\s+)?(?:phone|screen|device)\b|^lock$|(?:फोन|स्क्रीन)\s*लॉक करो/.test(lower)) {
    return { type: 'set_lock', value: true, summary: isHindi ? 'फोन लॉक किया गया' : 'Phone locked' };
  }
  if (/\bunlock\s+(?:the\s+|my\s+)?(?:phone|screen|device)\b|^unlock$|(?:फोन|स्क्रीन)\s*अनलॉक करो/.test(lower)) {
    return { type: 'set_lock', value: false, summary: isHindi ? 'फोन अनलॉक किया गया' : 'Phone unlocked' };
  }

  // 7. Volume (English + Hindi + Hinglish)
  const volSet = lower.match(/(?:\bvolume\b|\bawaz\b|आवाज़|आवाज|वॉल्यूम).*?\b(\d{1,3})\s*%?/);
  if (volSet) {
    const val = Math.max(0, Math.min(100, parseInt(volSet[1], 10)));
    return {
      type: 'set_volume',
      value: val,
      summary: isHindi ? `वॉल्यूम ${val}% किया गया` : `Volume set to ${val}%`,
    };
  }
  if (
    /\b(turn up|increase|raise|boost)\s+(?:the\s+)?volume\b|\bvolume\s+up\b|\blouder\b/.test(lower) ||
    /(?:awaz|volume|आवाज़|आवाज|वॉल्यूम)\s*(?:badhao|tez karo|बढ़ाओ|तेज करो|ज्यादा करो)/.test(lower)
  ) {
    return {
      type: 'adjust_volume',
      value: 15,
      summary: isHindi ? 'वॉल्यूम 15% बढ़ाया गया' : 'Volume increased by 15%',
    };
  }
  if (
    /\b(turn down|decrease|lower)\s+(?:the\s+)?volume\b|\bvolume\s+down\b|\bquieter\b/.test(lower) ||
    /(?:awaz|volume|आवाज़|आवाज|वॉल्यूम)\s*(?:kam karo|dhima karo|कम करो|धीमा करो)/.test(lower)
  ) {
    return {
      type: 'adjust_volume',
      value: -15,
      summary: isHindi ? 'वॉल्यूम 15% कम किया गया' : 'Volume decreased by 15%',
    };
  }

  // 8. Brightness (English + Hindi + Hinglish)
  const brightSet = lower.match(/(?:\bbrightness\b|ब्राइटनेस|रोशनी).*?\b(\d{1,3})\s*%?/);
  if (brightSet) {
    const val = Math.max(5, Math.min(100, parseInt(brightSet[1], 10)));
    return {
      type: 'set_brightness',
      value: val,
      summary: isHindi ? `ब्राइटनेस ${val}% की गई` : `Brightness set to ${val}%`,
    };
  }
  if (
    /\b(increase|raise|turn up|boost)\s+(?:the\s+)?brightness\b|\bbrighter\b|\bbrightness\s+up\b/.test(lower) ||
    /(?:brightness|ब्राइटनेस|रोशनी)\s*(?:badhao|बढ़ाओ|तेज करो)/.test(lower)
  ) {
    return {
      type: 'adjust_brightness',
      value: 15,
      summary: isHindi ? 'ब्राइटनेस 15% बढ़ाई गई' : 'Brightness increased by 15%',
    };
  }
  if (
    /\b(decrease|lower|turn down|dim)\s+(?:the\s+)?brightness\b|\bdimmer\b|\bbrightness\s+down\b/.test(lower) ||
    /(?:brightness|ब्राइटनेस|रोशनी)\s*(?:kam karo|कम करो)/.test(lower)
  ) {
    return {
      type: 'adjust_brightness',
      value: -15,
      summary: isHindi ? 'ब्राइटनेस 15% कम की गई' : 'Brightness decreased by 15%',
    };
  }

  // 9. Toggles (English + Hindi + Hinglish)
  for (const item of TOGGLE_SYNONYMS) {
    if (item.patterns.some((re) => re.test(lower))) {
      const explicitOff = /\b(off|disable|deactivate|stop|disconnect|kill|band|bujhao)\b|बंद|ऑफ|ऑफ़|बुझाओ/.test(lower);
      const explicitOn = /\b(on|enable|activate|start|connect|chalu|jalao|turn\s+on)\b|चालू|ऑन|जलाओ|शुरू/.test(lower);
      if (explicitOff && !explicitOn) {
        return {
          type: 'set_toggle',
          target: item.key,
          value: false,
          summary: isHindi ? `${item.labelHi} बंद किया गया` : `${item.label} off`,
        };
      }
      if (explicitOn && !explicitOff) {
        return {
          type: 'set_toggle',
          target: item.key,
          value: true,
          summary: isHindi ? `${item.labelHi} चालू किया गया` : `${item.label} on`,
        };
      }
      if (/\btoggle\b|\bswitch\b/.test(lower)) {
        return {
          type: 'set_toggle',
          target: item.key,
          value: 'toggle',
          summary: `Toggled ${item.label}`,
        };
      }
    }
  }

  // 10. Media controls
  if (
    /\b(play|resume)\s+(?:the\s+|my\s+)?(?:music|song|songs|track|audio)\b|^play$/.test(lower) ||
    /(?:gaana|music|गाना|गाने|म्यूजिक)\s*(?:chalao|bajao|play karo|चलाओ|बजाओ)/.test(lower)
  ) {
    return { type: 'media_control', target: 'play', summary: isHindi ? 'म्यूजिक शुरू किया गया' : 'Playing music' };
  }
  if (
    /\b(pause|stop)\s+(?:the\s+|my\s+)?(?:music|song|songs|track|audio)\b|^pause$|^stop music$/.test(lower) ||
    /(?:gaana|music|गाना|गाने|म्यूजिक)\s*(?:band karo|roko|बंद करो|रोको)/.test(lower)
  ) {
    return { type: 'media_control', target: 'pause', summary: isHindi ? 'म्यूजिक रोका गया' : 'Paused music' };
  }
  if (/\b(next|skip)\s*(?:track|song)?$|अगला गाना/.test(lower)) {
    return { type: 'media_control', target: 'next', summary: isHindi ? 'अगला गाना चल रहा है' : 'Skipped to next track' };
  }
  if (/\b(previous|prev|back)\s+(?:track|song)\b|\bprevious song\b|पिछला गाना/.test(lower)) {
    return { type: 'media_control', target: 'prev', summary: isHindi ? 'पिछला गाना चल रहा है' : 'Played previous track' };
  }

  // 11. Alarms (English + Hindi + Hinglish)
  if (/\b(clear|delete|cancel|remove)\s+(?:all\s+)?alarms?\b|(?:सभी\s+)?अलार्म\s*(?:हटाओ|बंद करो|कैंसिल करो)/.test(lower)) {
    return { type: 'clear_alarms', summary: isHindi ? 'सभी अलार्म हटा दिए गए' : 'Cleared all alarms' };
  }
  const alarmMatch =
    lower.match(/\b(?:set|add|create)\s+(?:an?\s+)?alarm(?:\s+for|\s+at)?\s+(.+)/) ||
    cleaned.match(/(?:अलार्म\s*(?:लगाओ|सेट करो)\s+(.+)|(.+?)\s*(?:ka|का)?\s*(?:alarm|अलार्म)\s*(?:lagao|set karo|लगाओ|सेट करो))/i);
  if (alarmMatch) {
    const rawTime = alarmMatch[1] || alarmMatch[2] || '';
    const timeStr = formatAlarmTime(rawTime);
    if (timeStr) {
      return {
        type: 'set_alarm',
        target: timeStr,
        text: isHindi ? 'वॉइस अलार्म' : 'Voice Alarm',
        summary: isHindi ? `${timeStr} का अलार्म लगाया गया` : `Alarm set for ${timeStr}`,
      };
    }
  }

  // 12. Timers (English + Hindi + Hinglish)
  if (/\b(clear|cancel|stop|delete)\s+(?:all\s+)?timers?\b|टाइमर\s*(?:हटाओ|बंद करो)/.test(lower)) {
    return { type: 'clear_timers', summary: isHindi ? 'सभी टाइमर हटा दिए गए' : 'Cleared all timers' };
  }
  const timerMatch =
    lower.match(/\b(?:set|start|create)\s+(?:a\s+)?(?:(.+?)\s+)?timer\s+(?:for\s+)?(.+)/) ||
    cleaned.match(/(.+?)\s*(?:ka|का)\s*(?:timer|टाइमर)\s*(?:lagao|start karo|लगाओ|शुरू करो)/i) ||
    lower.match(/\btimer\s+(?:for\s+)?(.+)/);
  if (timerMatch) {
    const durationText = timerMatch[2] ?? timerMatch[1];
    const secs = parseDurationSeconds(durationText);
    if (secs) {
      const label = timerMatch[2] && timerMatch[1] ? timerMatch[1].trim() : isHindi ? 'टाइमर' : 'Timer';
      return {
        type: 'set_timer',
        durationSec: secs,
        text: label,
        summary: isHindi
          ? `${formatDurationLabel(secs)} का टाइमर शुरू हुआ`
          : `${formatDurationLabel(secs)} timer started`,
      };
    }
  }

  // 13. Notes
  const noteMatch = cleaned.match(
    /^(?:take\s+a\s+note|create\s+(?:a\s+)?note|add\s+(?:a\s+)?note|remember\s+(?:to|that)|note:?|नोट\s*लिखो|याद\s*रखना)\s+(.+)$/i
  );
  if (noteMatch) {
    const text = noteMatch[1].trim();
    return {
      type: 'create_note',
      text,
      summary: isHindi ? `नोट सेव हुआ: "${text}"` : `Saved note: "${text}"`,
    };
  }

  // 14. Navigation
  const navMatch = cleaned.match(
    /^(?:navigate\s+to|directions?\s+to|take\s+me\s+to|route\s+to)\s+(.+)$/i
  );
  if (navMatch) {
    const destination = navMatch[1].trim();
    return {
      type: 'navigate_to',
      target: destination,
      summary: `Navigating to ${destination}`,
    };
  }

  // 15. Web search
  const searchMatch = cleaned.match(/^(?:search(?:\s+for|\s+the\s+web\s+for)?|google|look\s+up)\s+(.+)$/i);
  if (searchMatch) {
    const query = searchMatch[1].trim();
    return {
      type: 'web_search',
      target: query,
      summary: `Searching for "${query}"`,
    };
  }

  // 16. Status check (English + Hindi + Hinglish)
  if (
    /\b(battery|status|charge|how much battery|how many unread|phone status)\b|बैटरी|कितनी बैटरी/.test(lower)
  ) {
    return {
      type: 'read_status',
      summary: isHindi ? 'फोन की स्थिति जांची गई' : 'Checked phone status',
    };
  }

  return null;
}

export function parseVoiceCommand(
  rawInput: string,
  contacts: Contact[],
  customCommands: CustomCommand[],
  wakeWord = 'hey vox'
): ParseResult {
  const { cleaned } = stripWakeWord(rawInput, wakeWord);
  const normalized = cleaned.trim().toLowerCase().replace(/[.!?।]+$/, '');

  if (!normalized) {
    return {
      matched: false,
      source: 'unknown',
      actions: [],
      spokenReply: 'I did not hear a command. Try saying "Call Mom" or "मम्मी को कॉल करो".',
    };
  }

  // 1. Exact or substring match against enabled custom commands
  for (const cmd of customCommands) {
    if (!cmd.enabled) continue;
    const phrase = cmd.phrase.trim().toLowerCase();
    if (!phrase) continue;
    if (normalized === phrase || normalized.includes(phrase)) {
      return {
        matched: true,
        source: 'custom',
        actions: cmd.actions,
        spokenReply: cmd.spokenReply || `Running ${cmd.name}.`,
        customCommandId: cmd.id,
      };
    }
  }

  // 2. Deterministic single or chained clauses (Hindi, Hinglish, and English)
  const clauses = splitChainedClauses(cleaned);
  const actions: PhoneAction[] = [];

  for (const clause of clauses) {
    const action = parseSingleClause(clause, contacts);
    if (action) {
      actions.push(action);
    }
  }

  if (actions.length === 0) {
    return {
      matched: false,
      source: 'unknown',
      actions: [],
      spokenReply: '',
    };
  }

  if (clauses.length > 1 && actions.length < clauses.length) {
    return {
      matched: false,
      source: 'unknown',
      actions: [],
      spokenReply: '',
    };
  }

  const reply = actions.map((a) => a.summary).join('. ') + '.';
  return {
    matched: true,
    source: 'local',
    actions,
    spokenReply: reply,
  };
}
