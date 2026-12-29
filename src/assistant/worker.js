// Ranks a question against the library, off the main thread. It receives the entries once, then one question at a
// time. It stores nothing and requests nothing.
import model from './model.generated.js';
import { createEngine } from './engine.js';

let engine = null;

// Only the page that started this worker can post to it, and inside a dedicated worker a message carries no origin
// (an empty string). The checks are a second line: a message from another origin, or one that is not shaped as
// ranker.js sends it, is dropped.
self.onmessage = (event) => {
  if (event.origin && event.origin !== self.location.origin) return;
  const data = event.data;
  if (!data || typeof data !== 'object') return;
  if (data.type === 'init') {
    if (Array.isArray(data.entries)) engine = createEngine({ model, entries: data.entries });
    return;
  }
  if (data.type !== 'rank' || typeof data.text !== 'string') return;
  // No engine: an empty reply, so the page falls back to its simple topic search at once.
  self.postMessage({ id: data.id, result: engine ? engine.rank(data.text) : null });
};
