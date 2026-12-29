// The only part of the assistant the page loads up front: one button. Everything else arrives when it is tapped.
// main.js calls syncAssistant() at the end of every render, behind __FLAG_CHAT__.
import './trigger.css';
import { loadChunk } from '../chunk-recovery.js';

const flags = () => ({
  directBooking: typeof __FLAG_BOOKING__ !== 'undefined' && __FLAG_BOOKING__,
  clinicUpdates: typeof __FLAG_UPDATES__ !== 'undefined' && __FLAG_UPDATES__,
});

let button = null;
let panel = null;
let loading = null;

const english = () => document.documentElement.lang === 'en';

async function open() {
  try {
    loading ||= loadChunk('assistant', () => import('./panel.js')).then((m) => { panel = m.createPanel({ flags: flags(), trigger: button }); });
    await loading;
  } catch {
    loading = null;
    button.textContent = english() ? 'Not loaded. Tap to retry' : 'لم يُحمَّل. اضغط للمحاولة';
    return;
  }
  syncAssistant();
  if (panel.isOpen()) panel.close();
  else panel.open();
}

export function syncAssistant() {
  if (!button) {
    button = document.createElement('button');
    button.type = 'button';
    button.className = 'asst-trigger';
    button.setAttribute('data-runtime', ''); // never part of the prerendered HTML
    button.setAttribute('data-assistant', '');
    button.setAttribute('aria-haspopup', 'dialog');
    button.setAttribute('aria-expanded', 'false');
    button.addEventListener('click', open);
    document.body.append(button);
  }
  button.textContent = english() ? 'Website assistant' : 'مساعد الموقع';
  panel?.sync();
}
