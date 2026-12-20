import { useState } from 'react';
import { Play, Plus, Search, Trash2, X } from 'lucide-react';
import { BUILT_IN_COMMANDS } from '../data/seedData';
import type { CustomCommand, PhoneAction, ToggleKey } from '../types/phone';

interface CommandsViewProps {
  customCommands: CustomCommand[];
  onAddCommand: (cmd: Omit<CustomCommand, 'id'>) => void;
  onToggleCommand: (id: string) => void;
  onDeleteCommand: (id: string) => void;
  onRunCommand: (phrase: string) => void;
}

type BuilderStepKind =
  | 'toggle_on'
  | 'toggle_off'
  | 'brightness'
  | 'volume'
  | 'mute'
  | 'open_app'
  | 'alarm'
  | 'timer'
  | 'call'
  | 'sms';

interface BuilderStep {
  kind: BuilderStepKind;
  target: string;
  value: string;
  text: string;
}

const TOGGLE_OPTIONS: Array<{ value: ToggleKey; label: string }> = [
  { value: 'wifi', label: 'Wi-Fi' },
  { value: 'bluetooth', label: 'Bluetooth' },
  { value: 'cellular', label: 'Mobile Data' },
  { value: 'airplane', label: 'Airplane Mode' },
  { value: 'flashlight', label: 'Flashlight' },
  { value: 'dnd', label: 'Do Not Disturb' },
  { value: 'batterySaver', label: 'Battery Saver' },
  { value: 'location', label: 'Location' },
  { value: 'hotspot', label: 'Hotspot' },
];

const APP_OPTIONS = [
  'maps',
  'camera',
  'music',
  'phone',
  'messages',
  'clock',
  'notes',
  'settings',
  'calculator',
  'browser',
  'email',
];

function stepToAction(step: BuilderStep): PhoneAction {
  switch (step.kind) {
    case 'toggle_on': {
      const label = TOGGLE_OPTIONS.find((t) => t.value === step.target)?.label ?? step.target;
      return { type: 'set_toggle', target: step.target, value: true, summary: `${label} on` };
    }
    case 'toggle_off': {
      const label = TOGGLE_OPTIONS.find((t) => t.value === step.target)?.label ?? step.target;
      return { type: 'set_toggle', target: step.target, value: false, summary: `${label} off` };
    }
    case 'brightness': {
      const num = Math.max(5, Math.min(100, Number(step.value) || 50));
      return { type: 'set_brightness', value: num, summary: `Brightness ${num}%` };
    }
    case 'volume': {
      const num = Math.max(0, Math.min(100, Number(step.value) || 50));
      return { type: 'set_volume', value: num, summary: `Volume ${num}%` };
    }
    case 'mute':
      return { type: 'set_mute', value: true, summary: 'Mute phone' };
    case 'open_app':
      return {
        type: 'open_app',
        target: step.target || 'maps',
        summary: `Open ${(step.target || 'maps').charAt(0).toUpperCase() + (step.target || 'maps').slice(1)}`,
      };
    case 'alarm':
      return {
        type: 'set_alarm',
        target: step.value || '07:00',
        text: step.text || 'Routine Alarm',
        summary: `Alarm at ${step.value || '07:00'}`,
      };
    case 'timer': {
      const mins = Math.max(1, Number(step.value) || 10);
      return {
        type: 'set_timer',
        durationSec: mins * 60,
        text: step.text || 'Routine Timer',
        summary: `${mins} min timer`,
      };
    }
    case 'call':
      return {
        type: 'call_contact',
        target: step.target || 'Mom',
        summary: `Call ${step.target || 'Mom'}`,
      };
    case 'sms':
      return {
        type: 'send_message',
        target: step.target || 'Mom',
        text: step.text || 'On my way',
        summary: `Text ${step.target || 'Mom'}`,
      };
  }
}

