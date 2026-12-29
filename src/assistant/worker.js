// Ranks a question against the library, off the main thread. It receives the entries once, then one question at a
// time. It stores nothing and requests nothing.
import model from './model.generated.js';
import { createEngine } from './engine.js';

let engine = null;

self.onmessage = ({ data }) => {
  if (data.type === 'init') {
    engine = createEngine({ model, entries: data.entries });
    return;
  }
  self.postMessage({ id: data.id, result: engine.rank(data.text) });
};
