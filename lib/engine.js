// Bella Ma Sói — game rules. Pure functions on a plain room object (JSON-serialisable).
import { ROLES, isPackRole, suggestRoles, totalRoles, MIN_PLAYERS, MAX_PLAYERS } from '../public/roles.js';
import { pickNightPuzzles, makeCipher, sameAnswer } from './puzzles.js';
import { randomInt } from 'node:crypto';

export class GameError extends Error { constructor(message, status = 400) { super(message); this.status = status; } }
export const demand = (ok, message, status) => { if (!ok) throw new GameError(message, status); };

const rand = () => randomInt(0, 1_000_000) / 1_000_000;
const SEC = 1000;
export const HUNTER_SEC = 20, CIPHER_SEC = 60, SPEAK_SEC = 30, LAST_WORDS_SEC = 15;

export const DEFAULT_CONFIG = {
  style: 'balanced', rolesAuto: true, roles: {},
  discussSec: 180, nightSec: 25, voteSec: 60,
  reveal: true, publicVote: false, lastWords: true, clues: true,
  level: 'mid', voice: 'horror', seatMode: 'host'
};

// ---------- room / lobby ----------
export function newRoom(code, host, now) {
  const room = { code, version: 1, createdAt: now, hostId: host.id, status: 'lobby', players: [host], config: { ...DEFAULT_CONFIG }, game: null };
  syncAutoRoles(room);
  return room;
}

export function syncAutoRoles(room) {
  if (room.config.rolesAuto) room.config.roles = suggestRoles(Math.max(MIN_PLAYERS, room.players.length), room.config.style);
}

const NUM = { discussSec: [60, 600], nightSec: [15, 60], voteSec: [30, 120] };
export function updateConfig(room, patch) {
  demand(room.status === 'lobby', 'Chỉ chỉnh thiết lập khi chưa bắt đầu.');
  const c = room.config;
  if (patch.style && ['balanced', 'newbie', 'chaos'].includes(patch.style)) { c.style = patch.style; }
  if (patch.rolesAuto === true) c.rolesAuto = true;
  if (patch.roles && typeof patch.roles === 'object') {
    const roles = {};
    for (const [id, n] of Object.entries(patch.roles)) {
      demand(ROLES[id], 'Vai không hợp lệ.');
      const k = Math.floor(Number(n));
      demand(k >= 0 && k <= MAX_PLAYERS, 'Số lượng vai không hợp lệ.');
      if (k) roles[id] = k;
    }
    c.roles = roles; c.rolesAuto = false;
  }
  for (const [k, [lo, hi]] of Object.entries(NUM)) if (patch[k] !== undefined) { const v = Math.round(Number(patch[k])); demand(v >= lo && v <= hi, 'Thời gian không hợp lệ.'); c[k] = v; }
  for (const k of ['reveal', 'publicVote', 'lastWords', 'clues']) if (typeof patch[k] === 'boolean') c[k] = patch[k];
  if (['easy', 'mid', 'hard'].includes(patch.level)) c.level = patch.level;
  if (['serious', 'horror', 'fun'].includes(patch.voice)) c.voice = patch.voice;
  if (['host', 'self'].includes(patch.seatMode)) c.seatMode = patch.seatMode;
  syncAutoRoles(room);
}

export function setSeats(room, order) {
  demand(room.status === 'lobby', 'Chỉ xếp chỗ khi chưa bắt đầu.');
  demand(Array.isArray(order) && order.length === room.players.length, 'Danh sách chỗ ngồi không khớp.');
  const byId = new Map(room.players.map(p => [p.id, p]));
  demand(new Set(order).size === order.length && order.every(id => byId.has(id)), 'Danh sách chỗ ngồi không hợp lệ.');
  demand(order[0] === room.hostId, 'Ghế 1 luôn là máy chủ phòng.');
  room.players = order.map(id => byId.get(id));
}

// ---------- helpers ----------
const roleOf = (g, id) => g.roles[id];
export const teamOf = (g, id) => (g.turned[id] ? 'wolf' : ROLES[g.roles[id]].team);
const inPack = (g, id) => isPackRole(g.roles[id]) || !!g.turned[id];
const aliveIds = (room) => room.players.filter(p => room.game.alive[p.id]).map(p => p.id);
const nameOf = (room, id) => room.players.find(p => p.id === id)?.name || '?';
const seatOf = (room, id) => room.players.findIndex(p => p.id === id) + 1;
const note = (g, id, text) => { (g.notes[id] ||= []).push({ day: g.day, text }); };
const log = (g, text, icon, tone = '') => g.log.push({ day: g.day, night: g.phase.startsWith('night'), text, icon, tone });

