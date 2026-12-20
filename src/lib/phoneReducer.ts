import { MUSIC_TRACKS } from '../data/seedData';
import type { PhoneAction, PhoneAppId, PhoneState, ToggleKey } from '../types/phone';

export interface ExecutionResult {
  nextState: PhoneState;
  spokenReply: string;
  externalUri?: string;
  externalLabel?: string;
}

function nowTimeLabel(): string {
  return new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
}

function clamp(val: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, Math.round(val)));
}

function buildSmsUri(phoneNumber: string, text: string): string | undefined {
  if (!phoneNumber.trim()) return undefined;
  const sanitized = phoneNumber.replace(/[^\d+]/g, '');
  if (!sanitized) return undefined;
  return `sms:${sanitized}?body=${encodeURIComponent(text)}`;
}

function buildTelUri(phoneNumber: string): string | undefined {
  if (!phoneNumber.trim()) return undefined;
  const sanitized = phoneNumber.replace(/[^\d+]/g, '');
  if (!sanitized) return undefined;
  return `tel:${sanitized}`;
}

const TOGGLE_LABELS: Record<ToggleKey, string> = {
  wifi: 'Wi-Fi',
  bluetooth: 'Bluetooth',
  cellular: 'Mobile data',
  airplane: 'Airplane mode',
  flashlight: 'Flashlight',
  dnd: 'Do Not Disturb',
  batterySaver: 'Battery saver',
  autoRotate: 'Auto-rotate',
  location: 'Location',
  hotspot: 'Hotspot',
};

const VALID_APPS = new Set<PhoneAppId>([
  'home',
  'phone',
  'messages',
  'camera',
  'maps',
  'music',
  'clock',
  'notes',
  'settings',
  'calculator',
  'browser',
  'email',
]);

