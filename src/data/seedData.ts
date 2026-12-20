import type {
  BuiltInCommandExample,
  Contact,
  CustomCommand,
  PhoneState,
  VoiceSettings,
} from '../types/phone';

export const MUSIC_TRACKS = [
  { title: 'Midnight Transit', artist: 'Kento Sato' },
  { title: 'Harbor Fog', artist: 'Nora Lind' },
  { title: 'Glass Horizon', artist: 'Devon Park' },
  { title: 'Sunday Paper', artist: 'Amara Okafor' },
];

export const INITIAL_CONTACTS: Contact[] = [
  {
    id: 'c-mom',
    name: 'Mom',
    phone: '+1 555 201 4412',
    relationship: 'Family',
    aliases: ['mother', 'ma', 'mommy', 'mummy', 'maa', 'मम्मी', 'माँ', 'मां'],
  },
  {
    id: 'c-priya',
    name: 'Priya Nair',
    phone: '+1 555 390 8821',
    relationship: 'Partner',
    aliases: ['priya', 'partner', 'प्रिया'],
  },
  {
    id: 'c-rahul',
    name: 'Rahul Verma',
    phone: '+1 555 612 3309',
    relationship: 'Work',
    aliases: ['rahul', 'boss', 'manager', 'राहुल', 'बॉस'],
  },
  {
    id: 'c-alex',
    name: 'Alex Chen',
    phone: '+1 555 774 1094',
    relationship: 'Friend',
    aliases: ['alex', 'best friend', 'अलेक्स'],
  },
  {
    id: 'c-home',
    name: 'Home Landline',
    phone: '+1 555 100 2200',
    relationship: 'Home',
    aliases: ['home', 'house', 'dad', 'papa', 'ghar', 'पापा', 'घर'],
  },
];

export const INITIAL_CUSTOM_COMMANDS: CustomCommand[] = [
  {
    id: 'cmd-driving',
    name: 'Driving Mode',
    phrase: 'driving mode',
    description: 'Connect Bluetooth, silence distractions, boost volume, and open Maps.',
    enabled: true,
    actions: [
      { type: 'set_toggle', target: 'bluetooth', value: true, summary: 'Bluetooth on' },
      { type: 'set_toggle', target: 'dnd', value: true, summary: 'Do Not Disturb on' },
      { type: 'set_volume', value: 80, summary: 'Volume set to 80%' },
      { type: 'open_app', target: 'maps', summary: 'Opened Maps' },
    ],
    spokenReply: 'Driving mode ready. Bluetooth and Do Not Disturb are on, volume at 80%, and Maps is open.',
  },
  {
    id: 'cmd-sleep',
    name: 'Good Night',
    phrase: 'good night',
    description: 'Dim screen, turn off flashlight, silence notifications, and set 7:00 AM alarm.',
    enabled: true,
    actions: [
      { type: 'set_toggle', target: 'dnd', value: true, summary: 'Do Not Disturb on' },
      { type: 'set_toggle', target: 'flashlight', value: false, summary: 'Flashlight off' },
      { type: 'set_brightness', value: 12, summary: 'Brightness set to 12%' },
      { type: 'set_alarm', target: '07:00', text: 'Wake up', summary: 'Alarm set for 07:00' },
    ],
    spokenReply: 'Good night. Do Not Disturb is on, brightness dimmed to 12%, and your 7:00 AM alarm is set.',
  },
  {
    id: 'cmd-focus',
    name: 'Deep Focus',
    phrase: 'focus mode',
    description: 'Mute ringer, enable Do Not Disturb, and start a 25-minute timer.',
    enabled: true,
    actions: [
      { type: 'set_toggle', target: 'dnd', value: true, summary: 'Do Not Disturb on' },
      { type: 'set_mute', value: true, summary: 'Phone muted' },
      { type: 'set_timer', durationSec: 1500, text: 'Focus session', summary: '25-minute timer started' },
    ],
    spokenReply: 'Focus mode enabled. Notifications are silenced and a 25-minute timer has started.',
  },
];

