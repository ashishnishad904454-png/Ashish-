import { useState } from 'react';
import {
  ArrowUpRight,
  ExternalLink,
  Mic,
  MicOff,
  PhoneIncoming,
  RotateCcw,
  Send,
  Trash2,
  Volume2,
  VolumeX,
} from 'lucide-react';
import type {
  CommandHistoryEntry,
  CustomCommand,
  VoiceLanguage,
  VoiceSettings,
} from '../types/phone';
import { WaveformCanvas } from './WaveformCanvas';

interface ConsoleViewProps {
  isListening: boolean;
  isProcessing: boolean;
  isSpeaking: boolean;
  isSupported: boolean;
  isOnline: boolean;
  interimTranscript: string;
  micError: string | null;
  audioLevel: number;
  settings: VoiceSettings;
  history: CommandHistoryEntry[];
  customCommands: CustomCommand[];
  onToggleListening: () => void;
  onSubmitCommand: (text: string) => void;
  onToggleSpeakResponses: () => void;
  onLanguageChange: (lang: VoiceLanguage) => void;
  onClearHistory: () => void;
  onSimulateIncomingCall: () => void;
  onOpenSetup: () => void;
}

const SUGGESTED_COMMANDS = [
  'Open phone app',
  'फोन ऐप खोलो',
  'Rahul ko message bhejo main aa raha hoon',
  'मम्मी को कॉल करो',
  'Text Alex I am on my way',
  'टॉर्च चालू करो',
];

