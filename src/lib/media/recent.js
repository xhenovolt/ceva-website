const MOST = 48 * 1024 * 1024;

/**
 * Keeps the most recently used buffers in memory, up to `most` bytes, and makes one at a time for each key.
 * Whoever asks must already be allowed to see it.
 */
export function createRecent(most = MOST) {
  const kept = new Map(), busy = new Map();
  let size = 0;
  const drop = (key) => { size -= kept.get(key).length; kept.delete(key); };
  return async function recent(key, make) {
    const found = kept.get(key);
    if (found) {
      kept.delete(key);
      kept.set(key, found);
      return found;
    }
    if (!busy.has(key)) {
      busy.set(key, make().then((buffer) => {
        if (buffer.length <= most / 4) {
          kept.set(key, buffer);
          size += buffer.length;
          while (size > most) drop(kept.keys().next().value);
        }
        return buffer;
      }).finally(() => busy.delete(key)));
    }
    return busy.get(key);
  };
}
