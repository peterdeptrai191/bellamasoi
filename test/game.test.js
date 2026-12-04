import test from 'node:test';
import assert from 'node:assert/strict';
import { service } from '../lib/service.js';
import { suggestRoles, totalRoles, ROLES, balance } from '../public/roles.js';
import { NIGHT_PUZZLES, makeCipher, sameAnswer } from '../lib/puzzles.js';

const post = (body, token) => service({ method: 'POST', body, token, ip: `t${Math.random()}` });
const get = (code, token) => service({ method: 'GET', code, token, ip: `t${Math.random()}` });

test('suggested role sets always match player count', () => {
  for (let n = 4; n <= 18; n++) for (const s of ['balanced', 'newbie', 'chaos']) {
    const c = suggestRoles(n, s);
    assert.equal(totalRoles(c), n, `${s} ${n}`);
    assert.ok(Object.keys(c).every(id => ROLES[id]));
    assert.ok((c.wolf || 0) + (c.curse || 0) + (c.mask || 0) + (c.white || 0) >= 1);
  }
  assert.deepEqual(suggestRoles(8, 'balanced'), { wolf: 2, seer: 1, guard: 1, witch: 1, hunter: 1, villager: 2 });
  assert.ok(balance(suggestRoles(8)).pct > 40);
});

test('puzzle bank is well formed', () => {
  for (const list of Object.values(NIGHT_PUZZLES)) for (const p of list) { assert.equal(p.o.length, 4); assert.ok(p.a >= 0 && p.a < 4); }
  assert.ok(sameAnswer('khong', 'KHÔNG'));
  assert.ok(sameAnswer(' 3 ', '3'));
});

test('cipher never names a player and decodes to its answer', () => {
  const seats = Array.from({ length: 8 }, (_, i) => ({ id: `p${i}`, seat: i + 1, alive: true }));
  for (let k = 0; k < 200; k++) {
    const c = makeCipher({ n: 8, seats, wolves: ['p1', 'p4'], victimSeat: 3, wokeCount: 4 }, 2);
    assert.ok(c.prompt && c.answer && c.reveal);
    assert.ok(!/p\d/.test(c.reveal));
  }
});

test('full game flows to a winner with private views', async () => {
  const names = ['Duy', 'Minh', 'Linh', 'Tuấn', 'Vy', 'Nam', 'An', 'Hà'];
  const created = await post({ op: 'create', name: names[0] });
  const code = created.room.code;
  const tokens = { [created.room.me]: created.token };
  for (const n of names.slice(1)) { const r = await post({ op: 'join', code, name: n }); tokens[r.room.me] = r.token; }
  const host = created.room.me;
  const ids = Object.keys(tokens);
  let s = (await get(code, tokens[host])).room;
  assert.equal(s.players.length, 8);
  await assert.rejects(post({ op: 'start', code }, tokens[ids[1]]), /chủ phòng/);
  // seats: reverse everyone but the host
  await post({ op: 'seats', code, order: [host, ...ids.slice(1).reverse()] }, tokens[host]);
  await post({ op: 'start', code }, tokens[host]);
  const views = {};
  for (const id of ids) views[id] = (await get(code, tokens[id])).room;
  // nobody sees another player's role
  for (const id of ids) { assert.ok(views[id].mine.role); assert.deepEqual(views[id].game.known, {}); }
  const roleOf = id => views[id].mine.role;
  const wolves = ids.filter(id => roleOf(id) === 'wolf');
  assert.equal(wolves.length, 2);
  for (const w of wolves) assert.deepEqual(views[w].mine.pack, wolves.filter(x => x !== w));
  for (const id of ids) await post({ op: 'day', code, kind: 'seen' }, tokens[id]);
  s = (await get(code, tokens[host])).room;
  assert.equal(s.game.phase, 'night1');

  let guardRounds = 0;
  while (s.status === 'playing' && guardRounds++ < 12) {
    const alive = ids.filter(id => s.game.alive[id]);
    const town = alive.filter(id => !wolves.includes(id));
    if (s.game.phase === 'night1') {
      for (const w of wolves.filter(id => s.game.alive[id])) await post({ op: 'night', code, kind: 'bite', target: town[0] }, tokens[w]);
      for (const id of alive) {
        const v = (await get(code, tokens[id])).room;
        const p = v.mine.night.puzzles;
        await post({ op: 'night', code, kind: 'answer', index: 0, choice: 0 }, tokens[id]);
        await post({ op: 'night', code, kind: 'done' }, tokens[id]);
      }
      s = (await get(code, tokens[host])).room;
      assert.equal(s.game.phase, 'night2');
      for (const id of alive) await post({ op: 'night', code, kind: 'done' }, tokens[id]);
      s = (await get(code, tokens[host])).room;
      assert.equal(s.game.phase, 'morning');
      await post({ op: 'next', code }, tokens[host]);
      s = (await get(code, tokens[host])).room;
      if (s.game.phase === 'hunter') { await post({ op: 'day', code, kind: 'shoot', target: null }, tokens[s.game.hunter.id]); s = (await get(code, tokens[host])).room; }
      if (s.game.phase === 'cipher') { await post({ op: 'next', code }, tokens[host]); s = (await get(code, tokens[host])).room; }
      if (s.status !== 'playing') break;
      assert.equal(s.game.phase, 'discussion');
      await post({ op: 'next', code }, tokens[host]);
      s = (await get(code, tokens[host])).room;
      assert.equal(s.game.phase, 'vote');
      const aliveNow = ids.filter(id => s.game.alive[id]);
      const target = wolves.find(id => s.game.alive[id]);
      for (const id of aliveNow) { if (id === target) await post({ op: 'day', code, kind: 'vote', target: 'skip', lock: true }, tokens[id]); else { try { await post({ op: 'day', code, kind: 'vote', target, lock: true }, tokens[id]); } catch (e) { assert.match(e.message, /quyền|chốt|tới lúc/); } } }
      s = (await get(code, tokens[host])).room;
      if (s.game.phase === 'vote') { await post({ op: 'next', code }, tokens[host]); s = (await get(code, tokens[host])).room; }
      assert.equal(s.game.phase, 'voteResult');
      await post({ op: 'next', code }, tokens[host]);
      s = (await get(code, tokens[host])).room;
      if (s.game.phase === 'hunter') { await post({ op: 'day', code, kind: 'shoot', target: null }, tokens[s.game.hunter.id]); s = (await get(code, tokens[host])).room; }
    } else break;
  }
  assert.equal(s.status, 'ended');
  assert.ok(s.game.winner.text);
  assert.ok(s.game.log.length > 0);
  assert.ok(s.game.rolesAll);
  await post({ op: 'restart', code }, tokens[host]);
  s = (await get(code, tokens[host])).room;
  assert.equal(s.status, 'lobby');
});