function shuffle(a) { for (let i = a.length - 1; i > 0; i--) { const j = randomInt(0, i + 1); [a[i], a[j]] = [a[j], a[i]]; } return a; }

// ---------- start ----------
export function startGame(room, now) {
  demand(room.status === 'lobby', 'Ván đã bắt đầu.');
  const n = room.players.length;
  demand(n >= MIN_PLAYERS, `Cần ít nhất ${MIN_PLAYERS} người chơi.`);
  demand(n <= MAX_PLAYERS, `Tối đa ${MAX_PLAYERS} người chơi.`);
  const counts = room.config.roles;
  demand(totalRoles(counts) === n, `Số vai (${totalRoles(counts)}) phải bằng số người (${n}).`);
  const packCount = Object.entries(counts).filter(([id]) => isPackRole(id)).reduce((a, [, k]) => a + k, 0);
  demand(packCount >= 1, 'Cần ít nhất 1 con Sói.');
  const deck = shuffle(Object.entries(counts).flatMap(([id, k]) => Array(k).fill(id)));
  const roles = {}, alive = {};
  room.players.forEach((p, i) => { roles[p.id] = deck[i]; alive[p.id] = true; });
  const elderLives = {};
  for (const [id, r] of Object.entries(roles)) if (r === 'elder') elderLives[id] = 1;
  room.status = 'playing';
  room.game = {
    day: 1, phase: 'reveal', deadline: null, startedAt: now,
    roles, alive, turned: {}, elderLives, foolRevealed: {}, lovers: null,
    guardLast: {}, witch: {}, curseUsed: false, maskUsed: false, hintsLeft: 1,
    seen: {}, notes: {}, seerLog: {}, log: [], clues: [],
    night: null, morning: null, cipher: null, discussion: null, vote: null, voteResult: null,
    hunterQueue: [], hunterReturn: null, winner: null
  };
  for (const [id, r] of Object.entries(roles)) if (r === 'witch') room.game.witch[id] = { heal: true, poison: true };
}

// ---------- night ----------
function startNight(room, now) {
  const g = room.game;
  g.phase = 'night1';
  g.deadline = now + room.config.nightSec * SEC;
  g.night = { acts: {}, answers: {}, suspects: {}, puzzles: pickNightPuzzles(room.config.level, rand), bite: null, protect: null, curse: false, mask: false, woke: [] };
  g.morning = null; g.cipher = null; g.discussion = null; g.vote = null; g.voteResult = null;
}

const act = (g, id) => (g.night.acts[id] ||= {});

