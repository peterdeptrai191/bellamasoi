// Room storage. Upstash Redis REST (shared with Bella Poker, keys prefixed "masoi:") or process memory locally.
import { GameError } from './engine.js';

const memory = new Map(), rates = new Map();
const url = process.env.UPSTASH_REDIS_REST_URL || process.env.KV_REST_API_URL;
const token = process.env.UPSTASH_REDIS_REST_TOKEN || process.env.KV_REST_API_TOKEN;
export const storageMode = () => (url && token ? 'redis' : process.env.VERCEL ? 'unconfigured' : 'local');
const TTL = 60 * 60 * 12; // rooms live 12 hours after their last write

async function command(args) {
  const response = await fetch(url, { method: 'POST', headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' }, body: JSON.stringify(args), signal: AbortSignal.timeout(8000) });
  if (!response.ok) throw new GameError('Kho dữ liệu đang không phản hồi. Thử lại nhé.', 503);
  const data = await response.json();
  if (data.error) throw new GameError('Không thể đồng bộ phòng chơi.', 503);
  return data.result;
}
function requireStorage() {
  if (storageMode() === 'unconfigured') throw new GameError('Chưa cấu hình kho dữ liệu online (UPSTASH_REDIS_REST_URL / UPSTASH_REDIS_REST_TOKEN).', 503);
}
const key = code => `masoi:room:${code}`;

export async function readRoom(code) {
  requireStorage();
  const raw = storageMode() === 'redis' ? await command(['GET', key(code)]) : memory.get(code) || null;
  return { raw, room: raw ? JSON.parse(raw) : null };
}

// compare-and-swap: writes only if the stored value is still `before` (null = must not exist)
export async function writeRoom(code, before, room) {
  requireStorage();
  const json = JSON.stringify(room);
  if (storageMode() === 'redis') {
    const script = "local p=redis.call('GET',KEYS[1]); if (ARGV[1]=='__NEW__' and p==false) or p==ARGV[1] then redis.call('SET',KEYS[1],ARGV[2],'EX',ARGV[3]); return 1 else return 0 end";
    return (await command(['EVAL', script, 1, key(code), before ?? '__NEW__', json, TTL])) === 1;
  }
  const current = memory.get(code) || null;
  if (current !== before) return false;
  memory.set(code, json);
  return true;
}

// per-instance rate limit (cheap: no Redis commands)
export function limit(name, max) {
  const window = Math.floor(Date.now() / 60000), k = `${name}:${window}`;
  if (rates.size > 5000) rates.clear();
  const n = (rates.get(k) || 0) + 1;
  rates.set(k, n);
  if (n > max) throw new GameError('Bạn thao tác quá nhanh. Chờ một chút nhé.', 429);
}
