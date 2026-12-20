import { useEffect, useState } from 'react';
import {
  AlarmClock,
  BatteryCharging,
  Bluetooth,
  Calculator,
  Camera,
  Flashlight,
  Globe,
  Home,
  Lock,
  Mail,
  MapPin,
  MessageSquare,
  Mic,
  MicOff,
  Moon,
  Music,
  Navigation,
  Pause,
  Phone,
  PhoneCall,
  PhoneIncoming,
  PhoneOff,
  Play,
  RotateCw,
  Settings,
  Signal,
  SkipBack,
  SkipForward,
  StickyNote,
  Sun,
  Timer,
  Volume2,
  VolumeX,
  Wifi,
  Plane,
  Radio,
} from 'lucide-react';
import type { PhoneAction, PhoneAppId, PhoneState, PhoneTab, ToggleKey } from '../types/phone';

interface PhonePreviewProps {
  phoneState: PhoneState;
  phoneTab: PhoneTab;
  deviceModel: string;
  onPhoneTabChange: (tab: PhoneTab) => void;
  onQuickAction: (actions: PhoneAction[], reply?: string) => void;
  onSimulateIncomingCall: () => void;
  onDeleteAlarm: (id: string) => void;
  onToggleAlarm: (id: string) => void;
  onDeleteTimer: (id: string) => void;
}

const TOGGLE_ITEMS: Array<{ key: ToggleKey; label: string; icon: typeof Wifi }> = [
  { key: 'wifi', label: 'Wi-Fi', icon: Wifi },
  { key: 'bluetooth', label: 'Bluetooth', icon: Bluetooth },
  { key: 'cellular', label: 'Mobile Data', icon: Signal },
  { key: 'airplane', label: 'Airplane', icon: Plane },
  { key: 'flashlight', label: 'Flashlight', icon: Flashlight },
  { key: 'dnd', label: 'Do Not Disturb', icon: Moon },
  { key: 'batterySaver', label: 'Battery Saver', icon: BatteryCharging },
  { key: 'autoRotate', label: 'Auto-Rotate', icon: RotateCw },
  { key: 'location', label: 'Location', icon: MapPin },
  { key: 'hotspot', label: 'Hotspot', icon: Radio },
];

const APP_META: Record<PhoneAppId, { label: string; icon: typeof Home }> = {
  home: { label: 'Home', icon: Home },
  phone: { label: 'Phone', icon: Phone },
  messages: { label: 'Messages', icon: MessageSquare },
  camera: { label: 'Camera', icon: Camera },
  maps: { label: 'Maps', icon: Navigation },
  music: { label: 'Music', icon: Music },
  clock: { label: 'Clock', icon: AlarmClock },
  notes: { label: 'Notes', icon: StickyNote },
  settings: { label: 'Settings', icon: Settings },
  calculator: { label: 'Calculator', icon: Calculator },
  browser: { label: 'Browser', icon: Globe },
  email: { label: 'Email', icon: Mail },
};