export function nightAction(room, id, body, now) {
  const g = room.game;
  demand(g.phase === 'night1' || g.phase === 'night2', 'Bây giờ không phải ban đêm.');
  demand(g.alive[id], 'Bạn đã chết, chỉ được xem.');
  const role = roleOf(g, id), a = act(g, id);
  const target = body.target ?? null;
  const validTarget = t => t === null || (typeof t === 'string' && g.alive[t]);
  const kind = body.kind;

  if (kind === 'answer') {
    const i = Number(body.index), choice = Number(body.choice);
    demand(i === 0 || i === 1, 'Câu đố không hợp lệ.');
    demand(i === 0 ? g.phase === 'night1' : true, 'Câu 1 đã đóng.');
    demand(Number.isInteger(choice) && choice >= 0 && choice < 4, 'Đáp án không hợp lệ.');
    (g.night.answers[id] ||= [null, null])[i] = choice;
    return;
  }
  if (kind === 'suspect') { demand(validTarget(target) && target !== id, 'Người này không hợp lệ.'); g.night.suspects[id] = target; return; }
  if (kind === 'done') { if (g.phase === 'night1') a.done1 = true; else a.done2 = true; return; }

  if (g.phase === 'night1') {
    if (kind === 'bite') {
      demand(inPack(g, id), 'Bạn không phải Sói.');
      demand(validTarget(target) && (target === null || !inPack(g, target)), 'Không thể cắn người này.');
      a.target = target; return;
    }
    if (kind === 'curse') { demand(role === 'curse' && !g.curseUsed, 'Bạn không thể nguyền.'); a.curse = !!body.on; return; }
    if (kind === 'mask') { demand(role === 'mask' && !g.maskUsed, 'Bạn không thể xóa manh mối.'); a.mask = !!body.on; return; }
    if (kind === 'see') { demand(role === 'seer', 'Bạn không phải Tiên tri.'); demand(validTarget(target) && target !== id, 'Không thể soi người này.'); a.target = target; return; }
    if (kind === 'protect') {
      demand(role === 'guard', 'Bạn không phải Bảo vệ.');
      demand(validTarget(target), 'Không thể che người này.');
      demand(target === null || g.guardLast[id] !== target, 'Không được che cùng 1 người 2 đêm liền.');
      a.target = target; return;
    }
    if (kind === 'pair') {
      demand(role === 'cupid' && g.day === 1, 'Chỉ Cupid được ghép đôi ở đêm 1.');
      const pair = Array.isArray(body.pair) ? body.pair : [];
      demand(pair.length <= 2 && pair.every(t => g.alive[t]) && new Set(pair).size === pair.length, 'Cặp đôi không hợp lệ.');
      a.pair = pair; return;
    }
  } else {
    if (kind === 'heal') {
      demand(role === 'witch' && g.witch[id]?.heal, 'Bạn không còn bình cứu.');
      demand(g.night.bite, 'Đêm nay không ai bị cắn.');
      demand(g.night.bite !== id || g.day === 1, 'Chỉ được tự cứu mình ở đêm 1.');
      a.heal = !!body.on; return;
    }
    if (kind === 'poison') {
      demand(role === 'witch' && g.witch[id]?.poison, 'Bạn không còn bình độc.');
      demand(validTarget(target), 'Không thể đầu độc người này.');
      a.poison = target; return;
    }
    if (kind === 'whiteKill') {
      demand(role === 'white' && g.day % 2 === 0, 'Đêm nay bạn không được giết riêng.');
      demand(target === null || (g.alive[target] && inPack(g, target) && target !== id), 'Chỉ được giết 1 con Sói khác.');
      a.whiteKill = target; return;
    }
  }
  throw new GameError('Thao tác ban đêm không hợp lệ.');
}

function endNight1(room, now) {
  const g = room.game, n = g.night;
  const pack = aliveIds(room).filter(id => inPack(g, id));
  const picks = pack.map(id => n.acts[id]?.target).filter(Boolean);
  n.bite = picks.length && picks.every(t => t === picks[0]) && g.alive[picks[0]] ? picks[0] : null;
  if (picks.length) pack.forEach(id => { if (n.acts[id]?.target) n.woke.push(id); });
  for (const id of pack) {
    const a = n.acts[id] || {};
    if (a.curse && roleOf(g, id) === 'curse' && !g.curseUsed) { n.curse = true; g.curseUsed = true; note(g, id, 'Bạn đã dùng lời nguyền đêm nay.'); }
    if (a.mask && roleOf(g, id) === 'mask' && !g.maskUsed) { n.mask = true; g.maskUsed = true; note(g, id, 'Manh mối sáng mai sẽ bị xóa.'); }
  }
  for (const id of aliveIds(room)) {
    const r = roleOf(g, id), a = n.acts[id] || {};
    if (r === 'guard') { n.protect = a.target || null; g.guardLast[id] = a.target || null; if (a.target) n.woke.push(id); }
    if (r === 'seer' && a.target) {
      const wolf = inPack(g, a.target) && !n.curse;
      (g.seerLog[id] ||= []).push({ day: g.day, target: a.target, wolf });
      note(g, id, `Kết quả soi: ${nameOf(room, a.target)} ${wolf ? 'LÀ SÓI' : 'không phải Sói'}.`);
      n.woke.push(id);
    }
    if (r === 'cupid' && g.day === 1 && a.pair?.length === 2) {
      g.lovers = [...a.pair];
      const [x, y] = g.lovers;
      note(g, x, `Cupid đã ghép bạn với ${nameOf(room, y)}. Một người chết thì người kia chết theo.`);
      note(g, y, `Cupid đã ghép bạn với ${nameOf(room, x)}. Một người chết thì người kia chết theo.`);
      note(g, id, `Bạn đã ghép đôi ${nameOf(room, x)} và ${nameOf(room, y)}.`);
      n.woke.push(id);
    }
  }
  g.phase = 'night2';
  g.deadline = now + room.config.nightSec * SEC;
}

