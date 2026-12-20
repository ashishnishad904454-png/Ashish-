import test from 'node:test';
import assert from 'node:assert/strict';
import {
  INITIAL_CONTACTS,
  INITIAL_CUSTOM_COMMANDS,
  createInitialPhoneState,
} from '../data/seedData';
import { parseVoiceCommand, resolveContact, stripWakeWord } from './commandParser';
import { executePhoneActions } from './phoneReducer';

test('stripWakeWord removes configured wake word cleanly', () => {
  const result = stripWakeWord('Hey Vox, turn on flashlight', 'hey vox');
  assert.equal(result.hadWakeWord, true);
  assert.equal(result.cleaned, 'turn on flashlight');

  const noWake = stripWakeWord('call mom', 'hey vox');
  assert.equal(noWake.hadWakeWord, false);
  assert.equal(noWake.cleaned, 'call mom');
});

test('resolveContact matches name and relationship aliases', () => {
  const byName = resolveContact('Priya', INITIAL_CONTACTS);
  assert.equal(byName?.name, 'Priya Nair');

  const byAlias = resolveContact('my mother', INITIAL_CONTACTS);
  assert.equal(byAlias?.name, 'Mom');

  const byWork = resolveContact('boss', INITIAL_CONTACTS);
  assert.equal(byWork?.name, 'Rahul Verma');
});

test('parseVoiceCommand handles calls and messages with contact lookup', () => {
  const callRes = parseVoiceCommand('Call Mom', INITIAL_CONTACTS, INITIAL_CUSTOM_COMMANDS);
  assert.equal(callRes.matched, true);
  assert.equal(callRes.actions[0].type, 'call_contact');
  assert.equal(callRes.actions[0].phoneNumber, '+1 555 201 4412');

  const smsRes = parseVoiceCommand(
    'Text Alex I am running 5 minutes late',
    INITIAL_CONTACTS,
    INITIAL_CUSTOM_COMMANDS
  );
  assert.equal(smsRes.matched, true);
  assert.equal(smsRes.actions[0].type, 'send_message');
  assert.equal(smsRes.actions[0].target, 'Alex Chen');
  assert.equal(smsRes.actions[0].text, 'I am running 5 minutes late');
});

test('parseVoiceCommand handles chained device actions', () => {
  const res = parseVoiceCommand(
    'Turn off wifi and set brightness to 40%',
    INITIAL_CONTACTS,
    INITIAL_CUSTOM_COMMANDS
  );
  assert.equal(res.matched, true);
  assert.equal(res.actions.length, 2);
  assert.equal(res.actions[0].type, 'set_toggle');
  assert.equal(res.actions[0].target, 'wifi');
  assert.equal(res.actions[0].value, false);
  assert.equal(res.actions[1].type, 'set_brightness');
  assert.equal(res.actions[1].value, 40);
});

test('parseVoiceCommand matches custom user commands first', () => {
  const res = parseVoiceCommand('Hey vox driving mode', INITIAL_CONTACTS, INITIAL_CUSTOM_COMMANDS);
  assert.equal(res.matched, true);
  assert.equal(res.source, 'custom');
  assert.equal(res.customCommandId, 'cmd-driving');
  assert.ok(res.actions.length >= 3);
});

test('parseVoiceCommand parses alarms and timers accurately', () => {
  const alarmRes = parseVoiceCommand(
    'Set alarm for 6:30 pm',
    INITIAL_CONTACTS,
    INITIAL_CUSTOM_COMMANDS
  );
  assert.equal(alarmRes.matched, true);
  assert.equal(alarmRes.actions[0].type, 'set_alarm');
  assert.equal(alarmRes.actions[0].target, '18:30');

  const timerRes = parseVoiceCommand(
    'Set timer for 10 minutes',
    INITIAL_CONTACTS,
    INITIAL_CUSTOM_COMMANDS
  );
  assert.equal(timerRes.matched, true);
  assert.equal(timerRes.actions[0].type, 'set_timer');
  assert.equal(timerRes.actions[0].durationSec, 600);
});

test('parseVoiceCommand marks open-ended sentences as unknown for AI routing', () => {
  const res = parseVoiceCommand(
    'I am about to step into a cinema for two hours so handle my phone',
    INITIAL_CONTACTS,
    INITIAL_CUSTOM_COMMANDS
  );
  assert.equal(res.matched, false);
  assert.equal(res.source, 'unknown');
});

