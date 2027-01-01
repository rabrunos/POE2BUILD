'use strict';
// JSON to URL-safe text and back, without a server.
// Use packCode and unpackCode for anything that should travel inside a link.
const codeLimit = 1200000;
function bytesToText(bytes) {
  let text = '';
  for (const b of bytes) text += String.fromCharCode(b);
  return btoa(text).replaceAll('+', '-').replaceAll('/', '_').replace(/=+$/, '');
}
const textToBytes = (text) =>
  Uint8Array.from(atob(text.replaceAll('-', '+').replaceAll('_', '/')), (c) => c.charCodeAt(0));
async function convertBytes(bytes, converter) {
  const reader = new Blob([bytes]).stream().pipeThrough(converter).getReader();
  const chunks = [];
  let size = 0;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    // A tiny code can expand to gigabytes. Stop long before that.
    if ((size += value.length) > codeLimit) {
      reader.cancel();
      throw Error('Code is too large');
    }
    chunks.push(value);
  }
  const result = new Uint8Array(size);
  let offset = 0;
  for (const chunk of chunks) {
    result.set(chunk, offset);
    offset += chunk.length;
  }
  return result;
}
// The first letter names the encoding: z is deflate, j is plain JSON for older browsers.
async function packCode(value) {
  const bytes = new TextEncoder().encode(JSON.stringify(value));
  try {
    return 'z' + bytesToText(await convertBytes(bytes, new CompressionStream('deflate-raw')));
  } catch {
    return 'j' + bytesToText(bytes);
  }
}
async function unpackCode(code) {
  if (!/^[zj][\w-]+$/.test(code) || code.length > codeLimit) throw Error('Invalid code');
  const bytes = textToBytes(code.slice(1));
  const json = code[0] === 'z' ? await convertBytes(bytes, new DecompressionStream('deflate-raw')) : bytes;
  return JSON.parse(new TextDecoder('utf-8', { fatal: true }).decode(json));
}