function kill(room, id, cause, deaths) {
  const g = room.game;
  if (!g.alive[id]) return;
  g.alive[id] = false;
  deaths.push({ id, cause });
  if (roleOf(g, id) === 'hunter') g.hunterQueue.push(id);
  if (g.lovers?.includes(id)) { const other = g.lovers.find(x => x !== id); kill(room, other, 'love', deaths); }
}

const CAUSE_TEXT = { wolf: 'bị Sói cắn', poison: 'bị đầu độc', white: 'bị Sói Trắng giết', love: 'chết theo người yêu', vote: 'bị làng treo cổ', hunter: 'bị Thợ săn kéo theo' };

function resolveNight(room, now) {
  const g = room.game, n = g.night;
  const deaths = [];
  const bite = n.bite;
  let healed = false;
  for (const id of aliveIds(room)) {
    const r = roleOf(g, id), a = n.acts[id] || {};
    if (r === 'witch' && a.heal && g.witch[id]?.heal && bite) { healed = true; g.witch[id].heal = false; n.woke.push(id); }
  }
  if (bite && g.alive[bite]) {
    if (n.protect === bite) log(g, `${nameOf(room, bite)} bị Sói nhắm nhưng được Bảo vệ che.`, 'guard', 'good');
    else if (roleOf(g, bite) === 'half' && !g.turned[bite]) {
      g.turned[bite] = true;
      note(g, bite, 'Bạn bị Sói cắn và đã HÓA SÓI. Từ giờ bạn thuộc phe Sói, đêm sau cùng bầy đi săn.');
      log(g, `${nameOf(room, bite)} (Bán Sói) bị cắn và hóa Sói.`, 'half-wolf', 'bad');
    } else if (roleOf(g, bite) === 'elder' && g.elderLives[bite] > 0) {
      g.elderLives[bite] -= 1;
      note(g, bite, 'Bạn bị Sói cắn nhưng còn mạng dự phòng. Lần sau sẽ không may như vậy.');
      log(g, `${nameOf(room, bite)} (Già làng) bị cắn nhưng sống sót.`, 'elder', 'good');
    } else if (healed) log(g, `Phù thủy cứu ${nameOf(room, bite)}.`, 'witch', 'good');
    else { kill(room, bite, 'wolf', deaths); }
  } else if (!bite) log(g, 'Bầy Sói không thống nhất được, không ai bị cắn.', 'wolf', '');
  for (const id of Object.keys(n.acts)) {
    const r = roleOf(g, id), a = n.acts[id];
    if (r === 'witch' && a.poison && g.witch[id]?.poison && g.alive[id] !== undefined) {
      g.witch[id].poison = false; n.woke.push(id);
      if (g.alive[a.poison]) kill(room, a.poison, 'poison', deaths);
    }
    if (r === 'white' && a.whiteKill && g.day % 2 === 0) { n.woke.push(id); if (g.alive[a.whiteKill]) kill(room, a.whiteKill, 'white', deaths); }
  }
  for (const d of deaths) log(g, `${nameOf(room, d.id)} ${CAUSE_TEXT[d.cause]}.`, ROLES[roleOf(g, d.id)].icon, 'bad');

  // puzzles & clue unlock
  const atNight = Object.keys(g.alive).filter(id => g.alive[id] || deaths.some(d => d.id === id));
  const correctPeople = atNight.filter(id => {
    const ans = n.answers[id] || [];
    return ans[0] === n.puzzles[0].a && ans[1] === n.puzzles[1].a;
  }).length;
  const need = Math.ceil(atNight.length / 2);
  const unlocked = room.config.clues && correctPeople >= need;
  const tally = {};
  for (const [, t] of Object.entries(n.suspects)) if (t) tally[t] = (tally[t] || 0) + 1;
  const wolfVictim = deaths.find(d => d.cause === 'wolf');
  let cipher = null;
  if (unlocked && !n.mask) {
    const ctx = {
      n: room.players.length,
      seats: room.players.map((p, i) => ({ id: p.id, seat: i + 1, alive: g.alive[p.id] })),
      wolves: aliveIds(room).filter(id => inPack(g, id)),
      victimSeat: wolfVictim ? seatOf(room, wolfVictim.id) : null,
      wokeCount: new Set(n.woke).size
    };
    cipher = makeCipher(ctx, g.day, rand);
  }
  g.morning = { deaths, correct: correctPeople, need, total: atNight.length, unlocked, masked: unlocked && n.mask, suspects: tally, cipher: !!cipher };
  g.pendingCipher = cipher;
  g.phase = 'morning';
  g.deadline = null;
}