export function ConsoleView({
  isListening,
  isProcessing,
  isSpeaking,
  isSupported,
  isOnline,
  interimTranscript,
  micError,
  audioLevel,
  settings,
  history,
  customCommands,
  onToggleListening,
  onSubmitCommand,
  onToggleSpeakResponses,
  onLanguageChange,
  onClearHistory,
  onSimulateIncomingCall,
  onOpenSetup,
}: ConsoleViewProps) {
  const [commandInput, setCommandInput] = useState('');
  const [historyFilter, setHistoryFilter] = useState<'all' | 'local' | 'custom' | 'ai'>('all');

  const latest = history[0] ?? null;

  const filteredHistory = history.filter((item) => {
    if (historyFilter === 'all') return true;
    return item.source === historyFilter;
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = commandInput.trim();
    if (!trimmed) return;
    onSubmitCommand(trimmed);
    setCommandInput('');
  };

  return (
    <div className="space-y-6">
      {/* Main Voice Hub */}
      <section
        aria-label="Voice Command Center"
        className="bg-white border border-[#E5E7EB] rounded-2xl p-5 sm:p-6 space-y-4"
      >
        <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
          <div className="space-y-1 min-w-0">
            <h1 className="text-xl sm:text-2xl font-semibold tracking-tight text-[#111827] text-balance">
              Speak any command to control your phone
            </h1>
            <p className="text-sm text-[#4B5563]">
              {isListening
                ? `Listening continuously${
                    settings.requireWakeWordInContinuous ? ` for "${settings.wakeWord}"` : ''
                  } · Say any call, message, setting, or routine command`
                : isProcessing
                ? 'Understanding your command...'
                : isSpeaking
                ? 'Speaking confirmation aloud...'
                : `Ready · Press Listen or type any command below`}
            </p>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={onToggleSpeakResponses}
              aria-pressed={settings.speakResponses}
              aria-label={settings.speakResponses ? 'Mute spoken replies' : 'Enable spoken replies'}
              className="min-h-[40px] px-3 rounded-lg border border-[#E5E7EB] hover:bg-[#F6F7F9] text-xs font-medium text-[#111827] flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0"
            >
              {settings.speakResponses ? <Volume2 className="w-4 h-4" /> : <VolumeX className="w-4 h-4 text-[#6B7280]" />}
              {settings.speakResponses ? 'Voice on' : 'Voice muted'}
            </button>
            <button
              type="button"
              onClick={onSimulateIncomingCall}
              className="min-h-[40px] px-3 rounded-lg border border-[#E5E7EB] hover:bg-[#F6F7F9] text-xs font-medium text-[#111827] flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0"
            >
              <PhoneIncoming className="w-4 h-4" />
              Test call
            </button>
          </div>
        </div>

        {/* Language selector & offline fast-mode line */}
        <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
          <div className="flex items-center gap-1 p-1 bg-[#F6F7F9] rounded-lg" role="group" aria-label="Voice language">
            {(
              [
                { id: 'en-IN', label: 'Hinglish' },
                { id: 'hi-IN', label: 'हिन्दी' },
                { id: 'en-US', label: 'English' },
              ] as const
            ).map((opt) => (
              <button
                key={opt.id}
                type="button"
                aria-pressed={settings.voiceLanguage === opt.id}
                onClick={() => onLanguageChange(opt.id)}
                className={`min-h-[34px] px-3 py-1 text-xs font-medium rounded-md transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                  settings.voiceLanguage === opt.id
                    ? 'bg-white text-[#1D4ED8] shadow-xs'
                    : 'text-[#4B5563] hover:text-[#111827]'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>

          <span className="text-xs text-[#6B7280]">
            {isOnline
              ? `${settings.deviceModel || 'Phone'} · Fast local commands ready`
              : 'Offline mode · Hindi & English commands run locally'}
          </span>
        </div>

        {/* Live Waveform & Main Mic Trigger */}
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-4 pt-1">
          <button
            type="button"
            onClick={onToggleListening}
            className={`min-h-[56px] px-6 rounded-xl font-medium text-sm flex items-center justify-center gap-2.5 transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
              isListening
                ? 'bg-[#B91C1C] hover:bg-red-800 text-white'
                : 'bg-[#1D4ED8] hover:bg-[#1E40AF] text-white'
            }`}
          >
            {isListening ? <MicOff className="w-5 h-5" /> : <Mic className="w-5 h-5" />}
            {isListening ? 'Stop Listening' : 'Start Listening'}
          </button>

          <div className="flex-1 min-w-0 px-4 py-1 rounded-xl bg-[#F6F7F9] flex items-center">
            <WaveformCanvas
              active={isListening}
              processing={isProcessing}
              speaking={isSpeaking}
              audioLevel={audioLevel}
            />
          </div>
        </div>

        {interimTranscript && (
          <p className="text-sm text-[#1D4ED8] font-medium" aria-live="polite">
            Hearing: "{interimTranscript}"
          </p>
        )}

        {(micError || !isSupported) && (
          <p className="text-sm text-[#B45309]" role="status">
            {micError || 'Live microphone recognition is unavailable in this browser. Type any Hindi or English command below.'}
          </p>
        )}

        {/* Type or paste any command */}
        <form onSubmit={handleSubmit} className="flex gap-2.5">
          <label htmlFor="command-input" className="sr-only">
            Voice command text
          </label>
          <input
            id="command-input"
            type="text"
            value={commandInput}
            onChange={(e) => setCommandInput(e.target.value)}
            placeholder='Speak or type: "फोन ऐप खोलो", "Rahul ko message bhejo", or "Call Mom"'
            className="flex-1 min-w-0 h-12 px-4 rounded-xl border border-[#D1D5DB] bg-white text-sm text-[#111827] placeholder:text-[#6B7280] focus:outline-none focus:ring-2 focus:ring-[#1D4ED8] focus:border-[#1D4ED8]"
          />
          <button
            type="submit"
            disabled={isProcessing || !commandInput.trim()}
            className="h-12 px-5 rounded-xl bg-[#111827] hover:bg-slate-800 disabled:bg-slate-300 text-white text-sm font-medium flex items-center gap-2 cursor-pointer disabled:cursor-not-allowed whitespace-nowrap shrink-0"
          >
            <Send className="w-4 h-4" />
            Run
          </button>
        </form>

        {/* Suggested quick prompts */}
        <div className="flex flex-wrap items-center gap-2 pt-1">
          <span className="text-xs text-[#6B7280] mr-1">Try:</span>
          {SUGGESTED_COMMANDS.map((cmd) => (
            <button
              key={cmd}
              type="button"
              onClick={() => onSubmitCommand(cmd)}
              className="min-h-[34px] px-3 py-1 rounded-lg bg-[#F6F7F9] hover:bg-[#E5E7EB] text-xs font-medium text-[#374151] transition-colors cursor-pointer whitespace-nowrap"
            >
              {cmd}
            </button>
          ))}
        </div>

        {/* Last Execution Response */}
        {latest && (
          <div
            data-testid="latest-command-result"
            className={`pt-4 border-t border-[#E5E7EB] flex flex-col sm:flex-row sm:items-start justify-between gap-3`}
          >
            <div className="space-y-1 min-w-0">
              <div className="text-xs text-[#6B7280] flex flex-wrap items-center gap-1.5">
                <span className={latest.source === 'error' ? 'text-[#B91C1C] font-medium' : 'font-medium text-[#111827]'}>
                  {latest.source === 'error'
                    ? 'Could not complete'
                    : latest.source === 'ai'
                    ? 'Smart command'
                    : latest.source === 'custom'
                    ? 'Custom routine'
                    : 'Direct command'}
                </span>
                <span aria-hidden="true">·</span>
                <span className="font-mono tabular-nums">{latest.timestamp}</span>
              </div>
              <p className={`text-sm font-medium ${latest.source === 'error' ? 'text-[#B91C1C]' : 'text-[#111827]'}`}>
                {latest.errorMessage || latest.spokenReply}
              </p>
              {latest.actions.length > 0 && (
                <p className="text-xs text-[#6B7280]">
                  {latest.actions.map((a) => a.summary).join(' · ')}
                </p>
              )}
            </div>

            {latest.externalUri && (
              <a
                href={latest.externalUri}
                target={latest.externalUri.startsWith('http') ? '_blank' : undefined}
                rel={latest.externalUri.startsWith('http') ? 'noreferrer' : undefined}
                className="min-h-[38px] px-3.5 rounded-lg border border-[#1D4ED8] text-[#1D4ED8] hover:bg-blue-50 text-xs font-medium flex items-center gap-1.5 whitespace-nowrap shrink-0"
              >
                <ExternalLink className="w-3.5 h-3.5" />
                {latest.externalLabel || 'Open on phone'}
              </a>
            )}
          </div>
        )}
      </section>

      {/* Hands-free quick callout */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 px-1">
        <p className="text-sm text-[#4B5563]">
          Want to trigger commands <span className="font-medium text-[#111827]">without opening VoxPilot</span>? Set up Android Assistant, iOS Siri Shortcuts, or deep-link triggers.
        </p>
        <button
          type="button"
          onClick={onOpenSetup}
          className="text-sm font-medium text-[#1D4ED8] hover:underline flex items-center gap-1 cursor-pointer whitespace-nowrap shrink-0 self-start sm:self-auto"
        >
          Hands-free setup
          <ArrowUpRight className="w-4 h-4" />
        </button>
      </div>

      {/* Activity & Command History */}
      <section
        aria-label="Command History"
        className="bg-white border border-[#E5E7EB] rounded-2xl p-6 space-y-4"
      >
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-4">
            <h2 className="text-base font-semibold text-[#111827]">Recent activity</h2>
            <div className="flex items-center gap-1 p-1 bg-[#F6F7F9] rounded-lg" role="group" aria-label="Filter command history">
              {(
                [
                  { id: 'all', label: 'All' },
                  { id: 'local', label: 'Direct' },
                  { id: 'custom', label: 'Custom' },
                  { id: 'ai', label: 'Smart' },
                ] as const
              ).map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setHistoryFilter(item.id)}
                  className={`px-2.5 py-1 text-xs font-medium rounded-md transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                    historyFilter === item.id
                      ? 'bg-white text-[#111827] shadow-xs'
                      : 'text-[#6B7280] hover:text-[#111827]'
                  }`}
                >
                  {item.label}
                </button>
              ))}
            </div>
          </div>

          {history.length > 0 && (
            <button
              type="button"
              onClick={onClearHistory}
              className="text-xs text-[#6B7280] hover:text-[#B91C1C] flex items-center gap-1 cursor-pointer whitespace-nowrap shrink-0"
            >
              <Trash2 className="w-3.5 h-3.5" />
              Clear log
            </button>
          )}
        </div>

        {filteredHistory.length === 0 ? (
          <div className="py-8 text-center space-y-1">
            <p className="text-sm font-medium text-[#111827]">
              {history.length === 0 ? 'No commands run yet' : 'No commands match this filter'}
            </p>
            <p className="text-xs text-[#6B7280]">
              Speak or enter a command above to see actions recorded here.
            </p>
          </div>
        ) : (
          <ul className="divide-y divide-[#E5E7EB]" data-testid="command-history-list">
            {filteredHistory.slice(0, 12).map((entry) => (
              <li key={entry.id} className="py-3 flex items-start justify-between gap-4">
                <div className="min-w-0 space-y-0.5">
                  <div className="text-sm font-medium text-[#111827] break-words">
                    "{entry.transcript}"
                  </div>
                  <div className={`text-xs ${entry.source === 'error' ? 'text-[#B91C1C]' : 'text-[#4B5563]'}`}>
                    {entry.errorMessage || entry.spokenReply}
                  </div>
                  <div className="text-xs text-[#6B7280] font-mono tabular-nums">
                    {entry.timestamp} · {entry.source === 'local' ? 'Direct' : entry.source === 'custom' ? 'Custom' : entry.source === 'ai' ? 'Smart AI' : 'Error'}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => onSubmitCommand(entry.transcript)}
                  aria-label={`Run "${entry.transcript}" again`}
                  className="min-h-[36px] px-2.5 rounded-lg text-xs font-medium text-[#4B5563] hover:text-[#111827] hover:bg-[#F6F7F9] flex items-center gap-1 cursor-pointer whitespace-nowrap shrink-0"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  Replay
                </button>
              </li>
            ))}
          </ul>
        )}

        {/* Quick Custom Routines strip */}
        {customCommands.some((c) => c.enabled) && (
          <div className="pt-4 border-t border-[#E5E7EB] space-y-2.5">
            <h3 className="text-xs font-medium text-[#6B7280]">Custom routines</h3>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
              {customCommands
                .filter((c) => c.enabled)
                .slice(0, 3)
                .map((routine) => (
                  <button
                    key={routine.id}
                    type="button"
                    onClick={() => onSubmitCommand(routine.phrase)}
                    className="p-3.5 rounded-xl border border-[#E5E7EB] hover:bg-[#F6F7F9] text-left transition-colors cursor-pointer"
                  >
                    <div className="text-sm font-medium text-[#111827] truncate">{routine.name}</div>
                    <div className="text-xs text-[#6B7280] mt-0.5 truncate">
                      Say "{routine.phrase}" · {routine.actions.length} steps
                    </div>
                  </button>
                ))}
            </div>
          </div>
        )}
      </section>
    </div>
  );
}
