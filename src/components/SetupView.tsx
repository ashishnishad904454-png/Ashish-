import { useState } from 'react';
import { Check, Copy, Smartphone } from 'lucide-react';
import type { VoiceSettings } from '../types/phone';

interface SetupViewProps {
  settings: VoiceSettings;
  onUpdateSettings: (patch: Partial<VoiceSettings>) => void;
  onResetAllData: () => void;
}

export function SetupView({ settings, onUpdateSettings, onResetAllData }: SetupViewProps) {
  const [linkCommand, setLinkCommand] = useState('driving mode');
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [platform, setPlatform] = useState<'android' | 'ios' | 'desktop'>('android');

  const origin = typeof window !== 'undefined' ? window.location.origin : '';
  const generatedDeepLink = `${origin}/?cmd=${encodeURIComponent(linkCommand.trim())}`;
  const instantListenLink = `${origin}/?listen=1`;

  const copyText = (key: string, text: string) => {
    if (navigator.clipboard?.writeText) {
      navigator.clipboard.writeText(text).catch(() => {});
    }
    setCopiedKey(key);
    window.setTimeout(() => setCopiedKey(null), 1800);
  };

  return (
    <div className="space-y-8 max-w-4xl">
      <div className="space-y-1.5">
        <h1 className="text-2xl font-semibold tracking-tight text-[#111827]">
          Hands-free setup
        </h1>
        <p className="text-sm text-[#4B5563]">
          Configure wake-word listening, spoken replies, and phone shortcuts to trigger VoxPilot commands without manually opening the app.
        </p>
      </div>

      {/* Honest platform explanation + instant deep-link guide */}
      <section className="bg-white border border-[#E5E7EB] rounded-2xl p-5 sm:p-6 space-y-5">
        <div className="space-y-2">
          <h2 className="text-base font-semibold text-[#111827] flex items-center gap-2">
            <Smartphone className="w-5 h-5 text-[#1D4ED8] shrink-0" />
            <span>Control your phone without opening the app</span>
          </h2>
          <p className="text-sm text-[#4B5563] leading-relaxed">
            Web browsers pause microphone access when completely closed for privacy. To speak commands from a locked screen or another app, connect VoxPilot's instant command links to your phone's built-in voice trigger below.
          </p>
        </div>

        <div className="flex items-center gap-1 p-1 bg-[#F6F7F9] rounded-lg w-fit" role="tablist" aria-label="Setup platform">
          {(
            [
              { id: 'android', label: 'Android' },
              { id: 'ios', label: 'iPhone (iOS)' },
              { id: 'desktop', label: 'Desktop' },
            ] as const
          ).map((item) => (
            <button
              key={item.id}
              type="button"
              role="tab"
              aria-selected={platform === item.id}
              onClick={() => setPlatform(item.id)}
              className={`px-3.5 py-1.5 text-xs font-medium rounded-md transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                platform === item.id ? 'bg-white text-[#111827] shadow-xs' : 'text-[#6B7280] hover:text-[#111827]'
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>

        {platform === 'android' && (
          <ol className="space-y-3 text-sm text-[#374151] list-decimal list-inside">
            <li>
              <span className="font-medium text-[#111827]">Oppo F33 Pro 5G (ColorOS):</span> Open VoxPilot in Chrome, tap the menu, and select <span className="font-medium text-[#111827]">Add to Home screen</span> so it caches locally and opens fast even on slow internet.
            </li>
            <li>
              Go to <span className="font-medium text-[#111827]">Settings → Apps → Chrome → Permissions → Microphone</span> and choose <span className="font-medium text-[#111827]">Allow only while using the app</span>. Also enable <span className="font-medium text-[#111827]">Battery → Allow background activity</span> for faster wake-up.
            </li>
            <li>
              For bilingual Hindi + English speaking, enable <span className="font-medium text-[#111827]">Hindi (India)</span> and <span className="font-medium text-[#111827]">English (India)</span> in <span className="font-medium text-[#111827]">Settings → Additional settings → Keyboard &amp; input → Google Voice Typing</span>.
            </li>
            <li>
              For hands-free control when the screen is off, turn on <span className="font-medium text-[#111827]">Hey Google / Gemini</span> or add the generated command links below to <span className="font-medium text-[#111827]">MacroDroid / Tasker</span> or ColorOS <span className="font-medium text-[#111827]">Smart Sidebar</span>.
            </li>
          </ol>
        )}

        {platform === 'ios' && (
          <ol className="space-y-3 text-sm text-[#374151] list-decimal list-inside">
            <li>
              Open the <span className="font-medium text-[#111827]">Shortcuts</span> app on your iPhone and create a new shortcut named after your spoken phrase (e.g. "Vox driving mode").
            </li>
            <li>
              Add the action <span className="font-medium text-[#111827]">Open URL</span> and paste any VoxPilot command link generated below.
            </li>
            <li>
              Trigger it hands-free by saying <span className="font-medium text-[#111827]">"Siri, [shortcut name]"</span>, or assign it to your <span className="font-medium text-[#111827]">Action Button</span> or <span className="font-medium text-[#111827]">Back Tap</span>.
            </li>
          </ol>
        )}

        {platform === 'desktop' && (
          <ol className="space-y-3 text-sm text-[#374151] list-decimal list-inside">
            <li>
              Keep VoxPilot open in a pinned browser tab with <span className="font-medium text-[#111827]">Listening</span> active and wake-word mode enabled.
            </li>
            <li>
              Press <span className="font-mono text-xs bg-[#F6F7F9] px-1.5 py-0.5 rounded">Ctrl + Shift + Space</span> (or <span className="font-mono text-xs bg-[#F6F7F9] px-1.5 py-0.5 rounded">Cmd + Shift + Space</span>) anytime inside the tab to toggle the microphone instantly.
            </li>
            <li>
              Bookmark any deep-link URL below to run a saved routine in a single click.
            </li>
          </ol>
        )}

        {/* Deep-Link Generator */}
        <div className="pt-5 border-t border-[#E5E7EB] space-y-4">
          <div className="space-y-1.5">
            <label htmlFor="deeplink-cmd" className="block text-xs font-medium text-[#374151]">
              Generate instant voice command link
            </label>
            <input
              id="deeplink-cmd"
              type="text"
              value={linkCommand}
              onChange={(e) => setLinkCommand(e.target.value)}
              placeholder="e.g. turn on do not disturb"
              className="w-full h-10 px-3 rounded-lg border border-[#D1D5DB] text-sm focus:outline-none focus:ring-2 focus:ring-[#1D4ED8]"
            />
          </div>

          <div className="space-y-2.5">
            <div className="flex items-center justify-between gap-3 p-3 rounded-xl bg-[#F6F7F9]">
              <div className="min-w-0">
                <div className="text-xs text-[#6B7280] mb-0.5">Command shortcut link</div>
                <div className="text-xs font-mono text-[#111827] truncate">{generatedDeepLink}</div>
              </div>
              <button
                type="button"
                onClick={() => copyText('cmd', generatedDeepLink)}
                className="min-h-[36px] px-3 rounded-lg bg-white border border-[#E5E7EB] text-xs font-medium text-[#111827] flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0"
              >
                {copiedKey === 'cmd' ? <Check className="w-3.5 h-3.5 text-[#15803D]" /> : <Copy className="w-3.5 h-3.5" />}
                {copiedKey === 'cmd' ? 'Copied' : 'Copy'}
              </button>
            </div>

            <div className="flex items-center justify-between gap-3 p-3 rounded-xl bg-[#F6F7F9]">
              <div className="min-w-0">
                <div className="text-xs text-[#6B7280] mb-0.5">Auto-listen launch link</div>
                <div className="text-xs font-mono text-[#111827] truncate">{instantListenLink}</div>
              </div>
              <button
                type="button"
                onClick={() => copyText('listen', instantListenLink)}
                className="min-h-[36px] px-3 rounded-lg bg-white border border-[#E5E7EB] text-xs font-medium text-[#111827] flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0"
              >
                {copiedKey === 'listen' ? <Check className="w-3.5 h-3.5 text-[#15803D]" /> : <Copy className="w-3.5 h-3.5" />}
                {copiedKey === 'listen' ? 'Copied' : 'Copy'}
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* Voice & Wake Word Preferences */}
      <section className="bg-white border border-[#E5E7EB] rounded-2xl p-6 space-y-5">
        <h2 className="text-base font-semibold text-[#111827]">Voice & wake-word preferences</h2>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="space-y-1.5">
            <label htmlFor="device-model-input" className="block text-xs font-medium text-[#374151]">
              Mobile phone model
            </label>
            <input
              id="device-model-input"
              type="text"
              value={settings.deviceModel}
              onChange={(e) => onUpdateSettings({ deviceModel: e.target.value })}
              placeholder="Oppo F33 Pro 5G"
              className="w-full h-10 px-3 rounded-lg border border-[#D1D5DB] text-sm focus:outline-none focus:ring-2 focus:ring-[#1D4ED8]"
            />
          </div>

          <div className="space-y-1.5">
            <label htmlFor="voice-lang-select" className="block text-xs font-medium text-[#374151]">
              Voice recognition language
            </label>
            <select
              id="voice-lang-select"
              value={settings.voiceLanguage}
              onChange={(e) =>
                onUpdateSettings({ voiceLanguage: e.target.value as VoiceSettings['voiceLanguage'] })
              }
              className="w-full h-10 px-3 rounded-lg border border-[#D1D5DB] bg-white text-sm focus:outline-none focus:ring-2 focus:ring-[#1D4ED8]"
            >
              <option value="en-IN">Hinglish (English + Hindi India)</option>
              <option value="hi-IN">हिन्दी (Hindi India)</option>
              <option value="en-US">English (US)</option>
            </select>
          </div>

          <div className="space-y-1.5">
            <label htmlFor="wake-word-input" className="block text-xs font-medium text-[#374151]">
              Wake phrase
            </label>
            <input
              id="wake-word-input"
              type="text"
              value={settings.wakeWord}
              onChange={(e) => onUpdateSettings({ wakeWord: e.target.value })}
              className="w-full h-10 px-3 rounded-lg border border-[#D1D5DB] text-sm focus:outline-none focus:ring-2 focus:ring-[#1D4ED8]"
            />
          </div>

          <div className="space-y-1.5">
            <label htmlFor="speech-rate" className="block text-xs font-medium text-[#374151]">
              Reply speaking speed · <span className="font-mono tabular-nums">{settings.speechRate.toFixed(1)}x</span>
            </label>
            <input
              id="speech-rate"
              type="range"
              min={0.7}
              max={1.5}
              step={0.1}
              value={settings.speechRate}
              onChange={(e) => onUpdateSettings({ speechRate: Number(e.target.value) })}
              className="w-full accent-[#1D4ED8] mt-2.5 cursor-pointer"
            />
          </div>
        </div>

        <div className="divide-y divide-[#E5E7EB] pt-1">
          <label className="py-3 flex items-center justify-between gap-4 cursor-pointer">
            <div>
              <div className="text-sm font-medium text-[#111827]">Require wake phrase during continuous listening</div>
              <div className="text-xs text-[#6B7280]">
                Prevents background conversations from triggering phone commands accidentally.
              </div>
            </div>
            <input
              type="checkbox"
              checked={settings.requireWakeWordInContinuous}
              onChange={(e) => onUpdateSettings({ requireWakeWordInContinuous: e.target.checked })}
              className="w-4 h-4 accent-[#1D4ED8] shrink-0"
            />
          </label>

          <label className="py-3 flex items-center justify-between gap-4 cursor-pointer">
            <div>
              <div className="text-sm font-medium text-[#111827]">Speak confirmations aloud</div>
              <div className="text-xs text-[#6B7280]">
                Reads back calls, messages, unread texts, and setting changes using your device voice.
              </div>
            </div>
            <input
              type="checkbox"
              checked={settings.speakResponses}
              onChange={(e) => onUpdateSettings({ speakResponses: e.target.checked })}
              className="w-4 h-4 accent-[#1D4ED8] shrink-0"
            />
          </label>

          <label className="py-3 flex items-center justify-between gap-4 cursor-pointer">
            <div>
              <div className="text-sm font-medium text-[#111827]">Auto-open phone dialer and SMS links</div>
              <div className="text-xs text-[#6B7280]">
                On mobile phones, immediately launches the native tel: or sms: app after a call or text command.
              </div>
            </div>
            <input
              type="checkbox"
              checked={settings.autoOpenDeviceLinks}
              onChange={(e) => onUpdateSettings({ autoOpenDeviceLinks: e.target.checked })}
              className="w-4 h-4 accent-[#1D4ED8] shrink-0"
            />
          </label>
        </div>

        <div className="pt-4 border-t border-[#E5E7EB] flex items-center justify-between gap-4">
          <p className="text-xs text-[#6B7280]">
            Contacts, custom commands, messages, and settings are stored locally on this device.
          </p>
          <button
            type="button"
            onClick={onResetAllData}
            className="min-h-[38px] px-3.5 rounded-lg border border-[#E5E7EB] text-xs font-medium text-[#B91C1C] hover:bg-red-50 cursor-pointer whitespace-nowrap shrink-0"
          >
            Reset demo data
          </button>
        </div>
      </section>
    </div>
  );
}