// ---------- day ----------
function winCheck(room) {
  const g = room.game, alive = aliveIds(room);
  const pack = alive.filter(id => inPack(g, id) && roleOf(g, id) !== 'white');
  const white = alive.filter(id => roleOf(g, id) === 'white');
  let team = null;
  if (g.lovers && alive.length === 2 && g.lovers.every(id => alive.includes(id)) && teamOf(g, g.lovers[0]) !== teamOf(g, g.lovers[1])) team = 'lovers';
  else if (alive.length === 1 && white.length === 1) team = 'solo';
  else if (alive.length === 0) team = 'none';
  else if (!pack.length && !white.length) team = 'town';
  else if (pack.length && !white.length && pack.length >= alive.length - pack.length) team = 'wolf';
  if (!team) return false;
  const all = room.players.map(p => p.id);
  const mixedLovers = g.lovers && teamOf(g, g.lovers[0]) !== teamOf(g, g.lovers[1]);
  const winners = team === 'lovers' ? [...g.lovers]
    : team === 'solo' ? white
    : team === 'none' ? []
    : all.filter(id => teamOf(g, id) === team && roleOf(g, id) !== 'white' && !(mixedLovers && g.lovers.includes(id)));
  const text = { lovers: 'Cặp đôi chiến thắng!', solo: 'Sói Trắng chiến thắng!', town: 'Phe Dân chiến thắng!', wolf: 'Phe Sói chiến thắng!', none: 'Không ai sống sót.' }[team];
  g.winner = { team, winners, text };
  g.phase = 'ended'; g.deadline = null;
  log(g, text, team === 'town' ? 'villager' : team === 'solo' ? 'white-wolf' : team === 'lovers' ? 'cupid' : 'wolf', team === 'town' ? 'good' : 'bad');
  room.status = 'ended';
  return true;
}

function afterMorning(room, now) {
  const g = room.game;
  if (winCheck(room)) return;
  if (g.pendingCipher) {
    g.cipher = { ...g.pendingCipher, status: 'open', hintShown: false, by: null, given: null };
    g.pendingCipher = null;
    g.phase = 'cipher'; g.deadline = now + CIPHER_SEC * SEC;
  } else startDiscussion(room, now);
}

function startDiscussion(room, now) {
  const g = room.game;
  g.phase = 'discussion';
  g.deadline = now + room.config.discussSec * SEC;
  g.discussion = { speaker: null, until: null, spoke: {}, earlyVote: {} };
}

function startVote(room, now) {
  const g = room.game;
  g.phase = 'vote';
  g.deadline = now + room.config.voteSec * SEC;
  g.vote = { votes: {}, locked: {} };
}

const canVote = (g, id) => g.alive[id] && !g.foolRevealed[id];

function endVote(room, now) {
  const g = room.game, v = g.vote;
  const voters = Object.keys(g.alive).filter(id => canVote(g, id));
  const tally = {};
  let skip = 0;
  for (const id of voters) {
    const t = v.votes[id];
    if (!t || t === 'skip') { skip += 1; continue; }
    tally[t] = (tally[t] || 0) + 1;
  }
  const max = Math.max(0, ...Object.values(tally));
  const top = Object.keys(tally).filter(t => tally[t] === max);
  let hanged = null, saved = false, reason = '';
  if (max === 0) reason = 'Không ai bị bỏ phiếu.';
  else if (top.length > 1) reason = 'Hòa phiếu, không ai bị treo.';
  else if (skip >= max) reason = 'Số phiếu bỏ qua nhiều hơn, không ai bị treo.';
  else hanged = top[0];
  const deaths = [];
  if (hanged) {
    if (roleOf(g, hanged) === 'fool' && !g.foolRevealed[hanged]) {
      g.foolRevealed[hanged] = true; saved = true;
      log(g, `${nameOf(room, hanged)} bị treo nhưng là Thằng Ngốc: sống sót và mất quyền bỏ phiếu.`, 'fool', '');
    } else {
      kill(room, hanged, 'vote', deaths);
      for (const d of deaths) log(g, `${nameOf(room, d.id)} ${CAUSE_TEXT[d.cause]}${d.cause === 'vote' ? ` (${max}/${voters.length} phiếu)` : ''}.`, ROLES[roleOf(g, d.id)].icon, 'bad');
    }
  } else log(g, reason, 'villager', '');
  g.voteResult = { tally, skip, hanged, saved, reason, deaths, votes: room.config.publicVote ? { ...v.votes } : null, voters: voters.length, lastWordsUntil: hanged && !saved && room.config.lastWords ? now + LAST_WORDS_SEC * SEC : null };
  g.phase = 'voteResult';
  g.deadline = null;
}