function formatClockSeconds(total: number): string {
  const safe = Math.max(0, Math.floor(total));
  const h = Math.floor(safe / 3600);
  const m = Math.floor((safe % 3600) / 60);
  const s = safe % 60;
  if (h > 0) {
    return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  }
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

export function PhonePreview({
  phoneState,
  phoneTab,
  deviceModel,
  onPhoneTabChange,
  onQuickAction,
  onSimulateIncomingCall,
  onDeleteAlarm,
  onToggleAlarm,
  onDeleteTimer,
}: PhonePreviewProps) {
  const [callElapsed, setCallElapsed] = useState(0);
  const [dialInput, setDialInput] = useState('');

  useEffect(() => {
    if (!phoneState.activeCall || phoneState.activeCall.status !== 'active' || !phoneState.activeCall.connectedAt) {
      setCallElapsed(0);
      return;
    }
    const update = () => {
      if (phoneState.activeCall?.connectedAt) {
        setCallElapsed(Math.max(0, Math.floor((Date.now() - phoneState.activeCall.connectedAt) / 1000)));
      }
    };
    update();
    const id = window.setInterval(update, 1000);
    return () => window.clearInterval(id);
  }, [phoneState.activeCall]);

  const unreadCount = phoneState.messages.filter((m) => m.direction === 'incoming' && !m.read).length;
  const activeAppInfo = APP_META[phoneState.device.activeApp] ?? APP_META.home;
  const ActiveAppIcon = activeAppInfo.icon;

  return (
    <section
      aria-label="Live Phone Preview"
      className="bg-white border border-[#E5E7EB] rounded-2xl overflow-hidden flex flex-col"
    >
      {/* Simulated phone status header */}
      <div className="bg-[#111827] text-white px-5 py-3 flex items-center justify-between gap-4">
        <div className="flex items-center gap-2.5 min-w-0">
          <ActiveAppIcon className="w-4 h-4 text-slate-300 shrink-0" />
          <span className="text-sm font-medium truncate">
            {phoneState.device.locked ? 'Locked' : activeAppInfo.label}
          </span>
          <span className="text-xs text-slate-400 truncate hidden sm:inline">
            · {!phoneState.device.locked && phoneState.device.activeAppDetail
              ? phoneState.device.activeAppDetail
              : deviceModel || 'Android Phone'}
          </span>
        </div>
        <div className="flex items-center gap-3 text-xs font-mono tabular-nums text-slate-200 shrink-0">
          {phoneState.device.toggles.flashlight && <Flashlight className="w-3.5 h-3.5 text-amber-300" aria-label="Flashlight on" />}
          {phoneState.device.toggles.dnd && <Moon className="w-3.5 h-3.5 text-slate-300" aria-label="Do not disturb on" />}
          {phoneState.device.toggles.wifi && <Wifi className="w-3.5 h-3.5 text-slate-200" aria-label="Wi-Fi on" />}
          <span>{phoneState.device.batteryPercent}%</span>
        </div>
      </div>

      {/* Live call banner when ringing or active */}
      {phoneState.activeCall && (
        <div
          data-testid="active-call-banner"
          className={`px-5 py-4 border-b flex flex-col gap-3 ${
            phoneState.activeCall.status === 'incoming'
              ? 'bg-emerald-50 border-emerald-200'
              : 'bg-slate-900 text-white border-slate-800'
          }`}
        >
          <div className="flex items-center justify-between gap-3">
            <div className="min-w-0">
              <div
                className={`text-xs font-medium ${
                  phoneState.activeCall.status === 'incoming' ? 'text-emerald-800' : 'text-slate-300'
                }`}
              >
                {phoneState.activeCall.status === 'incoming'
                  ? 'Incoming call'
                  : phoneState.activeCall.onHold
                  ? 'On hold'
                  : 'Call in progress'}
                {phoneState.activeCall.status === 'active' && (
                  <span className="font-mono tabular-nums"> · {formatClockSeconds(callElapsed)}</span>
                )}
              </div>
              <div
                className={`text-lg font-semibold truncate ${
                  phoneState.activeCall.status === 'incoming' ? 'text-slate-900' : 'text-white'
                }`}
              >
                {phoneState.activeCall.contactName}
              </div>
              <div
                className={`text-xs font-mono tabular-nums ${
                  phoneState.activeCall.status === 'incoming' ? 'text-slate-600' : 'text-slate-400'
                }`}
              >
                {phoneState.activeCall.phoneNumber}
              </div>
            </div>
            {phoneState.activeCall.status === 'incoming' ? (
              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => onQuickAction([{ type: 'answer_call', summary: 'Answered call' }])}
                  className="min-h-[40px] px-4 py-2 rounded-lg bg-[#15803D] hover:bg-emerald-800 text-white text-sm font-medium flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <PhoneCall className="w-4 h-4" />
                  Answer
                </button>
                <button
                  type="button"
                  onClick={() => onQuickAction([{ type: 'decline_call', summary: 'Declined call' }])}
                  className="min-h-[40px] px-4 py-2 rounded-lg bg-[#B91C1C] hover:bg-red-800 text-white text-sm font-medium flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <PhoneOff className="w-4 h-4" />
                  Decline
                </button>
              </div>
            ) : (
              <div className="flex items-center gap-1.5 shrink-0">
                <button
                  type="button"
                  onClick={() =>
                    onQuickAction([
                      {
                        type: 'set_call_mute',
                        value: !phoneState.activeCall?.muted,
                        summary: phoneState.activeCall?.muted ? 'Mic unmuted' : 'Mic muted',
                      },
                    ])
                  }
                  aria-label={phoneState.activeCall.muted ? 'Unmute call microphone' : 'Mute call microphone'}
                  className={`min-h-[40px] px-3 rounded-lg text-xs font-medium flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0 ${
                    phoneState.activeCall.muted
                      ? 'bg-amber-600 text-white'
                      : 'bg-slate-800 text-slate-200 hover:bg-slate-700'
                  }`}
                >
                  {phoneState.activeCall.muted ? <MicOff className="w-4 h-4" /> : <Mic className="w-4 h-4" />}
                  {phoneState.activeCall.muted ? 'Muted' : 'Mute'}
                </button>
                <button
                  type="button"
                  onClick={() =>
                    onQuickAction([
                      {
                        type: 'set_call_speaker',
                        value: !phoneState.activeCall?.speaker,
                        summary: phoneState.activeCall?.speaker ? 'Speaker off' : 'Speaker on',
                      },
                    ])
                  }
                  aria-label={phoneState.activeCall.speaker ? 'Turn speaker off' : 'Turn speaker on'}
                  className={`min-h-[40px] px-3 rounded-lg text-xs font-medium flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0 ${
                    phoneState.activeCall.speaker
                      ? 'bg-[#1D4ED8] text-white'
                      : 'bg-slate-800 text-slate-200 hover:bg-slate-700'
                  }`}
                >
                  <Volume2 className="w-4 h-4" />
                  Speaker
                </button>
                <button
                  type="button"
                  onClick={() => onQuickAction([{ type: 'end_call', summary: 'Ended call' }])}
                  aria-label="Hang up call"
                  className="min-h-[40px] px-3 rounded-lg bg-[#B91C1C] hover:bg-red-800 text-white text-xs font-medium flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0"
                >
                  <PhoneOff className="w-4 h-4" />
                  End
                </button>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Segmented device panel tabs */}
      <div
        role="tablist"
        aria-label="Phone panels"
        className="grid grid-cols-4 border-b border-[#E5E7EB] bg-[#FAFAFB] px-2 pt-2 gap-1"
      >
        {(
          [
            { id: 'controls', label: 'Controls' },
            { id: 'phone', label: 'Phone' },
            { id: 'messages', label: unreadCount > 0 ? `Texts (${unreadCount})` : 'Texts' },
            { id: 'clock', label: 'Clock' },
          ] as Array<{ id: PhoneTab; label: string }>
        ).map((tab) => {
          const active = phoneTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => onPhoneTabChange(tab.id)}
              className={`min-h-[40px] px-2 py-2 text-xs font-medium rounded-t-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                active
                  ? 'bg-white text-[#1D4ED8] border-t border-x border-[#E5E7EB] -mb-px'
                  : 'text-[#4B5563] hover:text-[#111827]'
              }`}
            >
              {tab.label}
            </button>
          );
        })}
      </div>

      {/* Tab Body */}
      <div className="p-5 flex-1 flex flex-col gap-5">
        {phoneTab === 'controls' && (
          <>
            <div className="grid grid-cols-2 gap-2.5">
              {TOGGLE_ITEMS.map(({ key, label, icon: Icon }) => {
                const isOn = phoneState.device.toggles[key];
                return (
                  <button
                    key={key}
                    type="button"
                    aria-pressed={isOn}
                    onClick={() =>
                      onQuickAction([
                        {
                          type: 'set_toggle',
                          target: key,
                          value: !isOn,
                          summary: `${label} ${!isOn ? 'on' : 'off'}`,
                        },
                      ])
                    }
                    className={`min-h-[48px] px-3.5 py-2.5 rounded-xl border text-left flex items-center justify-between gap-2 transition-colors cursor-pointer ${
                      isOn
                        ? 'bg-[#1D4ED8] border-[#1D4ED8] text-white'
                        : 'bg-white border-[#E5E7EB] text-[#111827] hover:bg-[#F6F7F9]'
                    }`}
                  >
                    <span className="flex items-center gap-2.5 min-w-0">
                      <Icon className="w-4 h-4 shrink-0" />
                      <span className="text-sm font-medium truncate">{label}</span>
                    </span>
                    <span className={`text-xs shrink-0 ${isOn ? 'text-blue-100' : 'text-[#6B7280]'}`}>
                      {isOn ? 'On' : 'Off'}
                    </span>
                  </button>
                );
              })}
            </div>

            {/* Volume & Brightness Sliders */}
            <div className="pt-4 border-t border-[#E5E7EB] space-y-4">
              <div>
                <div className="flex items-center justify-between text-xs mb-1.5">
                  <label htmlFor="volume-slider" className="font-medium text-[#111827] flex items-center gap-1.5">
                    {phoneState.device.muted ? <VolumeX className="w-3.5 h-3.5" /> : <Volume2 className="w-3.5 h-3.5" />}
                    Volume
                  </label>
                  <span className="font-mono tabular-nums text-[#4B5563]">
                    {phoneState.device.muted ? 'Muted' : `${phoneState.device.volume}%`}
                  </span>
                </div>
                <input
                  id="volume-slider"
                  type="range"
                  min={0}
                  max={100}
                  value={phoneState.device.volume}
                  onChange={(e) =>
                    onQuickAction([
                      {
                        type: 'set_volume',
                        value: Number(e.target.value),
                        summary: `Volume set to ${e.target.value}%`,
                      },
                    ])
                  }
                  className="w-full accent-[#1D4ED8] cursor-pointer"
                />
              </div>

              <div>
                <div className="flex items-center justify-between text-xs mb-1.5">
                  <label htmlFor="brightness-slider" className="font-medium text-[#111827] flex items-center gap-1.5">
                    <Sun className="w-3.5 h-3.5" />
                    Brightness
                  </label>
                  <span className="font-mono tabular-nums text-[#4B5563]">
                    {phoneState.device.brightness}%
                  </span>
                </div>
                <input
                  id="brightness-slider"
                  type="range"
                  min={5}
                  max={100}
                  value={phoneState.device.brightness}
                  onChange={(e) =>
                    onQuickAction([
                      {
                        type: 'set_brightness',
                        value: Number(e.target.value),
                        summary: `Brightness set to ${e.target.value}%`,
                      },
                    ])
                  }
                  className="w-full accent-[#1D4ED8] cursor-pointer"
                />
              </div>
            </div>

            {/* Now Playing mini strip */}
            <div className="pt-4 border-t border-[#E5E7EB] flex items-center justify-between gap-3">
              <div className="min-w-0">
                <div className="text-sm font-medium text-[#111827] truncate">
                  {phoneState.media.trackTitle}
                </div>
                <div className="text-xs text-[#6B7280] truncate">
                  {phoneState.media.artist} · {phoneState.media.playing ? 'Playing' : 'Paused'}
                </div>
              </div>
              <div className="flex items-center gap-1 shrink-0">
                <button
                  type="button"
                  aria-label="Previous track"
                  onClick={() => onQuickAction([{ type: 'media_control', target: 'prev', summary: 'Previous track' }])}
                  className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-lg text-[#4B5563] hover:bg-[#F6F7F9] cursor-pointer"
                >
                  <SkipBack className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  aria-label={phoneState.media.playing ? 'Pause music' : 'Play music'}
                  onClick={() =>
                    onQuickAction([
                      {
                        type: 'media_control',
                        target: phoneState.media.playing ? 'pause' : 'play',
                        summary: phoneState.media.playing ? 'Music paused' : 'Playing music',
                      },
                    ])
                  }
                  className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-lg bg-[#111827] text-white hover:bg-slate-800 cursor-pointer"
                >
                  {phoneState.media.playing ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
                </button>
                <button
                  type="button"
                  aria-label="Next track"
                  onClick={() => onQuickAction([{ type: 'media_control', target: 'next', summary: 'Next track' }])}
                  className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-lg text-[#4B5563] hover:bg-[#F6F7F9] cursor-pointer"
                >
                  <SkipForward className="w-4 h-4" />
                </button>
              </div>
            </div>

            {/* Lock & Screenshot row */}
            <div className="pt-3 border-t border-[#E5E7EB] flex items-center justify-between gap-2 text-xs text-[#6B7280]">
              <button
                type="button"
                onClick={() =>
                  onQuickAction([
                    {
                      type: 'set_lock',
                      value: !phoneState.device.locked,
                      summary: phoneState.device.locked ? 'Phone unlocked' : 'Phone locked',
                    },
                  ])
                }
                className="min-h-[38px] px-3 rounded-lg border border-[#E5E7EB] text-[#111827] hover:bg-[#F6F7F9] font-medium flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0"
              >
                <Lock className="w-3.5 h-3.5" />
                {phoneState.device.locked ? 'Unlock' : 'Lock screen'}
              </button>
              <button
                type="button"
                onClick={() => onQuickAction([{ type: 'take_screenshot', summary: 'Screenshot saved' }])}
                className="min-h-[38px] px-3 rounded-lg border border-[#E5E7EB] text-[#111827] hover:bg-[#F6F7F9] font-medium flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0"
              >
                <Camera className="w-3.5 h-3.5" />
                Screenshot
              </button>
            </div>
            {phoneState.device.lastScreenshotAt && (
              <p className="text-xs text-[#6B7280]">
                Last screenshot captured at <span className="font-mono tabular-nums">{phoneState.device.lastScreenshotAt}</span>
              </p>
            )}
          </>
        )}

        {phoneTab === 'phone' && (
          <div className="space-y-4">
            <div className="flex items-center justify-between gap-2">
              <h3 className="text-sm font-semibold text-[#111827]">Quick Dialer</h3>
              <button
                type="button"
                onClick={onSimulateIncomingCall}
                className="min-h-[38px] px-3 rounded-lg border border-[#E5E7EB] hover:bg-[#F6F7F9] text-xs font-medium text-[#111827] flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0"
              >
                <PhoneIncoming className="w-3.5 h-3.5" />
                Incoming Call
              </button>
            </div>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (!dialInput.trim()) return;
                onQuickAction([
                  {
                    type: 'call_contact',
                    target: dialInput.trim(),
                    phoneNumber: dialInput.trim(),
                    summary: `Calling ${dialInput.trim()}`,
                  },
                ]);
                setDialInput('');
              }}
              className="flex gap-2"
            >
              <label htmlFor="dialer-input" className="sr-only">
                Phone number or contact name
              </label>
              <input
                id="dialer-input"
                type="text"
                value={dialInput}
                onChange={(e) => setDialInput(e.target.value)}
                placeholder="Enter number or contact"
                className="flex-1 min-w-0 h-10 px-3 rounded-lg border border-[#D1D5DB] text-sm font-mono tabular-nums focus:outline-none focus:ring-2 focus:ring-[#1D4ED8]"
              />
              <button
                type="submit"
                className="h-10 px-4 rounded-lg bg-[#15803D] hover:bg-emerald-800 text-white text-sm font-medium flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0"
              >
                <Phone className="w-4 h-4" />
                Call
              </button>
            </form>

            <div className="pt-3 border-t border-[#E5E7EB]">
              <h4 className="text-xs font-medium text-[#6B7280] mb-2">Recent calls</h4>
              {phoneState.callLog.length === 0 ? (
                <p className="text-sm text-[#6B7280] py-4">No calls recorded yet.</p>
              ) : (
                <ul className="divide-y divide-[#E5E7EB]">
                  {phoneState.callLog.slice(0, 6).map((entry) => (
                    <li key={entry.id} className="py-2.5 flex items-center justify-between gap-3">
                      <div className="min-w-0">
                        <div className="text-sm font-medium text-[#111827] truncate">
                          {entry.contactName}
                        </div>
                        <div className="text-xs text-[#6B7280] flex items-center gap-1.5 font-mono tabular-nums">
                          <span>{entry.direction}</span>
                          <span aria-hidden="true">·</span>
                          <span>{entry.timestamp}</span>
                          {entry.durationSec > 0 && (
                            <>
                              <span aria-hidden="true">·</span>
                              <span>{formatClockSeconds(entry.durationSec)}</span>
                            </>
                          )}
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() =>
                          onQuickAction([
                            {
                              type: 'call_contact',
                              target: entry.contactName,
                              phoneNumber: entry.phoneNumber,
                              summary: `Calling ${entry.contactName}`,
                            },
                          ])
                        }
                        aria-label={`Call ${entry.contactName}`}
                        className="min-h-[38px] min-w-[38px] flex items-center justify-center rounded-lg text-[#1D4ED8] hover:bg-blue-50 cursor-pointer shrink-0"
                      >
                        <Phone className="w-4 h-4" />
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </div>
        )}

        {phoneTab === 'messages' && (
          <div className="space-y-4">
            <div className="flex items-center justify-between gap-2">
              <h3 className="text-sm font-semibold text-[#111827]">
                Messages · {unreadCount} unread
              </h3>
              {unreadCount > 0 && (
                <button
                  type="button"
                  onClick={() => onQuickAction([{ type: 'mark_messages_read', summary: 'Marked read' }])}
                  className="text-xs font-medium text-[#1D4ED8] hover:underline cursor-pointer whitespace-nowrap shrink-0"
                >
                  Mark all read
                </button>
              )}
            </div>
            {phoneState.messages.length === 0 ? (
              <p className="text-sm text-[#6B7280] py-4">No messages yet.</p>
            ) : (
              <ul className="divide-y divide-[#E5E7EB]">
                {phoneState.messages.slice(0, 7).map((msg) => (
                  <li key={msg.id} className="py-3 space-y-1">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-sm font-medium text-[#111827] truncate">
                        {msg.direction === 'outgoing' ? `To ${msg.contactName}` : msg.contactName}
                        {!msg.read && msg.direction === 'incoming' && (
                          <span className="text-xs font-normal text-[#1D4ED8]"> · Unread</span>
                        )}
                      </span>
                      <span className="text-xs font-mono tabular-nums text-[#6B7280] shrink-0">
                        {msg.timestamp}
                      </span>
                    </div>
                    <p className="text-sm text-[#4B5563] leading-snug">{msg.text}</p>
                  </li>
                ))}
              </ul>
            )}
          </div>
        )}

        {phoneTab === 'clock' && (
          <div className="space-y-5">
            <div>
              <h3 className="text-sm font-semibold text-[#111827] flex items-center gap-2 mb-2.5">
                <Timer className="w-4 h-4 text-[#4B5563]" />
                Active timers
              </h3>
              {phoneState.timers.length === 0 ? (
                <p className="text-xs text-[#6B7280]">
                  Say "Set timer for 10 minutes" to start a countdown.
                </p>
              ) : (
                <ul className="divide-y divide-[#E5E7EB]">
                  {phoneState.timers.map((tmr) => (
                    <li key={tmr.id} className="py-2.5 flex items-center justify-between gap-3">
                      <div>
                        <div className="text-lg font-mono tabular-nums font-medium text-[#111827]">
                          {formatClockSeconds(tmr.remainingSec)}
                        </div>
                        <div className="text-xs text-[#6B7280]">
                          {tmr.label} · {tmr.remainingSec === 0 ? 'Done' : tmr.running ? 'Running' : 'Paused'}
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => onDeleteTimer(tmr.id)}
                        className="text-xs text-[#B91C1C] hover:underline cursor-pointer whitespace-nowrap shrink-0"
                      >
                        Cancel
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </div>

            <div className="pt-4 border-t border-[#E5E7EB]">
              <h3 className="text-sm font-semibold text-[#111827] flex items-center gap-2 mb-2.5">
                <AlarmClock className="w-4 h-4 text-[#4B5563]" />
                Alarms
              </h3>
              {phoneState.alarms.length === 0 ? (
                <p className="text-xs text-[#6B7280]">
                  Say "Set alarm for 7:00 am" to schedule one.
                </p>
              ) : (
                <ul className="divide-y divide-[#E5E7EB]">
                  {phoneState.alarms.map((alm) => (
                    <li key={alm.id} className="py-2.5 flex items-center justify-between gap-3">
                      <div>
                        <div className="text-lg font-mono tabular-nums font-medium text-[#111827]">
                          {alm.time}
                        </div>
                        <div className="text-xs text-[#6B7280]">
                          {alm.label} · {alm.enabled ? 'Enabled' : 'Off'}
                        </div>
                      </div>
                      <div className="flex items-center gap-3 shrink-0">
                        <button
                          type="button"
                          onClick={() => onToggleAlarm(alm.id)}
                          className="text-xs font-medium text-[#1D4ED8] hover:underline cursor-pointer"
                        >
                          {alm.enabled ? 'Turn off' : 'Turn on'}
                        </button>
                        <button
                          type="button"
                          onClick={() => onDeleteAlarm(alm.id)}
                          className="text-xs text-[#6B7280] hover:text-[#B91C1C] cursor-pointer"
                        >
                          Remove
                        </button>
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </div>

            <div className="pt-4 border-t border-[#E5E7EB]">
              <h3 className="text-sm font-semibold text-[#111827] flex items-center gap-2 mb-2">
                <StickyNote className="w-4 h-4 text-[#4B5563]" />
                Voice notes
              </h3>
              {phoneState.notes.length === 0 ? (
                <p className="text-xs text-[#6B7280]">
                  Say "Take a note ..." to capture reminders by voice.
                </p>
              ) : (
                <ul className="space-y-2">
                  {phoneState.notes.slice(0, 4).map((note) => (
                    <li key={note.id} className="text-sm text-[#374151] flex items-baseline justify-between gap-2">
                      <span>{note.text}</span>
                      <span className="text-xs font-mono tabular-nums text-[#6B7280] shrink-0">
                        {note.createdAt}
                      </span>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
