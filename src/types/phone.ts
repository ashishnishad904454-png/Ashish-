export type AppTab = 'console' | 'commands' | 'contacts' | 'setup';
export type PhoneTab = 'controls' | 'phone' | 'messages' | 'clock';

export type ToggleKey =
  | 'wifi'
  | 'bluetooth'
  | 'cellular'
  | 'airplane'
  | 'flashlight'
  | 'dnd'
  | 'batterySaver'
  | 'autoRotate'
  | 'location'
  | 'hotspot';

export type PhoneAppId =
  | 'home'
  | 'phone'
  | 'messages'
  | 'camera'
  | 'maps'
  | 'music'
  | 'clock'
  | 'notes'
  | 'settings'
  | 'calculator'
  | 'browser'
  | 'email';

export interface Contact {
  id: string;
  name: string;
  phone: string;
  relationship: string;
  aliases: string[];
}

export interface CallEntry {
  id: string;
  contactName: string;
  phoneNumber: string;
  direction: 'outgoing' | 'incoming' | 'missed';
  timestamp: string;
  durationSec: number;
}

export interface ActiveCall {
  status: 'incoming' | 'ringing' | 'active';
  contactName: string;
  phoneNumber: string;
  startedAt: number;
  connectedAt: number | null;
  muted: boolean;
  speaker: boolean;
  onHold: boolean;
}

export interface MessageItem {
  id: string;
  contactId: string;
  contactName: string;
  phoneNumber: string;
  direction: 'incoming' | 'outgoing';
  text: string;
  timestamp: string;
  read: boolean;
}

export interface AlarmItem {
  id: string;
  time: string;
  label: string;
  enabled: boolean;
}

export interface TimerItem {
  id: string;
  label: string;
  totalSec: number;
  remainingSec: number;
  running: boolean;
}

export interface NoteItem {
  id: string;
  text: string;
  createdAt: string;
}

export interface MediaState {
  playing: boolean;
  trackTitle: string;
  artist: string;
  trackIndex: number;
}

export interface DeviceState {
  locked: boolean;
  brightness: number;
  volume: number;
  muted: boolean;
  batteryPercent: number;
  activeApp: PhoneAppId;
  activeAppDetail: string;
  toggles: Record<ToggleKey, boolean>;
  lastScreenshotAt: string | null;
}

export interface PhoneState {
  device: DeviceState;
  activeCall: ActiveCall | null;
  callLog: CallEntry[];
  messages: MessageItem[];
  alarms: AlarmItem[];
  timers: TimerItem[];
  notes: NoteItem[];
  media: MediaState;
  contacts: Contact[];
}

export type PhoneActionType =
  | 'call_contact'
  | 'answer_call'
  | 'decline_call'
  | 'end_call'
  | 'set_call_speaker'
  | 'set_call_mute'
  | 'set_call_hold'
  | 'send_message'
  | 'read_messages'
  | 'mark_messages_read'
  | 'set_toggle'
  | 'set_volume'
  | 'adjust_volume'
  | 'set_brightness'
  | 'adjust_brightness'
  | 'set_mute'
  | 'set_lock'
  | 'take_screenshot'
  | 'open_app'
  | 'navigate_to'
  | 'web_search'
  | 'set_alarm'
  | 'toggle_alarm'
  | 'clear_alarms'
  | 'set_timer'
  | 'clear_timers'
  | 'media_control'
  | 'create_note'
  | 'read_status'
  | 'custom_reply';

export interface PhoneAction {
  type: PhoneActionType;
  target?: string;
  phoneNumber?: string;
  value?: string | number | boolean;
  text?: string;
  durationSec?: number;
  summary: string;
}

export interface CustomCommand {
  id: string;
  name: string;
  phrase: string;
  description: string;
  enabled: boolean;
  actions: PhoneAction[];
  spokenReply: string;
}

export type CommandSource = 'local' | 'custom' | 'ai' | 'error';

export interface CommandHistoryEntry {
  id: string;
  transcript: string;
  source: CommandSource;
  spokenReply: string;
  actions: PhoneAction[];
  timestamp: string;
  externalUri?: string;
  externalLabel?: string;
  errorMessage?: string;
}

export type VoiceLanguage = 'hi-IN' | 'en-IN' | 'en-US';

export interface VoiceSettings {
  wakeWord: string;
  wakeWordEnabled: boolean;
  speakResponses: boolean;
  speechRate: number;
  autoOpenDeviceLinks: boolean;
  requireWakeWordInContinuous: boolean;
  voiceLanguage: VoiceLanguage;
  deviceModel: string;
}

export interface ParseResult {
  matched: boolean;
  source: 'local' | 'custom' | 'unknown';
  actions: PhoneAction[];
  spokenReply: string;
  customCommandId?: string;
}

export interface BuiltInCommandExample {
  category: string;
  title: string;
  example: string;
  description: string;
}