export function executePhoneActions(
  currentState: PhoneState,
  actions: PhoneAction[],
  preferredReply?: string
): ExecutionResult {
  let state: PhoneState = {
    ...currentState,
    device: {
      ...currentState.device,
      toggles: { ...currentState.device.toggles },
    },
    activeCall: currentState.activeCall ? { ...currentState.activeCall } : null,
    callLog: [...currentState.callLog],
    messages: [...currentState.messages],
    alarms: [...currentState.alarms],
    timers: [...currentState.timers],
    notes: [...currentState.notes],
    media: { ...currentState.media },
    contacts: currentState.contacts,
  };

  const replies: string[] = [];
  let externalUri: string | undefined;
  let externalLabel: string | undefined;

  for (const action of actions) {
    switch (action.type) {
      case 'call_contact': {
        const contactName = action.target?.trim() || 'Unknown';
        const phoneNumber = action.phoneNumber?.trim() || '';
        const matched = state.contacts.find(
          (c) => c.name.toLowerCase() === contactName.toLowerCase()
        );
        const resolvedName = matched?.name ?? contactName;
        const resolvedPhone = phoneNumber || matched?.phone || '';

        state.activeCall = {
          status: 'active',
          contactName: resolvedName,
          phoneNumber: resolvedPhone || 'No number saved',
          startedAt: Date.now(),
          connectedAt: Date.now(),
          muted: false,
          speaker: false,
          onHold: false,
        };
        state.device.activeApp = 'phone';
        state.device.activeAppDetail = `On call with ${resolvedName}`;
        state.callLog.unshift({
          id: `call-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
          contactName: resolvedName,
          phoneNumber: resolvedPhone || 'No number saved',
          direction: 'outgoing',
          timestamp: nowTimeLabel(),
          durationSec: 0,
        });
        replies.push(`Calling ${resolvedName}${resolvedPhone ? ` at ${resolvedPhone}` : ''}.`);
        const tel = buildTelUri(resolvedPhone);
        if (tel) {
          externalUri = tel;
          externalLabel = `Dial ${resolvedName} on phone`;
        }
        break;
      }

      case 'answer_call': {
        if (state.activeCall && state.activeCall.status === 'incoming') {
          state.activeCall = {
            ...state.activeCall,
            status: 'active',
            connectedAt: Date.now(),
          };
          state.device.activeApp = 'phone';
          state.device.activeAppDetail = `On call with ${state.activeCall.contactName}`;
          replies.push(`Answered call from ${state.activeCall.contactName}.`);
        } else {
          replies.push('There is no incoming call to answer right now.');
        }
        break;
      }

      case 'decline_call': {
        if (state.activeCall) {
          const name = state.activeCall.contactName;
          const phone = state.activeCall.phoneNumber;
          state.callLog.unshift({
            id: `call-${Date.now()}`,
            contactName: name,
            phoneNumber: phone,
            direction: 'missed',
            timestamp: nowTimeLabel(),
            durationSec: 0,
          });
          state.activeCall = null;
          state.device.activeAppDetail = '';
          replies.push(`Declined call from ${name}.`);
        } else {
          replies.push('There is no call to decline.');
        }
        break;
      }

      case 'end_call': {
        if (state.activeCall) {
          const name = state.activeCall.contactName;
          const durationSec = state.activeCall.connectedAt
            ? Math.max(1, Math.round((Date.now() - state.activeCall.connectedAt) / 1000))
            : 0;
          if (state.callLog.length > 0 && state.callLog[0].contactName === name && state.callLog[0].durationSec === 0) {
            state.callLog[0] = { ...state.callLog[0], durationSec };
          }
          state.activeCall = null;
          state.device.activeAppDetail = '';
          replies.push(`Ended call with ${name}.`);
        } else {
          replies.push('No active call to end.');
        }
        break;
      }

      case 'set_call_speaker': {
        if (state.activeCall) {
          const on = Boolean(action.value);
          state.activeCall.speaker = on;
          replies.push(on ? 'Speakerphone turned on.' : 'Speakerphone turned off.');
        } else {
          replies.push('Start a call first to change speakerphone.');
        }
        break;
      }

      case 'set_call_mute': {
        if (state.activeCall) {
          const muted = Boolean(action.value);
          state.activeCall.muted = muted;
          replies.push(muted ? 'Call microphone muted.' : 'Call microphone unmuted.');
        } else {
          state.device.muted = Boolean(action.value);
          replies.push(state.device.muted ? 'Phone muted.' : 'Phone unmuted.');
        }
        break;
      }

      case 'set_call_hold': {
        if (state.activeCall) {
          const hold = Boolean(action.value);
          state.activeCall.onHold = hold;
          replies.push(hold ? 'Call placed on hold.' : 'Call resumed.');
        } else {
          replies.push('There is no active call to hold.');
        }
        break;
      }

      case 'send_message': {
        const text = (action.text || '').trim();
        let targetName = action.target?.trim() || '';
        let phoneNumber = action.phoneNumber?.trim() || '';
        let contactId = 'unknown';

        if (targetName === 'LATEST') {
          const latestIncoming = state.messages.find((m) => m.direction === 'incoming');
          if (latestIncoming) {
            targetName = latestIncoming.contactName;
            phoneNumber = latestIncoming.phoneNumber;
            contactId = latestIncoming.contactId;
          } else {
            targetName = 'Recent contact';
          }
        } else {
          const found = state.contacts.find(
            (c) =>
              c.name.toLowerCase() === targetName.toLowerCase() ||
              c.aliases.some((a) => a.toLowerCase() === targetName.toLowerCase())
          );
          if (found) {
            targetName = found.name;
            phoneNumber = phoneNumber || found.phone;
            contactId = found.id;
          }
        }

        if (!text) {
          replies.push('Tell me what message you want to send.');
          break;
        }

        state.messages.unshift({
          id: `msg-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
          contactId,
          contactName: targetName || 'Unknown',
          phoneNumber: phoneNumber || 'No number saved',
          direction: 'outgoing',
          text,
          timestamp: nowTimeLabel(),
          read: true,
        });
        state.device.activeApp = 'messages';
        state.device.activeAppDetail = `Sent to ${targetName}`;
        replies.push(`Message sent to ${targetName}: "${text}".`);
        const sms = buildSmsUri(phoneNumber, text);
        if (sms) {
          externalUri = sms;
          externalLabel = `Send SMS to ${targetName}`;
        }
        break;
      }

      case 'read_messages': {
        const unread = state.messages.filter((m) => m.direction === 'incoming' && !m.read);
        state.device.activeApp = 'messages';
        if (unread.length === 0) {
          replies.push('You have no unread messages.');
        } else {
          const spoken = unread
            .slice(0, 3)
            .map((m) => `From ${m.contactName}: ${m.text}`)
            .join(' ');
          replies.push(
            `You have ${unread.length} unread message${unread.length === 1 ? '' : 's'}. ${spoken}`
          );
        }
        break;
      }

      case 'mark_messages_read': {
        state.messages = state.messages.map((m) => ({ ...m, read: true }));
        replies.push('All messages marked as read.');
        break;
      }

      case 'set_toggle': {
        const key = action.target as ToggleKey;
        if (key && key in state.device.toggles) {
          const nextVal =
            action.value === 'toggle' ? !state.device.toggles[key] : Boolean(action.value);
          state.device.toggles[key] = nextVal;
          if (key === 'airplane' && nextVal) {
            state.device.toggles.cellular = false;
            state.device.toggles.wifi = false;
          }
          replies.push(`${TOGGLE_LABELS[key]} turned ${nextVal ? 'on' : 'off'}.`);
        }
        break;
      }

      case 'set_volume': {
        const val = clamp(Number(action.value ?? 50), 0, 100);
        state.device.volume = val;
        state.device.muted = val === 0;
        replies.push(`Volume set to ${val}%.`);
        break;
      }

      case 'adjust_volume': {
        const delta = Number(action.value ?? 10);
        const val = clamp(state.device.volume + delta, 0, 100);
        state.device.volume = val;
        state.device.muted = val === 0;
        replies.push(`Volume ${delta >= 0 ? 'up' : 'down'} to ${val}%.`);
        break;
      }

      case 'set_brightness': {
        const val = clamp(Number(action.value ?? 70), 5, 100);
        state.device.brightness = val;
        replies.push(`Brightness set to ${val}%.`);
        break;
      }

      case 'adjust_brightness': {
        const delta = Number(action.value ?? 10);
        const val = clamp(state.device.brightness + delta, 5, 100);
        state.device.brightness = val;
        replies.push(`Brightness ${delta >= 0 ? 'up' : 'down'} to ${val}%.`);
        break;
      }

      case 'set_mute': {
        const muted = Boolean(action.value);
        state.device.muted = muted;
        replies.push(muted ? 'Phone silenced.' : 'Phone sound restored.');
        break;
      }

      case 'set_lock': {
        const locked = Boolean(action.value);
        state.device.locked = locked;
        replies.push(locked ? 'Phone locked.' : 'Phone unlocked.');
        break;
      }

      case 'take_screenshot': {
        const ts = nowTimeLabel();
        state.device.lastScreenshotAt = ts;
        replies.push(`Screenshot saved at ${ts}.`);
        break;
      }

      case 'open_app': {
        const raw = (action.target || 'home').toLowerCase() as PhoneAppId;
        const appId: PhoneAppId = VALID_APPS.has(raw) ? raw : 'home';
        state.device.locked = false;
        state.device.activeApp = appId;
        state.device.activeAppDetail = '';
        replies.push(`Opened ${appId.charAt(0).toUpperCase() + appId.slice(1)}.`);
        break;
      }

      case 'navigate_to': {
        const dest = action.target?.trim() || 'destination';
        state.device.locked = false;
        state.device.activeApp = 'maps';
        state.device.activeAppDetail = `Route to ${dest}`;
        replies.push(`Opening Maps route to ${dest}.`);
        externalUri = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(dest)}`;
        externalLabel = `Open Maps: ${dest}`;
        break;
      }

      case 'web_search': {
        const q = action.target?.trim() || '';
        state.device.locked = false;
        state.device.activeApp = 'browser';
        state.device.activeAppDetail = `Search: ${q}`;
        replies.push(`Searching for ${q}.`);
        break;
      }

      case 'set_alarm': {
        const time = action.target?.trim() || '07:00';
        state.alarms.unshift({
          id: `alm-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
          time,
          label: action.text?.trim() || 'Voice Alarm',
          enabled: true,
        });
        state.device.activeApp = 'clock';
        replies.push(`Alarm set for ${time}.`);
        break;
      }

      case 'toggle_alarm': {
        const id = action.target;
        state.alarms = state.alarms.map((a) =>
          a.id === id ? { ...a, enabled: !a.enabled } : a
        );
        replies.push('Alarm updated.');
        break;
      }

      case 'clear_alarms': {
        state.alarms = [];
        replies.push('All alarms cleared.');
        break;
      }

      case 'set_timer': {
        const secs = Math.max(1, Math.round(Number(action.durationSec ?? 60)));
        state.timers.unshift({
          id: `tmr-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
          label: action.text?.trim() || 'Timer',
          totalSec: secs,
          remainingSec: secs,
          running: true,
        });
        state.device.activeApp = 'clock';
        replies.push(action.summary || `Timer started for ${secs} seconds.`);
        break;
      }

      case 'clear_timers': {
        state.timers = [];
        replies.push('All timers cleared.');
        break;
      }

      case 'media_control': {
        const cmd = (action.target || 'play').toLowerCase();
        state.device.activeApp = 'music';
        if (cmd === 'play' || cmd === 'resume') {
          state.media.playing = true;
          replies.push(`Playing ${state.media.trackTitle}.`);
        } else if (cmd === 'pause' || cmd === 'stop') {
          state.media.playing = false;
          replies.push('Music paused.');
        } else if (cmd === 'next') {
          const idx = (state.media.trackIndex + 1) % MUSIC_TRACKS.length;
          state.media = {
            playing: true,
            trackIndex: idx,
            trackTitle: MUSIC_TRACKS[idx].title,
            artist: MUSIC_TRACKS[idx].artist,
          };
          replies.push(`Playing next track: ${MUSIC_TRACKS[idx].title}.`);
        } else if (cmd === 'prev') {
          const idx = (state.media.trackIndex - 1 + MUSIC_TRACKS.length) % MUSIC_TRACKS.length;
          state.media = {
            playing: true,
            trackIndex: idx,
            trackTitle: MUSIC_TRACKS[idx].title,
            artist: MUSIC_TRACKS[idx].artist,
          };
          replies.push(`Playing previous track: ${MUSIC_TRACKS[idx].title}.`);
        }
        break;
      }

      case 'create_note': {
        const noteText = (action.text || '').trim();
        if (noteText) {
          state.notes.unshift({
            id: `note-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
            text: noteText,
            createdAt: nowTimeLabel(),
          });
          state.device.activeApp = 'notes';
          replies.push(`Saved note: "${noteText}".`);
        }
        break;
      }

      case 'read_status': {
        const unread = state.messages.filter((m) => m.direction === 'incoming' && !m.read).length;
        const activeAlarms = state.alarms.filter((a) => a.enabled).length;
        replies.push(
          `Battery is at ${state.device.batteryPercent}%. Wi-Fi is ${
            state.device.toggles.wifi ? 'on' : 'off'
          }, Bluetooth is ${state.device.toggles.bluetooth ? 'on' : 'off'}. You have ${unread} unread message${
            unread === 1 ? '' : 's'
          } and ${activeAlarms} active alarm${activeAlarms === 1 ? '' : 's'}.`
        );
        break;
      }

      case 'custom_reply': {
        if (action.text) replies.push(action.text);
        break;
      }
    }
  }

  const spokenReply = preferredReply?.trim() || replies.join(' ') || 'Done.';
  return {
    nextState: state,
    spokenReply,
    externalUri,
    externalLabel,
  };
}
