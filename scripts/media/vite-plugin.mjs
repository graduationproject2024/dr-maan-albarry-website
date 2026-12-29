// Adds the released photographs to the build. They are never copied into public/ and never enter git.
import fs from 'node:fs';
import path from 'node:path';
import { checkMedia } from './verify.mjs';

export function releasedMedia() {
  let result;
  return {
    name: 'released-media',
    // also here, so a build that skips `npm run build` still fails closed
    buildStart() {
      result = checkMedia();
      if (result.problems.length) throw new Error(`media check failed:\n${result.problems.join('\n')}`);
    },
    generateBundle() {
      for (const name of result.publishes) {
        this.emitFile({ type: 'asset', fileName: `images/gallery/${name}`, source: fs.readFileSync(path.join(result.mediaDir, name)) });
      }
    }
  };
}