function afterVote(room, now) {
  const g = room.game;
  if (winCheck(room)) return;
  g.day += 1;
  startNight(room, now);
}

function goHunterOr(room, now, next) {
  const g = room.game;
  g.hunterQueue = g.hunterQueue.filter(id => !g.hunterDone?.[id]);
  if (g.hunterQueue.length) { g.phase = 'hunter'; g.deadline = now + HUNTER_SEC * SEC; g.hunterReturn = next; return; }
  if (next === 'morning') afterMorning(room, now); else afterVote(room, now);
}

function hunterShot(room, target, now) {
  const g = room.game;
  const hunter = g.hunterQueue.shift();
  (g.hunterDone ||= {})[hunter] = true;
  const deaths = [];
  if (target && g.alive[target]) {
    kill(room, target, 'hunter', deaths);
    for (const d of deaths) log(g, `${nameOf(room, d.id)} ${CAUSE_TEXT[d.cause]}.`, ROLES[roleOf(g, d.id)].icon, 'bad');
  } else log(g, `${nameOf(room, hunter)} (Thợ săn) không kéo theo ai.`, 'hunter', '');
  g.lastShot = { hunter, target: target && deaths.length ? target : null, deaths };
  goHunterOr(room, now, g.hunterReturn);
}

// ---------- player actions during the day ----------
export function dayAction(room, id, body, now) {
  const g = room.game, kind = body.kind;
  if (kind === 'seen') { demand(g.phase === 'reveal', 'Đã qua phần xem vai.'); g.seen[id] = true; return; }
  if (kind === 'cipher') {
    demand(g.phase === 'cipher' && g.cipher.status === 'open', 'Mật mã đã đóng.');
    demand(g.alive[id], 'Người đã chết không trả lời mật mã.');
    const given = String(body.answer || '').slice(0, 40);
    demand(given.trim(), 'Hãy nhập đáp án.');
    g.cipher.given = given; g.cipher.by = id;
    g.cipher.status = sameAnswer(given, g.cipher.answer) ? 'solved' : 'failed';
    if (g.cipher.status === 'solved') { g.clues.push({ day: g.day, text: g.cipher.reveal }); log(g, `Làng giải được mật mã: ${g.cipher.reveal}`, 'seer', 'good'); }
    else log(g, 'Làng giải sai mật mã, mất manh mối.', 'mask-wolf', '');
    g.deadline = null;
    return;
  }
  if (kind === 'speak') {
    demand(g.phase === 'discussion', 'Chỉ xin nói lúc thảo luận.');
    demand(g.alive[id], 'Người đã chết không được nói.');
    const d = g.discussion;
    demand(!d.spoke[id], 'Hôm nay bạn đã xin nói rồi.');
    demand(!d.speaker || d.until < now, 'Đang có người nói, chờ chút.');
    d.speaker = id; d.until = now + SPEAK_SEC * SEC; d.spoke[id] = true;
    return;
  }
  if (kind === 'earlyVote') {
    demand(g.phase === 'discussion', 'Chưa tới lúc bỏ phiếu.');
    demand(g.alive[id], 'Người đã chết không bỏ phiếu.');
    g.discussion.earlyVote[id] = !!body.on;
    const alive = aliveIds(room).length;
    if (Object.values(g.discussion.earlyVote).filter(Boolean).length >= Math.ceil(alive * 2 / 3)) startVote(room, now);
    return;
  }
  if (kind === 'vote') {
    demand(g.phase === 'vote', 'Chưa tới lúc bỏ phiếu.');
    demand(canVote(g, id), 'Bạn không có quyền bỏ phiếu.');
    demand(!g.vote.locked[id], 'Bạn đã chốt phiếu.');
    const t = body.target;
    demand(t === 'skip' || (typeof t === 'string' && g.alive[t] && t !== id), 'Phiếu không hợp lệ.');
    g.vote.votes[id] = t;
    if (body.lock) g.vote.locked[id] = true;
    const voters = Object.keys(g.alive).filter(x => canVote(g, x));
    if (voters.every(x => g.vote.locked[x])) endVote(room, now);
    return;
  }
  if (kind === 'shoot') {
    demand(g.phase === 'hunter' && g.hunterQueue[0] === id, 'Bạn không phải Thợ săn đang chọn.');
    const t = body.target ?? null;
    demand(t === null || (g.alive[t] && t !== id), 'Không thể kéo theo người này.');
    hunterShot(room, t, now);
    return;
  }
  throw new GameError('Thao tác không hợp lệ.');
}