export const INITIAL_VOICE_SETTINGS: VoiceSettings = {
  wakeWord: 'hey vox',
  wakeWordEnabled: true,
  speakResponses: true,
  speechRate: 1.0,
  autoOpenDeviceLinks: false,
  requireWakeWordInContinuous: false,
  voiceLanguage: 'en-IN',
  deviceModel: 'Oppo F33 Pro 5G',
};

export function createInitialPhoneState(): PhoneState {
  return {
    device: {
      locked: false,
      brightness: 72,
      volume: 60,
      muted: false,
      batteryPercent: 84,
      activeApp: 'home',
      activeAppDetail: '',
      toggles: {
        wifi: true,
        bluetooth: true,
        cellular: true,
        airplane: false,
        flashlight: false,
        dnd: false,
        batterySaver: false,
        autoRotate: true,
        location: true,
        hotspot: false,
      },
      lastScreenshotAt: null,
    },
    activeCall: null,
    callLog: [
      {
        id: 'call-1',
        contactName: 'Priya Nair',
        phoneNumber: '+1 555 390 8821',
        direction: 'incoming',
        timestamp: '09:12 AM',
        durationSec: 214,
      },
      {
        id: 'call-2',
        contactName: 'Rahul Verma',
        phoneNumber: '+1 555 612 3309',
        direction: 'outgoing',
        timestamp: 'Yesterday',
        durationSec: 95,
      },
    ],
    messages: [
      {
        id: 'msg-1',
        contactId: 'c-mom',
        contactName: 'Mom',
        phoneNumber: '+1 555 201 4412',
        direction: 'incoming',
        text: 'Are you coming over for dinner tonight?',
        timestamp: '09:42 AM',
        read: false,
      },
      {
        id: 'msg-2',
        contactId: 'c-alex',
        contactName: 'Alex Chen',
        phoneNumber: '+1 555 774 1094',
        direction: 'incoming',
        text: 'Sent over the parking spot pin near the cafe.',
        timestamp: '08:55 AM',
        read: false,
      },
      {
        id: 'msg-3',
        contactId: 'c-priya',
        contactName: 'Priya Nair',
        phoneNumber: '+1 555 390 8821',
        direction: 'outgoing',
        text: 'On my way back now, pick up anything?',
        timestamp: 'Yesterday',
        read: true,
      },
    ],
    alarms: [
      {
        id: 'alm-1',
        time: '07:30',
        label: 'Morning run',
        enabled: true,
      },
    ],
    timers: [],
    notes: [
      {
        id: 'note-1',
        text: 'Pick up phone charger cable from desk',
        createdAt: '08:15 AM',
      },
    ],
    media: {
      playing: false,
      trackTitle: MUSIC_TRACKS[0].title,
      artist: MUSIC_TRACKS[0].artist,
      trackIndex: 0,
    },
    contacts: INITIAL_CONTACTS,
  };
}

