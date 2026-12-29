// Reads the RIFF container of a WebP file: its chunks and pixel size. No decoding.

/** Chunks a published photograph may hold: picture data only. EXIF, XMP, ICC and anything unknown are refused. */
const PICTURE_CHUNKS = new Set(['VP8 ', 'VP8L', 'VP8X', 'ALPH']);
const VP8X_METADATA = 0x20 | 0x08 | 0x04; // ICC profile, EXIF, XMP flags

/** { width, height, problems[] } of a WebP file's bytes. A file with a problem must not be published. */
export function inspectWebp(bytes) {
  const problems = [];
  let width = 0;
  let height = 0;
  if (bytes.length < 20 || bytes.toString('ascii', 0, 4) !== 'RIFF' || bytes.toString('ascii', 8, 12) !== 'WEBP') {
    return { width, height, problems: ['not a WebP file'] };
  }
  if (bytes.readUInt32LE(4) + 8 !== bytes.length) problems.push('the RIFF size does not match the file (truncated, or data appended)');
  let at = 12;
  let picture = false;
  while (at + 8 <= bytes.length) {
    const kind = bytes.toString('ascii', at, at + 4);
    const size = bytes.readUInt32LE(at + 4);
    const data = at + 8;
    if (data + size > bytes.length) { problems.push(`chunk "${kind}" runs past the end of the file`); break; }
    if (kind === 'EXIF' || kind === 'XMP ' || kind === 'ICCP') problems.push(`carries a ${kind.trim()} chunk`);
    else if (!PICTURE_CHUNKS.has(kind)) problems.push(`carries an unexpected "${kind}" chunk`);
    if (kind === 'VP8X' && size >= 10) {
      if (bytes[data] & VP8X_METADATA) problems.push('its VP8X header announces EXIF, XMP or ICC data');
      width = 1 + bytes.readUIntLE(data + 4, 3);
      height = 1 + bytes.readUIntLE(data + 7, 3);
    } else if (kind === 'VP8 ' && size >= 10) {
      picture = true;
      width ||= bytes.readUInt16LE(data + 6) & 0x3fff;
      height ||= bytes.readUInt16LE(data + 8) & 0x3fff;
    } else if (kind === 'VP8L' && size >= 5) {
      picture = true;
      const v = bytes.readUInt32LE(data + 1);
      width ||= (v & 0x3fff) + 1;
      height ||= ((v >> 14) & 0x3fff) + 1;
    }
    at = data + size + (size & 1);
  }
  if (at < bytes.length) problems.push('has stray bytes after its last chunk');
  if (!picture) problems.push('holds no picture data');
  return { width, height, problems };
}