// host-only "next" button for phases that wait for the table
export function hostNext(room, now) {
  const g = room.game;
  switch (g.phase) {
    case 'reveal': startNight(room, now); return;
    case 'morning': goHunterOr(room, now, 'morning'); return;
    case 'cipher': if (g.cipher.status === 'open') { g.cipher.status = 'failed'; log(g, 'Hết giờ giải mật mã.', 'mask-wolf', ''); } startDiscussion(room, now); return;
    case 'discussion': startVote(room, now); return;
    case 'vote': endVote(room, now); return;
    case 'voteResult': goHunterOr(room, now, 'vote'); return;
    case 'night1': endNight1(room, now); return;
    case 'night2': resolveNight(room, now); return;
    default: throw new GameError('Không có bước tiếp theo.');
  }
}

export function useHint(room, now) {
  const g = room.game;
  demand(g.phase === 'cipher' && g.cipher.status === 'open', 'Không có mật mã đang mở.');
  demand(g.hintsLeft > 0, 'Đã hết lượt gợi ý.');
  g.hintsLeft -= 1; g.cipher.hintShown = true;
  g.deadline = Math.min(g.deadline, now + 30 * SEC);
}

export function restart(room) {
  room.status = 'lobby'; room.game = null; syncAutoRoles(room);
}

// ---------- time ----------
export function tick(room, now) {
  if (room.status !== 'playing') return false;
  const g = room.game;
  let changed = false;
  for (let guard = 0; guard < 6; guard++) {
    const alive = aliveIds(room);
    if (g.phase === 'reveal' && alive.every(id => g.seen[id])) { startNight(room, now); changed = true; continue; }
    if (g.phase === 'night1' && ((g.deadline && now >= g.deadline) || alive.every(id => g.night.acts[id]?.done1))) { endNight1(room, now); changed = true; continue; }
    if (g.phase === 'night2' && ((g.deadline && now >= g.deadline) || alive.every(id => g.night.acts[id]?.done2))) { resolveNight(room, now); changed = true; continue; }
    if (g.phase === 'cipher' && g.cipher.status === 'open' && g.deadline && now >= g.deadline) { g.cipher.status = 'failed'; g.deadline = null; log(g, 'Hết giờ giải mật mã.', 'mask-wolf', ''); changed = true; continue; }
    if (g.phase === 'discussion' && g.deadline && now >= g.deadline) { startVote(room, now); changed = true; continue; }
    if (g.phase === 'vote' && g.deadline && now >= g.deadline) { endVote(room, now); changed = true; continue; }
    if (g.phase === 'hunter' && g.deadline && now >= g.deadline) { hunterShot(room, null, now); changed = true; continue; }
    break;
  }
  return changed;
}

