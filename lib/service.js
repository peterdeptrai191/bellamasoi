import { createHash, randomBytes, randomInt, randomUUID, timingSafeEqual } from 'node:crypto';
import { GameError, demand, newRoom, updateConfig, setSeats, startGame, nightAction, dayAction, hostNext, useHint, restart, tick, view, syncAutoRoles } from './engine.js';
import { readRoom, writeRoom, limit, storageMode } from './store.js';
import { MAX_PLAYERS } from '../public/roles.js';

const COLORS = ['#F2C14E', '#8FB8FF', '#FF9AA2', '#9BE3B5', '#C9A7FF', '#FFB877', '#7FD8E0', '#E8E3D3'];
const hash = t => createHash('sha256').update(t).digest('hex');
const clean = (s, max) => String(s || '').trim().replace(/[\u0000-\u001f\u007f<>]/g, '').slice(0, max);

function makePlayer(name, color) {
  name = clean(name, 20);
  demand(name.length >= 1, 'Hãy nhập tên (1–20 ký tự).');
  const token = randomBytes(24).toString('hex');
  return { token, p: { id: randomUUID(), name, color: COLORS.includes(color) ? color : COLORS[randomInt(COLORS.length)], tokenHash: hash(token), joinedAt: Date.now(), seenAt: Date.now() } };
}

function authenticate(room, token) {
  demand(typeof token === 'string' && /^[a-f0-9]{48}$/.test(token), 'Phiên chơi không hợp lệ. Vào lại phòng nhé.', 401);
  const digest = Buffer.from(hash(token), 'hex');
  const p = room.players.find(x => timingSafeEqual(digest, Buffer.from(x.tokenHash, 'hex')));
  demand(p, 'Bạn không còn trong phòng này.', 401);
  return p;
}

const makeCode = () => String(randomInt(1000, 10000));

export async function service({ method, body = {}, code, token, ip = 'local' }) {
  if (method === 'GET' && code === 'health') return { ok: true, storage: storageMode(), onlineReady: storageMode() === 'redis' };
  const op = method === 'GET' ? 'state' : String(body.op || '');
  limit(`${ip}:${op === 'state' ? 'poll' : op}`, op === 'state' ? 240 : op === 'create' || op === 'join' ? 30 : 180);
  const now = Date.now();

  if (op === 'create') {
    const { p, token: secret } = makePlayer(body.name, body.color);
    for (let i = 0; i < 8; i++) {
      const c = makeCode();
      const room = newRoom(c, p, now);
      if (await writeRoom(c, null, room)) return { room: view(room, p.id, now), token: secret };
    }
    throw new GameError('Không tạo được phòng, thử lại nhé.', 503);
  }

  code = String(code || body.code || '').trim();
  demand(/^\d{4}$/.test(code), 'Mã phòng gồm 4 chữ số.');
  const newcomer = op === 'join' ? makePlayer(body.name, body.color) : null;

  for (let attempt = 0; attempt < 8; attempt++) {
    const { room, raw } = await readRoom(code);
    demand(room, 'Không tìm thấy phòng này (hoặc phòng đã hết hạn).', 404);
    let me, dirty = false, result = {};
    if (op === 'join') {
      demand(room.status === 'lobby', 'Ván đã bắt đầu, không nhận thêm người. Nếu bạn đã ở trong phòng, mở lại link cũ trên máy mình.');
      demand(room.players.length < MAX_PLAYERS, `Phòng đã đủ ${MAX_PLAYERS} người.`);
      demand(!room.players.some(x => x.name.toLocaleLowerCase('vi') === newcomer.p.name.toLocaleLowerCase('vi')), 'Tên này đã có trong phòng, chọn tên khác nhé.');
      me = { ...newcomer.p };
      room.players.push(me);
      syncAutoRoles(room);
      dirty = true;
      result.token = newcomer.token;
    } else {
      me = authenticate(room, token);
      if (now - (me.seenAt || 0) > 10000) { me.seenAt = now; dirty = true; }
      if (tick(room, now)) dirty = true;
      const host = me.id === room.hostId;
      const hostOnly = () => demand(host, 'Chỉ chủ phòng làm được việc này.', 403);
      const g = room.game;
      switch (op) {
        case 'state': break;
        case 'config': hostOnly(); updateConfig(room, body.patch || {}); dirty = true; break;
        case 'seats': hostOnly(); setSeats(room, body.order); dirty = true; break;
        case 'kick': {
          hostOnly(); demand(room.status === 'lobby', 'Chỉ mời ra khi chưa bắt đầu.');
          demand(body.playerId !== room.hostId, 'Không thể mời chủ phòng ra.');
          room.players = room.players.filter(x => x.id !== body.playerId); syncAutoRoles(room); dirty = true; break;
        }
        case 'leave': {
          demand(room.status === 'lobby', 'Ván đang diễn ra, không thể rời.');
          demand(me.id !== room.hostId || room.players.length === 1, 'Chủ phòng không thể rời khi còn người khác.');
          room.players = room.players.filter(x => x.id !== me.id); syncAutoRoles(room); dirty = true; break;
        }
        case 'start': hostOnly(); startGame(room, now); dirty = true; break;
        case 'night': demand(room.status === 'playing', 'Ván chưa bắt đầu.'); nightAction(room, me.id, body, now); dirty = true; break;
        case 'day': demand(room.status === 'playing', 'Ván chưa bắt đầu.'); dayAction(room, me.id, body, now); dirty = true; break;
        case 'next': hostOnly(); demand(room.status === 'playing' && g, 'Ván chưa bắt đầu.'); demand(!body.phase || body.phase === g.phase, 'Màn đã chuyển rồi.', 409); hostNext(room, now); dirty = true; break;
        case 'hint': demand(room.status === 'playing', 'Ván chưa bắt đầu.'); useHint(room, now); dirty = true; break;
        case 'restart': hostOnly(); demand(room.status === 'ended', 'Ván chưa kết thúc.'); restart(room); dirty = true; break;
        default: throw new GameError('Thao tác không hợp lệ.');
      }
      if (op !== 'state' || dirty) tick(room, now);
    }
    if (!dirty) return { room: view(room, me.id, now), ...result };
    room.version += 1;
    if (await writeRoom(code, raw, room)) return { room: view(room, me.id, now), ...result };
  }
  throw new GameError('Phòng đang bận, thử lại nhé.', 409);
}