test('executePhoneActions manages incoming call lifecycle and SMS URI generation', () => {
  let state = createInitialPhoneState();
  state.activeCall = {
    status: 'incoming',
    contactName: 'Mom',
    phoneNumber: '+1 555 201 4412',
    startedAt: Date.now(),
    connectedAt: null,
    muted: false,
    speaker: false,
    onHold: false,
  };

  const answered = executePhoneActions(state, [{ type: 'answer_call', summary: 'Answer' }]);
  assert.equal(answered.nextState.activeCall?.status, 'active');
  assert.equal(answered.nextState.device.activeAppDetail, 'On call with Mom');

  const speaker = executePhoneActions(answered.nextState, [
    { type: 'set_call_speaker', value: true, summary: 'Speaker on' },
  ]);
  assert.equal(speaker.nextState.activeCall?.speaker, true);

  const ended = executePhoneActions(speaker.nextState, [{ type: 'end_call', summary: 'End' }]);
  assert.equal(ended.nextState.activeCall, null);

  const sms = executePhoneActions(ended.nextState, [
    {
      type: 'send_message',
      target: 'Alex Chen',
      phoneNumber: '+1 555 774 1094',
      text: 'See you soon',
      summary: 'SMS',
    },
  ]);
  assert.equal(sms.nextState.messages[0].text, 'See you soon');
  assert.ok(sms.externalUri?.startsWith('sms:+15557741094?body='));
});

test('executePhoneActions toggles airplane mode and turns off radios', () => {
  const state = createInitialPhoneState();
  const result = executePhoneActions(state, [
    { type: 'set_toggle', target: 'airplane', value: true, summary: 'Airplane on' },
  ]);
  assert.equal(result.nextState.device.toggles.airplane, true);
  assert.equal(result.nextState.device.toggles.wifi, false);
  assert.equal(result.nextState.device.toggles.cellular, false);
});

test('parseVoiceCommand handles Hindi Devanagari phone, call, message, and toggle commands offline', () => {
  const openPhone = parseVoiceCommand('फोन ऐप खोलो', INITIAL_CONTACTS, INITIAL_CUSTOM_COMMANDS);
  assert.equal(openPhone.matched, true);
  assert.equal(openPhone.source, 'local');
  assert.equal(openPhone.actions[0].type, 'open_app');
  assert.equal(openPhone.actions[0].target, 'phone');

  const callMom = parseVoiceCommand('मम्मी को कॉल करो', INITIAL_CONTACTS, INITIAL_CUSTOM_COMMANDS);
  assert.equal(callMom.matched, true);
  assert.equal(callMom.actions[0].type, 'call_contact');
  assert.equal(callMom.actions[0].target, 'Mom');

  const smsRahul = parseVoiceCommand(
    'राहुल को मैसेज भेजो कि मैं 5 मिनट में आ रहा हूं',
    INITIAL_CONTACTS,
    INITIAL_CUSTOM_COMMANDS
  );
  assert.equal(smsRahul.matched, true);
  assert.equal(smsRahul.actions[0].type, 'send_message');
  assert.equal(smsRahul.actions[0].target, 'Rahul Verma');
  assert.equal(smsRahul.actions[0].text, 'मैं 5 मिनट में आ रहा हूं');

  const chained = parseVoiceCommand(
    'टॉर्च चालू करो और वाइफाई बंद करो',
    INITIAL_CONTACTS,
    INITIAL_CUSTOM_COMMANDS
  );
  assert.equal(chained.matched, true);
  assert.equal(chained.actions.length, 2);
  assert.equal(chained.actions[0].target, 'flashlight');
  assert.equal(chained.actions[0].value, true);
  assert.equal(chained.actions[1].target, 'wifi');
  assert.equal(chained.actions[1].value, false);
});

test('parseVoiceCommand handles Hinglish chained open phone app and send message', () => {
  const res = parseVoiceCommand(
    'phone app kholo aur Rahul ko message bhejo main ghar pahunch gaya',
    INITIAL_CONTACTS,
    INITIAL_CUSTOM_COMMANDS
  );
  assert.equal(res.matched, true);
  assert.equal(res.actions.length, 2);
  assert.equal(res.actions[0].type, 'open_app');
  assert.equal(res.actions[0].target, 'phone');
  assert.equal(res.actions[1].type, 'send_message');
  assert.equal(res.actions[1].target, 'Rahul Verma');
  assert.equal(res.actions[1].text, 'main ghar pahunch gaya');
});