// ---------- what each phone may see ----------
export function view(room, me, now) {
  const g = room.game;
  const out = {
    code: room.code, version: room.version, status: room.status, hostId: room.hostId, me, serverNow: now,
    players: room.players.map((p, i) => ({ id: p.id, name: p.name, color: p.color, seat: i + 1, online: now - (p.seenAt || 0) < 15000 })),
    config: room.config
  };
  if (!g) return out;
  const myRole = g.roles[me];
  const revealAll = room.status === 'ended';
  const known = {};
  for (const p of room.players) {
    if (revealAll || (!g.alive[p.id] && room.config.reveal) || g.foolRevealed[p.id]) known[p.id] = g.roles[p.id];
  }
  const pub = {
    day: g.day, phase: g.phase, deadline: g.deadline, alive: g.alive, known, foolRevealed: g.foolRevealed,
    clues: g.clues, hintsLeft: g.hintsLeft,
    morning: g.morning && { ...g.morning, deaths: g.morning.deaths.map(d => ({ id: d.id, cause: d.cause, role: known[d.id] || null })) },
    cipher: g.cipher && { type: g.cipher.type, prompt: g.cipher.prompt, template: g.cipher.template, hint: g.cipher.hintShown ? g.cipher.hint : null, status: g.cipher.status, given: g.cipher.given, by: g.cipher.by, reveal: g.cipher.status === 'solved' ? g.cipher.reveal : null, answer: g.cipher.status === 'failed' ? g.cipher.answer : null },
    discussion: g.discussion && { speaker: g.discussion.until > now ? g.discussion.speaker : null, until: g.discussion.until, spokeMe: !!g.discussion.spoke[me], earlyCount: Object.values(g.discussion.earlyVote).filter(Boolean).length, earlyMe: !!g.discussion.earlyVote[me] },
    vote: g.vote && g.phase === 'vote' && { lockedCount: Object.keys(g.vote.locked).length, voterCount: Object.keys(g.alive).filter(id => canVote(g, id)).length, mine: g.vote.votes[me] || null, myLocked: !!g.vote.locked[me], canVote: canVote(g, me) },
    voteResult: g.voteResult && { ...g.voteResult, deaths: g.voteResult.deaths.map(d => ({ id: d.id, cause: d.cause, role: known[d.id] || null })) },
    hunter: g.phase === 'hunter' ? { id: g.hunterQueue[0] } : null,
    lastShot: g.lastShot || null,
    winner: g.winner,
    lovers: revealAll ? g.lovers : null,
    log: revealAll ? g.log : null,
    rolesAll: revealAll ? g.roles : null,
    turnedAll: revealAll ? g.turned : null,
    nightProgress: g.night && (g.phase === 'night1' || g.phase === 'night2') ? { done: aliveIds(room).filter(id => g.phase === 'night1' ? g.night.acts[id]?.done1 : g.night.acts[id]?.done2).length, total: aliveIds(room).length } : null,
    seenCount: g.phase === 'reveal' ? aliveIds(room).filter(id => g.seen[id]).length : null
  };
  out.game = pub;
  if (!myRole) return out;
  const priv = {
    role: myRole, team: teamOf(g, me), turned: !!g.turned[me], alive: !!g.alive[me], seen: !!g.seen[me],
    notes: g.notes[me] || [], seerLog: g.seerLog[me] || [],
    lover: g.lovers?.includes(me) ? g.lovers.find(x => x !== me) : null,
    elderLives: g.elderLives[me] ?? null, witch: g.witch[me] || null, guardLast: g.guardLast[me] ?? null,
    curseAvailable: myRole === 'curse' && !g.curseUsed, maskAvailable: myRole === 'mask' && !g.maskUsed,
    whiteNight: myRole === 'white' && g.day % 2 === 0
  };
  if (inPack(g, me) || myRole === 'traitor') {
    priv.pack = room.players.filter(p => p.id !== me && inPack(g, p.id)).map(p => p.id);
  }
  if (g.night && (g.phase === 'night1' || g.phase === 'night2')) {
    const a = g.night.acts[me] || {};
    priv.night = {
      act: { target: a.target ?? null, pair: a.pair || [], curse: !!a.curse, mask: !!a.mask, heal: !!a.heal, poison: a.poison ?? null, whiteKill: a.whiteKill ?? null, done1: !!a.done1, done2: !!a.done2 },
      puzzles: g.night.puzzles.map(p => ({ q: p.q, o: p.o })),
      answers: g.night.answers[me] || [null, null],
      suspect: g.night.suspects[me] || null
    };
    if (inPack(g, me)) {
      priv.night.packPicks = {};
      for (const id of aliveIds(room)) if (inPack(g, id) && id !== me) priv.night.packPicks[id] = g.night.acts[id]?.target || null;
    }
    if (g.phase === 'night2' && myRole === 'witch') priv.night.bite = g.night.bite;
  }
  out.mine = priv;
  return out;
}