export const BUILT_IN_COMMANDS: BuiltInCommandExample[] = [
  {
    category: 'Calls',
    title: 'Place a call',
    example: 'Call Mom',
    description: 'Dials a saved contact by name, relationship alias, or raw phone number.',
  },
  {
    category: 'Calls',
    title: 'Answer incoming call',
    example: 'Answer the call',
    description: 'Picks up a ringing incoming call immediately without touching the screen.',
  },
  {
    category: 'Calls',
    title: 'Decline or hang up',
    example: 'Hang up',
    description: 'Ends an active call or declines an incoming call.',
  },
  {
    category: 'Calls',
    title: 'Speakerphone & mute',
    example: 'Put on speaker',
    description: 'Switches active call audio to speaker, mute, or hold.',
  },
  {
    category: 'Messages',
    title: 'Send a text message',
    example: 'Text Alex I am running 5 minutes late',
    description: 'Sends an SMS to any contact and opens a ready sms: launch link.',
  },
  {
    category: 'Messages',
    title: 'Read unread messages',
    example: 'Read my messages',
    description: 'Reads all unread incoming texts aloud via speech synthesis.',
  },
  {
    category: 'Messages',
    title: 'Reply to latest text',
    example: 'Reply to Mom saying yes I will be there',
    description: 'Replies directly to a named contact or the most recent sender.',
  },
  {
    category: 'Device',
    title: 'Toggle radios & tools',
    example: 'Turn on flashlight',
    description: 'Controls Wi-Fi, Bluetooth, Cellular, Airplane Mode, Hotspot, Location, Auto-Rotate, Battery Saver, Flashlight, and Do Not Disturb.',
  },
  {
    category: 'Device',
    title: 'Adjust volume & brightness',
    example: 'Set brightness to 40 percent',
    description: 'Sets exact levels or turns volume and brightness up, down, or muted.',
  },
  {
    category: 'Device',
    title: 'Screenshot & lock',
    example: 'Take a screenshot',
    description: 'Captures a screenshot or locks and unlocks the device screen.',
  },
  {
    category: 'Apps & Media',
    title: 'Open any app',
    example: 'Open Camera',
    description: 'Launches Camera, Maps, Music, Clock, Notes, Phone, Messages, Calculator, Browser, Email, or Settings.',
  },
  {
    category: 'Apps & Media',
    title: 'Music playback',
    example: 'Play music',
    description: 'Starts, pauses, resumes, skips to next track, or jumps to previous track.',
  },
  {
    category: 'Apps & Media',
    title: 'Navigate somewhere',
    example: 'Navigate to Central Station',
    description: 'Opens Maps focused on your spoken destination.',
  },
  {
    category: 'Time & Notes',
    title: 'Set an alarm',
    example: 'Set alarm for 6:30 am',
    description: 'Creates a new enabled alarm in your clock schedule.',
  },
  {
    category: 'Time & Notes',
    title: 'Start a timer',
    example: 'Set timer for 10 minutes',
    description: 'Starts a live countdown timer for seconds, minutes, or hours.',
  },
  {
    category: 'Time & Notes',
    title: 'Save a quick note',
    example: 'Take a note buy milk and bread',
    description: 'Appends a voice note right into your device notes list.',
  },
  {
    category: 'Chaining',
    title: 'Combine multiple actions',
    example: 'Turn off wifi and set brightness to 30%',
    description: 'Chain two or more commands together using "and" or "then".',
  },
  {
    category: 'Hindi / Hinglish',
    title: 'फोन ऐप खोलें और मैसेज भेजें',
    example: 'फोन ऐप खोलो और राहुल को मैसेज भेजो मैं 5 मिनट में आ रहा हूं',
    description: 'Hindi or Hinglish command that opens Phone app and prepares an instant SMS link.',
  },
  {
    category: 'Hindi / Hinglish',
    title: 'कॉल लगाएं (Hindi Call)',
    example: 'मम्मी को कॉल करो',
    description: 'Works offline in Hindi (Devanagari) and Hinglish without waiting for slow internet.',
  },
  {
    category: 'Hindi / Hinglish',
    title: 'Send message in Hinglish',
    example: 'Rahul ko message bhejo main ghar pahunch gaya',
    description: 'Mix Hindi and English naturally in one spoken phrase.',
  },
  {
    category: 'Hindi / Hinglish',
    title: 'टॉर्च / वाइफाई कंट्रोल',
    example: 'टॉर्च चालू करो और वाइफाई बंद करो',
    description: 'Toggle flashlight, Wi-Fi, Bluetooth, DND, hotspot, and brightness in Hindi.',
  },
  {
    category: 'Status',
    title: 'Check phone status',
    example: 'What is my battery level',
    description: 'Reports battery percentage, unread messages, active alarms, and radios.',
  },
];