export function CommandsView({
  customCommands,
  onAddCommand,
  onToggleCommand,
  onDeleteCommand,
  onRunCommand,
}: CommandsViewProps) {
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('All');
  const [showBuilder, setShowBuilder] = useState(false);

  const [name, setName] = useState('');
  const [phrase, setPhrase] = useState('');
  const [description, setDescription] = useState('');
  const [spokenReply, setSpokenReply] = useState('');
  const [steps, setSteps] = useState<BuilderStep[]>([
    { kind: 'toggle_on', target: 'dnd', value: '', text: '' },
  ]);
  const [formError, setFormError] = useState('');

  const categories = ['All', ...Array.from(new Set(BUILT_IN_COMMANDS.map((c) => c.category)))];

  const filteredBuiltIn = BUILT_IN_COMMANDS.filter((item) => {
    const matchesCat = category === 'All' || item.category === category;
    const q = search.trim().toLowerCase();
    const matchesQ =
      !q ||
      item.title.toLowerCase().includes(q) ||
      item.example.toLowerCase().includes(q) ||
      item.description.toLowerCase().includes(q);
    return matchesCat && matchesQ;
  });

  const handleAddStep = () => {
    setSteps((prev) => [...prev, { kind: 'brightness', target: '', value: '40', text: '' }]);
  };

  const handleUpdateStep = (idx: number, patch: Partial<BuilderStep>) => {
    setSteps((prev) =>
      prev.map((step, i) => {
        if (i !== idx) return step;
        const next = { ...step, ...patch };
        if (patch.kind) {
          if (patch.kind === 'toggle_on' || patch.kind === 'toggle_off') next.target = 'dnd';
          else if (patch.kind === 'brightness') next.value = '20';
          else if (patch.kind === 'volume') next.value = '70';
          else if (patch.kind === 'open_app') next.target = 'maps';
          else if (patch.kind === 'alarm') next.value = '07:00';
          else if (patch.kind === 'timer') next.value = '15';
          else if (patch.kind === 'call' || patch.kind === 'sms') next.target = 'Mom';
        }
        return next;
      })
    );
  };

  const handleSaveCommand = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !phrase.trim()) {
      setFormError('Enter both a routine name and a spoken trigger phrase.');
      return;
    }
    if (steps.length === 0) {
      setFormError('Add at least one phone action.');
      return;
    }
    const actions = steps.map(stepToAction);
    onAddCommand({
      name: name.trim(),
      phrase: phrase.trim().toLowerCase(),
      description: description.trim() || actions.map((a) => a.summary).join(', '),
      enabled: true,
      actions,
      spokenReply:
        spokenReply.trim() ||
        `Running ${name.trim()}. ${actions.map((a) => a.summary).join('. ')}.`,
    });
    setName('');
    setPhrase('');
    setDescription('');
    setSpokenReply('');
    setSteps([{ kind: 'toggle_on', target: 'dnd', value: '', text: '' }]);
    setFormError('');
    setShowBuilder(false);
  };

  return (
    <div className="space-y-8">
      {/* Custom Commands Section */}
      <section className="space-y-4">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div className="space-y-1">
            <h1 className="text-2xl font-semibold tracking-tight text-[#111827]">
              Voice commands & routines
            </h1>
            <p className="text-sm text-[#4B5563]">
              Use any built-in phrase or create unlimited custom trigger phrases that run multiple phone actions at once.
            </p>
          </div>
          <button
            type="button"
            onClick={() => setShowBuilder((v) => !v)}
            className="min-h-[42px] px-4 rounded-xl bg-[#1D4ED8] hover:bg-[#1E40AF] text-white text-sm font-medium flex items-center gap-2 cursor-pointer whitespace-nowrap shrink-0"
          >
            {showBuilder ? <X className="w-4 h-4" /> : <Plus className="w-4 h-4" />}
            {showBuilder ? 'Close builder' : 'New custom command'}
          </button>
        </div>

        {/* Builder Form */}
        {showBuilder && (
          <form
            onSubmit={handleSaveCommand}
            className="bg-white border border-[#E5E7EB] rounded-2xl p-6 space-y-5"
          >
            <h2 className="text-base font-semibold text-[#111827]">Create a custom voice command</h2>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <label htmlFor="cmd-name" className="block text-xs font-medium text-[#374151]">
                  Routine name
                </label>
                <input
                  id="cmd-name"
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="e.g. Movie Night"
                  className="w-full h-10 px-3 rounded-lg border border-[#D1D5DB] text-sm focus:outline-none focus:ring-2 focus:ring-[#1D4ED8]"
                />
              </div>
              <div className="space-y-1.5">
                <label htmlFor="cmd-phrase" className="block text-xs font-medium text-[#374151]">
                  Spoken trigger phrase
                </label>
                <input
                  id="cmd-phrase"
                  type="text"
                  value={phrase}
                  onChange={(e) => setPhrase(e.target.value)}
                  placeholder="e.g. movie night"
                  className="w-full h-10 px-3 rounded-lg border border-[#D1D5DB] text-sm focus:outline-none focus:ring-2 focus:ring-[#1D4ED8]"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <label htmlFor="cmd-desc" className="block text-xs font-medium text-[#374151]">
                  Short description (optional)
                </label>
                <input
                  id="cmd-desc"
                  type="text"
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Dim screen and turn on Do Not Disturb"
                  className="w-full h-10 px-3 rounded-lg border border-[#D1D5DB] text-sm focus:outline-none focus:ring-2 focus:ring-[#1D4ED8]"
                />
              </div>
              <div className="space-y-1.5">
                <label htmlFor="cmd-reply" className="block text-xs font-medium text-[#374151]">
                  Spoken confirmation (optional)
                </label>
                <input
                  id="cmd-reply"
                  type="text"
                  value={spokenReply}
                  onChange={(e) => setSpokenReply(e.target.value)}
                  placeholder="Enjoy your movie."
                  className="w-full h-10 px-3 rounded-lg border border-[#D1D5DB] text-sm focus:outline-none focus:ring-2 focus:ring-[#1D4ED8]"
                />
              </div>
            </div>

            {/* Action Steps */}
            <div className="space-y-3 pt-2 border-t border-[#E5E7EB]">
              <div className="flex items-center justify-between">
                <h3 className="text-xs font-medium text-[#374151]">Phone actions to run</h3>
                <button
                  type="button"
                  onClick={handleAddStep}
                  className="text-xs font-medium text-[#1D4ED8] hover:underline flex items-center gap-1 cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  Add action
                </button>
              </div>

              {steps.map((step, idx) => (
                <div key={idx} className="flex flex-wrap items-center gap-2.5">
                  <label className="sr-only" htmlFor={`step-kind-${idx}`}>
                    Action type {idx + 1}
                  </label>
                  <select
                    id={`step-kind-${idx}`}
                    value={step.kind}
                    onChange={(e) => handleUpdateStep(idx, { kind: e.target.value as BuilderStepKind })}
                    className="h-10 px-3 rounded-lg border border-[#D1D5DB] bg-white text-sm focus:outline-none focus:ring-2 focus:ring-[#1D4ED8]"
                  >
                    <option value="toggle_on">Turn ON setting</option>
                    <option value="toggle_off">Turn OFF setting</option>
                    <option value="brightness">Set brightness (%)</option>
                    <option value="volume">Set volume (%)</option>
                    <option value="mute">Mute phone</option>
                    <option value="open_app">Open app</option>
                    <option value="alarm">Set alarm</option>
                    <option value="timer">Start timer (mins)</option>
                    <option value="call">Call contact</option>
                    <option value="sms">Send message</option>
                  </select>

                  {(step.kind === 'toggle_on' || step.kind === 'toggle_off') && (
                    <select
                      aria-label={`Setting for action ${idx + 1}`}
                      value={step.target}
                      onChange={(e) => handleUpdateStep(idx, { target: e.target.value })}
                      className="h-10 px-3 rounded-lg border border-[#D1D5DB] bg-white text-sm focus:outline-none focus:ring-2 focus:ring-[#1D4ED8]"
                    >
                      {TOGGLE_OPTIONS.map((t) => (
                        <option key={t.value} value={t.value}>
                          {t.label}
                        </option>
                      ))}
                    </select>
                  )}

                  {step.kind === 'open_app' && (
                    <select
                      aria-label={`App for action ${idx + 1}`}
                      value={step.target}
                      onChange={(e) => handleUpdateStep(idx, { target: e.target.value })}
                      className="h-10 px-3 rounded-lg border border-[#D1D5DB] bg-white text-sm capitalize focus:outline-none focus:ring-2 focus:ring-[#1D4ED8]"
                    >
                      {APP_OPTIONS.map((app) => (
                        <option key={app} value={app}>
                          {app}
                        </option>
                      ))}
                    </select>
                  )}

                  {(step.kind === 'brightness' || step.kind === 'volume' || step.kind === 'timer') && (
                    <input
                      type="number"
                      aria-label={`Value for action ${idx + 1}`}
                      value={step.value}
                      onChange={(e) => handleUpdateStep(idx, { value: e.target.value })}
                      min={step.kind === 'brightness' ? 5 : 0}
                      max={step.kind === 'timer' ? 720 : 100}
                      className="w-24 h-10 px-3 rounded-lg border border-[#D1D5DB] text-sm font-mono tabular-nums focus:outline-none focus:ring-2 focus:ring-[#1D4ED8]"
                    />
                  )}

                  {step.kind === 'alarm' && (
                    <input
                      type="time"
                      aria-label={`Alarm time for action ${idx + 1}`}
                      value={step.value || '07:00'}
                      onChange={(e) => handleUpdateStep(idx, { value: e.target.value })}
                      className="h-10 px-3 rounded-lg border border-[#D1D5DB] text-sm font-mono tabular-nums focus:outline-none focus:ring-2 focus:ring-[#1D4ED8]"
                    />
                  )}

                  {(step.kind === 'call' || step.kind === 'sms') && (
                    <input
                      type="text"
                      aria-label={`Contact for action ${idx + 1}`}
                      value={step.target}
                      onChange={(e) => handleUpdateStep(idx, { target: e.target.value })}
                      placeholder="Contact name"
                      className="h-10 px-3 rounded-lg border border-[#D1D5DB] text-sm focus:outline-none focus:ring-2 focus:ring-[#1D4ED8]"
                    />
                  )}

                  {step.kind === 'sms' && (
                    <input
                      type="text"
                      aria-label={`Message text for action ${idx + 1}`}
                      value={step.text}
                      onChange={(e) => handleUpdateStep(idx, { text: e.target.value })}
                      placeholder="Message text"
                      className="flex-1 min-w-[160px] h-10 px-3 rounded-lg border border-[#D1D5DB] text-sm focus:outline-none focus:ring-2 focus:ring-[#1D4ED8]"
                    />
                  )}

                  {steps.length > 1 && (
                    <button
                      type="button"
                      onClick={() => setSteps((prev) => prev.filter((_, i) => i !== idx))}
                      aria-label={`Remove action ${idx + 1}`}
                      className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-lg text-[#6B7280] hover:text-[#B91C1C] cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  )}
                </div>
              ))}
            </div>

            {formError && <p className="text-sm text-[#B91C1C]">{formError}</p>}

            <div className="flex items-center justify-end gap-3 pt-2">
              <button
                type="button"
                onClick={() => setShowBuilder(false)}
                className="min-h-[40px] px-4 rounded-lg border border-[#E5E7EB] text-sm font-medium text-[#374151] hover:bg-[#F6F7F9] cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="min-h-[40px] px-5 rounded-lg bg-[#111827] hover:bg-slate-800 text-white text-sm font-medium cursor-pointer"
              >
                Save command
              </button>
            </div>
          </form>
        )}

        {/* Saved Custom Commands */}
        <div className="bg-white border border-[#E5E7EB] rounded-2xl divide-y divide-[#E5E7EB]">
          {customCommands.length === 0 ? (
            <div className="p-8 text-center text-sm text-[#6B7280]">
              No custom commands yet. Click "New custom command" to build your first routine.
            </div>
          ) : (
            customCommands.map((cmd) => (
              <div key={cmd.id} className="p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div className="space-y-1 min-w-0">
                  <div className="flex flex-wrap items-baseline gap-2">
                    <h3 className="text-base font-semibold text-[#111827]">{cmd.name}</h3>
                    <span className="text-xs text-[#6B7280] font-mono">
                      "{cmd.phrase}" · {cmd.enabled ? 'Active' : 'Paused'}
                    </span>
                  </div>
                  <p className="text-sm text-[#4B5563]">{cmd.description}</p>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => onRunCommand(cmd.phrase)}
                    className="min-h-[38px] px-3.5 rounded-lg bg-[#111827] hover:bg-slate-800 text-white text-xs font-medium flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0"
                  >
                    <Play className="w-3.5 h-3.5" />
                    Run
                  </button>
                  <button
                    type="button"
                    onClick={() => onToggleCommand(cmd.id)}
                    className="min-h-[38px] px-3 rounded-lg border border-[#E5E7EB] hover:bg-[#F6F7F9] text-xs font-medium text-[#374151] cursor-pointer whitespace-nowrap shrink-0"
                  >
                    {cmd.enabled ? 'Pause' : 'Enable'}
                  </button>
                  <button
                    type="button"
                    onClick={() => onDeleteCommand(cmd.id)}
                    aria-label={`Delete ${cmd.name}`}
                    className="min-h-[38px] min-w-[38px] flex items-center justify-center rounded-lg text-[#6B7280] hover:text-[#B91C1C] hover:bg-red-50 cursor-pointer shrink-0"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ))
          )}
        </div>
      </section>

      {/* Built-in Command Library */}
      <section className="space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <h2 className="text-lg font-semibold text-[#111827]">Built-in command library</h2>
          <div className="relative w-full sm:w-72">
            <Search className="w-4 h-4 text-[#6B7280] absolute left-3 top-1/2 -translate-y-1/2" aria-hidden="true" />
            <label htmlFor="command-search" className="sr-only">
              Search commands
            </label>
            <input
              id="command-search"
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search commands"
              className="w-full h-10 pl-9 pr-3 rounded-lg border border-[#D1D5DB] bg-white text-sm focus:outline-none focus:ring-2 focus:ring-[#1D4ED8]"
            />
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label="Filter command categories">
          {categories.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setCategory(cat)}
              className={`min-h-[34px] px-3 py-1 rounded-lg text-xs font-medium transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                category === cat
                  ? 'bg-[#111827] text-white'
                  : 'bg-white border border-[#E5E7EB] text-[#4B5563] hover:text-[#111827]'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>

        {filteredBuiltIn.length === 0 ? (
          <div className="bg-white border border-[#E5E7EB] rounded-2xl p-8 text-center text-sm text-[#6B7280]">
            No built-in commands match "{search}". You can still speak it directly on the Console — smart parsing handles open-ended phrasing.
          </div>
        ) : (
          <div className="bg-white border border-[#E5E7EB] rounded-2xl divide-y divide-[#E5E7EB]">
            {filteredBuiltIn.map((item) => (
              <div key={item.title} className="p-4 sm:px-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="space-y-0.5 min-w-0">
                  <div className="text-xs text-[#6B7280]">{item.category}</div>
                  <div className="text-sm font-semibold text-[#111827]">{item.title}</div>
                  <p className="text-xs text-[#4B5563]">{item.description}</p>
                </div>
                <button
                  type="button"
                  onClick={() => onRunCommand(item.example)}
                  className="min-h-[38px] px-3.5 rounded-lg border border-[#E5E7EB] hover:bg-[#F6F7F9] text-xs font-medium text-[#111827] flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0 self-start sm:self-center"
                >
                  <Play className="w-3.5 h-3.5 text-[#1D4ED8]" />
                  Try "{item.example}"
                </button>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
