import { useCallback, useEffect, useRef, useState } from 'react';
import { ListChecks, Mic, MicOff, Settings2, Users } from 'lucide-react';
import {
  INITIAL_CUSTOM_COMMANDS,
  INITIAL_VOICE_SETTINGS,
  createInitialPhoneState,
} from './data/seedData';
import { parseVoiceCommand } from './lib/commandParser';
import { executePhoneActions } from './lib/phoneReducer';
import { useVoiceController } from './hooks/useVoiceController';
import { ConsoleView } from './components/ConsoleView';
import { PhonePreview } from './components/PhonePreview';
import { CommandsView } from './components/CommandsView';
import { ContactsView } from './components/ContactsView';
import { SetupView } from './components/SetupView';
import type {
  AppTab,
  CommandHistoryEntry,
  Contact,
  CustomCommand,
  PhoneAction,
  PhoneState,
  PhoneTab,
  VoiceSettings,
} from './types/phone';

const STORAGE_KEYS = {
  phone: 'voxpilot_phone_v1',
  commands: 'voxpilot_commands_v1',
  history: 'voxpilot_history_v1',
  settings: 'voxpilot_settings_v1',
};

function loadJson<T>(key: string, fallback: T): T {
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function nowTimeLabel(): string {
  return new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
}

export default function App() {
  const [activeTab, setActiveTab] = useState<AppTab>('console');
  const [phoneTab, setPhoneTab] = useState<PhoneTab>('controls');
  const [isProcessing, setIsProcessing] = useState(false);
  const [isOnline, setIsOnline] = useState<boolean>(() =>
    typeof navigator !== 'undefined' ? navigator.onLine : true
  );

  const [phoneState, setPhoneState] = useState<PhoneState>(() =>
    loadJson(STORAGE_KEYS.phone, createInitialPhoneState())
  );
  const [customCommands, setCustomCommands] = useState<CustomCommand[]>(() =>
    loadJson(STORAGE_KEYS.commands, INITIAL_CUSTOM_COMMANDS)
  );
  const [history, setHistory] = useState<CommandHistoryEntry[]>(() =>
    loadJson(STORAGE_KEYS.history, [])
  );
  const [settings, setSettings] = useState<VoiceSettings>(() => ({
    ...INITIAL_VOICE_SETTINGS,
    ...loadJson<Partial<VoiceSettings>>(STORAGE_KEYS.settings, INITIAL_VOICE_SETTINGS),
  }));

  useEffect(() => {
    const onOnline = () => setIsOnline(true);
    const onOffline = () => setIsOnline(false);
    window.addEventListener('online', onOnline);
    window.addEventListener('offline', onOffline);
    return () => {
      window.removeEventListener('online', onOnline);
      window.removeEventListener('offline', onOffline);
    };
  }, []);

  const phoneStateRef = useRef(phoneState);
  phoneStateRef.current = phoneState;

  const customCommandsRef = useRef(customCommands);
  customCommandsRef.current = customCommands;

  const settingsRef = useRef(settings);
  settingsRef.current = settings;

  // Persist to localStorage
  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEYS.phone, JSON.stringify(phoneState));
    } catch {
      // ignore quota errors
    }
  }, [phoneState]);

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEYS.commands, JSON.stringify(customCommands));
    } catch {
      // ignore
    }
  }, [customCommands]);

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEYS.history, JSON.stringify(history.slice(0, 50)));
    } catch {
      // ignore
    }
  }, [history]);

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEYS.settings, JSON.stringify(settings));
    } catch {
      // ignore
    }
  }, [settings]);

  // Countdown timers tick every second
  useEffect(() => {
    const hasRunning = phoneState.timers.some((t) => t.running && t.remainingSec > 0);
    if (!hasRunning) return;
    const id = window.setInterval(() => {
      setPhoneState((prev) => ({
        ...prev,
        timers: prev.timers.map((tmr) => {
          if (!tmr.running || tmr.remainingSec <= 0) return tmr;
          const next = tmr.remainingSec - 1;
          return { ...tmr, remainingSec: next, running: next > 0 };
        }),
      }));
    }, 1000);
    return () => window.clearInterval(id);
  }, [phoneState.timers]);

  const applyAndLogActions = useCallback(
    (
      transcript: string,
      source: 'local' | 'custom' | 'ai',
      actions: PhoneAction[],
      preferredReply?: string,
      speakFn?: (text: string) => void
    ) => {
      const result = executePhoneActions(phoneStateRef.current, actions, preferredReply);
      setPhoneState(result.nextState);

      // Focus relevant phone tab automatically
      if (actions.some((a) => ['call_contact', 'answer_call', 'decline_call', 'end_call', 'set_call_speaker', 'set_call_mute', 'set_call_hold'].includes(a.type))) {
        setPhoneTab('phone');
      } else if (actions.some((a) => ['send_message', 'read_messages', 'mark_messages_read'].includes(a.type))) {
        setPhoneTab('messages');
      } else if (actions.some((a) => ['set_alarm', 'set_timer', 'create_note', 'clear_alarms', 'clear_timers'].includes(a.type))) {
        setPhoneTab('clock');
      } else if (actions.some((a) => ['set_toggle', 'set_volume', 'adjust_volume', 'set_brightness', 'adjust_brightness', 'set_mute', 'set_lock', 'take_screenshot', 'media_control'].includes(a.type))) {
        setPhoneTab('controls');
      }

      const entry: CommandHistoryEntry = {
        id: `hist-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        transcript,
        source,
        spokenReply: result.spokenReply,
        actions,
        timestamp: nowTimeLabel(),
        externalUri: result.externalUri,
        externalLabel: result.externalLabel,
      };
      setHistory((prev) => [entry, ...prev].slice(0, 50));

      if (speakFn) {
        speakFn(result.spokenReply);
      }

      if (
        settingsRef.current.autoOpenDeviceLinks &&
        result.externalUri &&
        (result.externalUri.startsWith('tel:') || result.externalUri.startsWith('sms:'))
      ) {
        window.location.href = result.externalUri;
      }
    },
    []
  );

  const speakRef = useRef<(text: string) => void>(() => {});

  const handleCommand = useCallback(
    async (rawText: string) => {
      const trimmed = rawText.trim();
      if (!trimmed) return;

      const parsed = parseVoiceCommand(
        trimmed,
        phoneStateRef.current.contacts,
        customCommandsRef.current,
        settingsRef.current.wakeWord
      );

      if (parsed.matched && parsed.source !== 'unknown') {
        applyAndLogActions(
          trimmed,
          parsed.source,
          parsed.actions,
          parsed.spokenReply,
          speakRef.current
        );
        return;
      }

      // Open-ended / complex natural-language command -> Server Gemini AI interpreter with fast timeout
      if (typeof navigator !== 'undefined' && !navigator.onLine) {
        const offlineMsg =
          'Offline mode: try direct Hindi or English phrases like "फोन ऐप खोलो", "Rahul ko message bhejo ...", or "Call Mom".';
        setHistory((prev) =>
          [
            {
              id: `hist-${Date.now()}`,
              transcript: trimmed,
              source: 'error' as const,
              spokenReply: '',
              errorMessage: offlineMsg,
              actions: [],
              timestamp: nowTimeLabel(),
            },
            ...prev,
          ].slice(0, 50)
        );
        speakRef.current(offlineMsg);
        return;
      }

      setIsProcessing(true);
      const controller = new AbortController();
      const timeoutId = window.setTimeout(() => controller.abort(), 4500);
      try {
        const res = await fetch('/api/command/parse', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          signal: controller.signal,
          body: JSON.stringify({
            command: trimmed,
            language: settingsRef.current.voiceLanguage,
            deviceModel: settingsRef.current.deviceModel,
            contacts: phoneStateRef.current.contacts,
            deviceSummary: {
              batteryPercent: phoneStateRef.current.device.batteryPercent,
              brightness: phoneStateRef.current.device.brightness,
              volume: phoneStateRef.current.device.volume,
              muted: phoneStateRef.current.device.muted,
              toggles: phoneStateRef.current.device.toggles,
              activeApp: phoneStateRef.current.device.activeApp,
              activeCall: phoneStateRef.current.activeCall?.status ?? 'none',
              unreadMessages: phoneStateRef.current.messages.filter(
                (m) => m.direction === 'incoming' && !m.read
              ).length,
            },
          }),
        });

        const payload = await res.json();
        if (!res.ok) {
          throw new Error(payload?.error || 'Could not interpret that command.');
        }

        const aiActions: PhoneAction[] = Array.isArray(payload.actions) ? payload.actions : [];
        if (aiActions.length === 0) {
          const reply = payload.spokenReply || 'I heard you, but no phone action was needed.';
          setHistory((prev) =>
            [
              {
                id: `hist-${Date.now()}`,
                transcript: trimmed,
                source: 'ai' as const,
                spokenReply: reply,
                actions: [],
                timestamp: nowTimeLabel(),
              },
              ...prev,
            ].slice(0, 50)
          );
          speakRef.current(reply);
          return;
        }

        applyAndLogActions(trimmed, 'ai', aiActions, payload.spokenReply, speakRef.current);
      } catch (err) {
        const isAbort = err instanceof Error && err.name === 'AbortError';
        const message = isAbort
          ? 'Internet is slow right now. Use direct Hindi or English commands for instant offline control.'
          : err instanceof Error
          ? err.message
          : 'Unable to process command right now.';
        setHistory((prev) =>
          [
            {
              id: `hist-${Date.now()}`,
              transcript: trimmed,
              source: 'error' as const,
              spokenReply: '',
              errorMessage: message,
              actions: [],
              timestamp: nowTimeLabel(),
            },
            ...prev,
          ].slice(0, 50)
        );
        speakRef.current(message);
      } finally {
        window.clearTimeout(timeoutId);
        setIsProcessing(false);
      }
    },
    [applyAndLogActions]
  );

  const voice = useVoiceController({
    wakeWord: settings.wakeWord,
    requireWakeWord: settings.requireWakeWordInContinuous,
    speakResponses: settings.speakResponses,
    speechRate: settings.speechRate,
    voiceLanguage: settings.voiceLanguage,
    onCommandTranscript: (transcript) => {
      void handleCommand(transcript);
    },
  });

  speakRef.current = voice.speak;

  // Deep-link execution on load: /?cmd=... or /?listen=1
  const deepLinkRanRef = useRef(false);
  useEffect(() => {
    if (deepLinkRanRef.current) return;
    deepLinkRanRef.current = true;
    const params = new URLSearchParams(window.location.search);
    const cmd = params.get('cmd');
    const listen = params.get('listen');
    if (cmd && cmd.trim()) {
      void handleCommand(cmd.trim());
    }
    if (listen === '1') {
      voice.startListening();
    }
    if (cmd || listen) {
      const cleanUrl = window.location.pathname;
      window.history.replaceState({}, '', cleanUrl);
    }
  }, [handleCommand, voice]);

  // Global keyboard shortcut: Ctrl/Cmd + Shift + Space to toggle mic
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.shiftKey && e.code === 'Space') {
        e.preventDefault();
        voice.toggleListening();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [voice]);

  const handleSimulateIncomingCall = useCallback(() => {
    const caller = phoneStateRef.current.contacts[0] ?? {
      name: 'Mom',
      phone: '+1 555 201 4412',
    };
    setPhoneState((prev) => ({
      ...prev,
      activeCall: {
        status: 'incoming',
        contactName: caller.name,
        phoneNumber: caller.phone,
        startedAt: Date.now(),
        connectedAt: null,
        muted: false,
        speaker: false,
        onHold: false,
      },
      device: {
        ...prev.device,
        activeApp: 'phone',
        activeAppDetail: `Incoming call from ${caller.name}`,
      },
    }));
    setPhoneTab('phone');
    voice.speak(`Incoming call from ${caller.name}. Say answer or decline.`);
  }, [voice]);

  const handleQuickPhoneAction = useCallback(
    (actions: PhoneAction[], reply?: string) => {
      const result = executePhoneActions(phoneStateRef.current, actions, reply);
      setPhoneState(result.nextState);
    },
    []
  );

  const handleRunAndNavigate = useCallback(
    (cmd: string) => {
      setActiveTab('console');
      void handleCommand(cmd);
    },
    [handleCommand]
  );

  const navItems: Array<{ id: AppTab; label: string; icon: typeof Mic }> = [
    { id: 'console', label: 'Console', icon: Mic },
    { id: 'commands', label: 'Commands', icon: ListChecks },
    { id: 'contacts', label: 'Contacts', icon: Users },
    { id: 'setup', label: 'Setup', icon: Settings2 },
  ];

  return (
    <div className="min-h-screen bg-[#F6F7F9] text-[#111827] flex flex-col">
      {/* Desktop & Mobile Top Bar (strict 3-zone contract) */}
      <header className="sticky top-0 z-30 bg-white/95 backdrop-blur-md border-b border-[#E5E7EB]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-14 sm:h-16 flex items-center justify-between gap-8">
          <a
            href="#top"
            onClick={(e) => {
              e.preventDefault();
              setActiveTab('console');
            }}
            className="text-lg font-bold tracking-tight text-[#111827] whitespace-nowrap shrink-0"
            style={{ fontFamily: 'var(--font-display)' }}
          >
            VoxPilot
          </a>

          <nav aria-label="Main navigation" className="hidden md:flex items-center gap-6">
            {navItems.map((item) => {
              const active = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setActiveTab(item.id)}
                  className={`py-1 text-sm font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer border-b-2 ${
                    active
                      ? 'text-[#1D4ED8] border-[#1D4ED8]'
                      : 'text-[#4B5563] border-transparent hover:text-[#111827]'
                  }`}
                >
                  {item.label}
                </button>
              );
            })}
          </nav>

          <button
            type="button"
            onClick={voice.toggleListening}
            className={`min-h-[38px] px-4 rounded-lg text-xs font-medium flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
              voice.isListening
                ? 'bg-[#B91C1C] hover:bg-red-800 text-white'
                : 'bg-[#1D4ED8] hover:bg-[#1E40AF] text-white'
            }`}
          >
            {voice.isListening ? <MicOff className="w-3.5 h-3.5" /> : <Mic className="w-3.5 h-3.5" />}
            {voice.isListening ? 'Stop' : 'Listen'}
          </button>
        </div>
      </header>

      {/* Main Content */}
      <main id="top" className="flex-1 w-full max-w-7xl mx-auto px-4 sm:px-6 py-6 sm:py-8 pb-24 md:pb-10">
        {activeTab === 'console' && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            <div className="lg:col-span-7 min-w-0">
              <ConsoleView
                isListening={voice.isListening}
                isProcessing={isProcessing}
                isSpeaking={voice.isSpeaking}
                isSupported={voice.isSupported}
                isOnline={isOnline}
                interimTranscript={voice.interimTranscript}
                micError={voice.micError}
                audioLevel={voice.audioLevel}
                settings={settings}
                history={history}
                customCommands={customCommands}
                onToggleListening={voice.toggleListening}
                onSubmitCommand={(text) => {
                  void handleCommand(text);
                }}
                onToggleSpeakResponses={() =>
                  setSettings((prev) => ({ ...prev, speakResponses: !prev.speakResponses }))
                }
                onLanguageChange={(lang) =>
                  setSettings((prev) => ({ ...prev, voiceLanguage: lang }))
                }
                onClearHistory={() => setHistory([])}
                onSimulateIncomingCall={handleSimulateIncomingCall}
                onOpenSetup={() => setActiveTab('setup')}
              />
            </div>

            <div className="lg:col-span-5 min-w-0 lg:sticky lg:top-24">
              <PhonePreview
                phoneState={phoneState}
                phoneTab={phoneTab}
                deviceModel={settings.deviceModel}
                onPhoneTabChange={setPhoneTab}
                onQuickAction={handleQuickPhoneAction}
                onSimulateIncomingCall={handleSimulateIncomingCall}
                onToggleAlarm={(id) =>
                  setPhoneState((prev) => ({
                    ...prev,
                    alarms: prev.alarms.map((a) =>
                      a.id === id ? { ...a, enabled: !a.enabled } : a
                    ),
                  }))
                }
                onDeleteAlarm={(id) =>
                  setPhoneState((prev) => ({
                    ...prev,
                    alarms: prev.alarms.filter((a) => a.id !== id),
                  }))
                }
                onDeleteTimer={(id) =>
                  setPhoneState((prev) => ({
                    ...prev,
                    timers: prev.timers.filter((t) => t.id !== id),
                  }))
                }
              />
            </div>
          </div>
        )}

        {activeTab === 'commands' && (
          <CommandsView
            customCommands={customCommands}
            onAddCommand={(cmd) => {
              const newCmd: CustomCommand = {
                ...cmd,
                id: `cmd-${Date.now()}`,
              };
              setCustomCommands((prev) => [newCmd, ...prev]);
            }}
            onToggleCommand={(id) =>
              setCustomCommands((prev) =>
                prev.map((c) => (c.id === id ? { ...c, enabled: !c.enabled } : c))
              )
            }
            onDeleteCommand={(id) =>
              setCustomCommands((prev) => prev.filter((c) => c.id !== id))
            }
            onRunCommand={handleRunAndNavigate}
          />
        )}

        {activeTab === 'contacts' && (
          <ContactsView
            contacts={phoneState.contacts}
            onAddContact={(contact) => {
              const next: Contact = { ...contact, id: `c-${Date.now()}` };
              setPhoneState((prev) => ({
                ...prev,
                contacts: [next, ...prev.contacts],
              }));
            }}
            onDeleteContact={(id) =>
              setPhoneState((prev) => ({
                ...prev,
                contacts: prev.contacts.filter((c) => c.id !== id),
              }))
            }
            onRunCommand={handleRunAndNavigate}
          />
        )}

        {activeTab === 'setup' && (
          <SetupView
            settings={settings}
            onUpdateSettings={(patch) => setSettings((prev) => ({ ...prev, ...patch }))}
            onResetAllData={() => {
              setPhoneState(createInitialPhoneState());
              setCustomCommands(INITIAL_CUSTOM_COMMANDS);
              setHistory([]);
              setSettings(INITIAL_VOICE_SETTINGS);
              setActiveTab('console');
            }}
          />
        )}
      </main>

      {/* Mobile Bottom Navigation Bar (compact 60px so total fixed <= 15% of 844px) */}
      <nav
        aria-label="Mobile navigation"
        className="md:hidden fixed bottom-0 left-0 right-0 z-40 h-[60px] bg-white/95 backdrop-blur-md border-t border-[#E5E7EB] grid grid-cols-4"
      >
        {navItems.map((item) => {
          const Icon = item.icon;
          const active = activeTab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => setActiveTab(item.id)}
              className={`flex flex-col items-center justify-center gap-0.5 cursor-pointer ${
                active ? 'text-[#1D4ED8]' : 'text-[#6B7280]'
              }`}
            >
              <Icon className="w-5 h-5" />
              <span className="text-[11px] font-medium leading-none">{item.label}</span>
            </button>
          );
        })}
      </nav>
    </div>
  );
}
