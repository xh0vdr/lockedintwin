export const MAX_FILE_BYTES = 50 * 1024 * 1024;
export function mediaSignature(bytes: Uint8Array): 'image'|'video'|'audio'|null {
  const ascii = (start: number, end: number) => String.fromCharCode(...bytes.slice(start, end));
  if ((bytes[0] === 255 && bytes[1] === 216 && bytes[2] === 255) || ascii(0, 8) === '\x89PNG\r\n\x1a\n' || /^GIF8[79]a/.test(ascii(0, 6)) || (ascii(0, 4) === 'RIFF' && ascii(8, 12) === 'WEBP')) return 'image';
  if (ascii(4, 8) === 'ftyp') { const brand = ascii(8, 12); return /^(heic|heix|hevc|mif1|avif)$/.test(brand) ? 'image' : brand === 'M4A ' ? 'audio' : 'video'; }
  if (bytes[0] === 0x1a && bytes[1] === 0x45 && bytes[2] === 0xdf && bytes[3] === 0xa3) return 'video';
  if (ascii(0, 4) === 'OggS' || ascii(0, 3) === 'ID3' || (bytes[0] === 255 && (bytes[1] & 0xe0) === 0xe0) || (ascii(0, 4) === 'RIFF' && ascii(8, 12) === 'WAVE')) return 'audio';
  return null;
}
export function isVideoUrl(url: string) {
  return /\.(mp4|webm|mov|ogv|ogg|m4v)(?:\?|$)/i.test(url);
}
export async function validateMedia(file: Blob, audio = false) {
  if (file.size <= 0 || file.size > MAX_FILE_BYTES) throw new Error('Each file must be between 1 byte and 50 MB.');
  const bytes = new Uint8Array(await file.slice(0, 64).arrayBuffer());
  // Most browsers cannot show these, so the people you share with would see nothing.
  if (/^ftyp(heic|heix|hevc|mif1)/.test(String.fromCharCode(...bytes.slice(4, 12)))) throw new Error('This photo is in a format most phones can’t open (HEIC). Save it as JPG and add it again.');
  const kind = mediaSignature(bytes);
  if (!kind || (audio && kind === 'image')) throw new Error('This file is not a supported photo, video or audio recording.');
  return kind;
}
