// Asks the worker to rank a question. If the worker cannot run or does not reply, the text match alone suggests
// topics on the page: a simpler search, never a confident answer.
import { createEngine } from './engine.js';

const REPLY_TIMEOUT_MS = 8000;

/** `entries` are the live library entries. `startWorker` is replaceable for tests. */
export function createRanker(entries, startWorker = () => new Worker(new URL('./worker.js', import.meta.url), { type: 'module' })) {
  let worker = null;
  let textOnly = null;
  let turn = 0;
  const waiting = new Map();

  const simple = (text) => {
    textOnly ||= createEngine({ model: null, entries });
    return { ...textOnly.rank(text), simple: true };
  };
  const settle = (id, result) => {
    const wait = waiting.get(id);
    if (!wait) return;
    waiting.delete(id);
    clearTimeout(wait.timer);
    wait.resolve(result || simple(wait.text));
  };
  const fail = () => {
    worker?.terminate();
    worker = false; // do not start it again in this visit
    for (const id of [...waiting.keys()]) settle(id, null);
  };

  function start() {
    if (worker !== null) return;
    try {
      worker = startWorker();
      worker.onmessage = ({ data }) => settle(data.id, data.result);
      worker.onerror = (e) => { e.preventDefault?.(); fail(); };
      worker.onmessageerror = fail;
      worker.postMessage({ type: 'init', entries: entries.map(({ id, scope, title, synonyms }) => ({ id, scope, title, synonyms })) });
    } catch {
      worker = false;
    }
  }

  function rank(text) {
    start();
    if (!worker) return Promise.resolve(simple(text));
    return new Promise((resolve) => {
      const id = ++turn;
      waiting.set(id, { text, resolve, timer: setTimeout(() => settle(id, null), REPLY_TIMEOUT_MS) });
      worker.postMessage({ type: 'rank', id, text });
    });
  }

  return { start, rank };
}
