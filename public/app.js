import { ROLES, ROLE_ORDER, TEAM_LABEL, STYLES, balance, totalRoles, isPackRole, MIN_PLAYERS } from './roles.js';

// ---------------------------------------------------------------- utils
const $app = document.getElementById('app');
const COLORS = ['#F2C14E', '#8FB8FF', '#FF9AA2', '#9BE3B5', '#C9A7FF', '#FFB877', '#7FD8E0', '#E8E3D3'];
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const icon = id => `/icons/${ROLES[id].icon}.svg`;
const store = {
  get(k) { try { return JSON.parse(localStorage.getItem(k)); } catch { return null; } },
  set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch { /* private mode */ } },
  del(k) { try { localStorage.removeItem(k); } catch { /* ignore */ } }
};
const params = new URLSearchParams(location.search);
const saved = store.get('masoi:profile') || {};
const session = store.get('masoi:session');

const S = {
  room: null, token: session?.token || null, code: session?.code || null, offset: 0, polling: false,
  ui: {
    tab: params.get('room') ? 'join' : 'home', name: saved.name || '', color: saved.color || COLORS[Math.floor(Math.random() * COLORS.length)],
    joinCode: params.get('room') || '', sheet: null, sheetRole: null, step: 'lobby', rolesTab: 'suggest', filter: 'all',
    peek: false, peeked: false, cipher: '', poison: false, toast: null, toastOk: false, busy: false,
    speech: store.get('masoi:speech') ?? true, showRole: false
  }
};
if (params.get('room') && session?.code === params.get('room')) S.ui.tab = 'home';

const SVG = {
  back: '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" aria-hidden="true"><path d="M15 18l-6-6 6-6"/></svg>',
  next: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" aria-hidden="true"><path d="M9 18l6-6-6-6"/></svg>',
  book: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><rect x="3" y="4" width="11" height="16" rx="2"/><path d="M17 6l3 1-3 13-2-.5"/></svg>',
  close: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" aria-hidden="true"><path d="M18 6L6 18M6 6l12 12"/></svg>',
  moon: '<svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8z"/></svg>',
  sun: '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" aria-hidden="true"><circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/></svg>',
  lock: '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><rect x="3" y="11" width="18" height="11" rx="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/></svg>',
  unlock: '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><rect x="3" y="11" width="18" height="11" rx="2"/><path d="M7 11V7a5 5 0 0 1 9.9-1"/></svg>',
  mic: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M12 2a3 3 0 0 0-3 3v7a3 3 0 0 0 6 0V5a3 3 0 0 0-3-3z"/><path d="M19 10v2a7 7 0 0 1-14 0v-2M12 19v3"/></svg>',
  check: '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" aria-hidden="true"><path d="M20 6L9 17l-5-5"/></svg>',
  speaker: '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M11 5L6 9H2v6h4l5 4V5z"/><path d="M15.5 8.5a5 5 0 0 1 0 7"/></svg>',
  crown: '<svg width="16" height="16" viewBox="0 0 24 24" fill="#F2C14E" role="img" aria-label="Chủ phòng"><path d="M3 18h18l-2-10-5 4-2-7-2 7-5-4z"/></svg>',
  finger: '<svg width="56" height="56" viewBox="0 0 24 24" fill="none" stroke="#14110A" stroke-width="1.8" stroke-linecap="round" aria-hidden="true"><path d="M12 11v4"/><path d="M8.5 9.5a4 4 0 0 1 7 2.5v3"/><path d="M6 12a6 6 0 0 1 11.3-2.8"/><path d="M9 14v2a3 3 0 0 0 1 2.2"/><path d="M18 13v1.5a6 6 0 0 1-1.5 4"/><path d="M4.5 9A8 8 0 0 1 12 4a8 8 0 0 1 4 1"/></svg>',
  shuffle: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M16 3h5v5M4 20L21 3M21 16v5h-5M15 15l6 6M4 4l5 5"/></svg>',
  flip: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M3 12a9 9 0 0 1 15-6.7L21 8M21 3v5h-5M21 12a9 9 0 0 1-15 6.7L3 16M3 21v-5h5"/></svg>',
  home: '<svg width="22" height="22" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8z"/></svg>',
  rules: '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M4 19.5V5a2 2 0 0 1 2-2h14v16H6.5a2.5 2.5 0 0 0 0 5H20"/></svg>',
  dead: '<svg class="x" viewBox="0 0 52 52" aria-hidden="true"><path d="M12 12L40 40M40 12L12 40" stroke="#E5484D" stroke-width="3" stroke-linecap="round"/></svg>'
};

// ---------------------------------------------------------------- data access
const R = () => S.room;
const G = () => S.room?.game;
const M = () => S.room?.mine;
const meId = () => S.room?.me;
const isHost = () => S.room && S.room.hostId === S.room.me;
const player = id => S.room?.players.find(p => p.id === id);
const pname = id => esc(player(id)?.name || '?');
const alive = id => !!G()?.alive?.[id];
const aliveList = () => S.room.players.filter(p => alive(p.id));
const now = () => Date.now() + S.offset;
const inPack = () => { const m = M(); return !!m && (isPackRole(m.role) || m.turned); };

function avatar(id, size = '', extra = '') {
  const p = player(id) || { name: '?', color: '#555' };
  const dead = G() && G().alive && G().alive[id] === false;
  return `<span class="avatar ${size} ${dead ? 'dead' : ''} ${extra}" style="background:${esc(p.color)}">${esc(p.name[0]?.toUpperCase() || '?')}${dead ? SVG.dead : ''}</span>`;
}
const roleImg = (id, px = 48, alt = '') => `<img src="${icon(id)}" alt="${esc(alt)}" style="width:${px}px;height:${px}px;flex-shrink:0">`;
const teamTag = id => `<span class="tag ${ROLES[id].team}">${TEAM_LABEL[ROLES[id].team]}</span>`;
const rolesBtn = (night = false) => `<button class="iconbtn" data-act="sheet" data-v="roles" aria-label="Các vai trong ván">${SVG.book}</button>`;
const backBtn = (act, v = '') => `<button class="iconbtn" data-act="${act}" data-v="${v}" aria-label="Quay lại">${SVG.back}</button>`;
const timer = (deadline, cls = 'h2') => deadline ? `<span class="${cls}" data-deadline="${deadline}"></span>` : '';
const progress = (deadline, total, color) => deadline ? `<div class="progress mt8"><div data-bar="${deadline}" data-total="${total}" style="background:${color};width:100%"></div></div>` : '';

// ---------------------------------------------------------------- network
async function api(method, body, code) {
  const url = method === 'GET' ? `/api?code=${encodeURIComponent(code)}` : '/api';
  const res = await fetch(url, {
    method, headers: { 'Content-Type': 'application/json', ...(S.token ? { Authorization: `Bearer ${S.token}` } : {}) },
    body: method === 'POST' ? JSON.stringify(body) : undefined
  });
  const data = await res.json().catch(() => ({ error: 'Mất kết nối máy chủ.' }));
  if (!res.ok) throw Object.assign(new Error(data.error || 'Có lỗi xảy ra.'), { status: res.status });
  return data;
}

async function send(op, extra = {}) {
  if (!S.code || S.ui.busy) return;
  S.ui.busy = true;
  try { const d = await api('POST', { op, code: S.code, ...extra }); apply(d.room); }
  catch (e) { toast(e.message); if (e.status === 401 || e.status === 404) forget(); }
  finally { S.ui.busy = false; }
}

function apply(room) {
  const prev = S.room;
  S.offset = room.serverNow - Date.now();
  S.room = room;
  if (!prev || prev.version !== room.version || prev.status !== room.status) { onChange(prev, room); render(); }
}

async function poll() {
  if (!S.code || !S.token || document.hidden) return;
  try { const d = await api('GET', null, S.code); apply(d.room); }
  catch (e) { if (e.status === 401 || e.status === 404) { toast(e.message); forget(); } }
}

function remember(code, token) {
  S.code = code; S.token = token;
  store.set('masoi:session', { code, token });
  store.set('masoi:profile', { name: S.ui.name, color: S.ui.color });
  if (params.get('room')) history.replaceState(null, '', '/');
}
function forget() {
  S.code = null; S.token = null; S.room = null;
  store.del('masoi:session');
  S.ui.tab = 'home'; S.ui.step = 'lobby';
  render();
}

function toast(text, ok = false) {
  S.ui.toast = text; S.ui.toastOk = ok;
  renderToast();
  clearTimeout(toast.t);
  toast.t = setTimeout(() => { S.ui.toast = null; renderToast(); }, 3200);
}
function renderToast() {
  let el = document.getElementById('toast');
  if (!S.ui.toast) { el?.remove(); return; }
  if (!el) { el = document.createElement('div'); el.id = 'toast'; el.setAttribute('role', 'status'); document.body.appendChild(el); }
  el.className = `toast ${S.ui.toastOk ? 'ok' : ''}`;
  el.textContent = S.ui.toast;
}

// ---------------------------------------------------------------- narrator (host phone only)
const LINES = {
  reveal: () => 'Mọi người hãy cầm máy, giữ ngón tay trên thẻ để xem vai của mình.',
  night1: () => `Đêm ${G().day}. Màn đêm buông xuống. Cả làng cúi xuống điện thoại.`,
  night2: () => 'Lượt thứ hai của đêm.',
  morning: () => {
    const d = G().morning?.deaths || [];
    return 'Trời sáng rồi. ' + (d.length ? `Đêm qua, ${d.map(x => player(x.id)?.name).join(' và ')} đã chết.` : 'Đêm qua bình yên, không ai chết.');
  },
  hunter: () => 'Thợ săn đã chết. Thợ săn được kéo theo một người.',
  cipher: () => 'Cả làng cùng giải mật mã để lấy manh mối.',
  discussion: () => 'Bắt đầu thảo luận.',
  vote: () => 'Đến giờ bỏ phiếu. Mỗi người chọn trên máy của mình.',
  voteResult: () => { const v = G().voteResult; return v.hanged ? (v.saved ? `${player(v.hanged)?.name} bị treo, nhưng là Thằng Ngốc nên sống sót.` : `Làng quyết định treo cổ ${player(v.hanged)?.name}.`) : v.reason; },
  ended: () => G().winner?.text || 'Ván đã kết thúc.'
};
function say(text) {
  if (!S.ui.speech || !isHost() || !('speechSynthesis' in window) || !text) return;
  try {
    speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance(text);
    u.lang = 'vi-VN';
    const v = R().config.voice;
    u.rate = v === 'horror' ? 0.85 : v === 'fun' ? 1.1 : 1;
    u.pitch = v === 'horror' ? 0.7 : v === 'fun' ? 1.3 : 1;
    const voice = speechSynthesis.getVoices().find(x => x.lang?.toLowerCase().startsWith('vi'));
    if (voice) u.voice = voice;
    speechSynthesis.speak(u);
  } catch { /* speech is optional */ }
}

function onChange(prev, room) {
  const pg = prev?.game, g = room.game;
  if (!g) { if (prev?.status !== 'lobby' && room.status === 'lobby') { S.ui.step = 'lobby'; S.ui.peek = false; S.ui.peeked = false; } return; }
  if (!pg || pg.phase !== g.phase || pg.day !== g.day) {
    S.ui.cipher = ''; S.ui.poison = false; S.ui.peek = false; S.ui.sheet = null;
    if (g.phase === 'reveal') S.ui.peeked = false;
    if (navigator.vibrate && g.phase !== 'reveal') try { navigator.vibrate(60); } catch { /* ignore */ }
    const line = LINES[g.phase]?.();
    if (line) say(line);
  }
}

// ---------------------------------------------------------------- render
function render() {
  const active = document.activeElement, id = active?.id, sel = active?.selectionStart;
  let html;
  try { html = route(); }
  catch (e) { console.error(e); html = `<div class="screen center" style="justify-content:center"><div class="h2">Có lỗi hiển thị</div><p class="muted">${esc(e.message)}</p><button class="btn ghost" data-act="reload">Tải lại</button></div>`; }
  $app.innerHTML = html + sheet();
  if (id) { const el = document.getElementById(id); if (el) { el.focus(); try { el.setSelectionRange(sel, sel); } catch { /* not a text input */ } } }
  drawQR();
  tickTimers();
}

function route() {
  const room = R();
  if (!room) {
    if (S.code) return `<div class="screen center" style="justify-content:center"><div class="h2">Đang vào phòng ${esc(S.code)}…</div></div>`;
    if (S.ui.tab === 'create' || S.ui.tab === 'join') return entryScreen();
    if (S.ui.tab === 'library') return libraryScreen();
    return homeScreen();
  }
  if (room.status === 'lobby') {
    if (!isHost()) return lobbyScreen();
    return { lobby: lobbyScreen, seats: seatsScreen, roles: rolesScreen, rules: rulesScreen }[S.ui.step]();
  }
  const g = room.game;
  if (room.status === 'ended') return S.ui.step === 'timeline' ? timelineScreen() : resultScreen();
  return {
    reveal: revealScreen, night1: nightScreen, night2: nightScreen, morning: morningScreen, hunter: hunterScreen,
    cipher: cipherScreen, discussion: discussionScreen, vote: voteScreen, voteResult: voteResultScreen
  }[g.phase]();
}

// ---------------------------------------------------------------- home / entry / library
function homeScreen() {
  return `<div class="screen">
    <svg class="stars" width="440" height="320" viewBox="0 0 440 320" aria-hidden="true"><circle cx="40" cy="90" r="1.5" fill="#5A5870"/><circle cx="96" cy="150" r="1" fill="#5A5870"/><circle cx="350" cy="110" r="1.6" fill="#5A5870"/><circle cx="390" cy="200" r="1" fill="#5A5870"/><circle cx="24" cy="240" r="1.2" fill="#5A5870"/><circle cx="300" cy="64" r="1" fill="#7A7890"/><circle cx="150" cy="78" r="1.2" fill="#7A7890"/></svg>
    <div class="row between" style="position:relative">
      <div class="row" style="gap:8px">${roleImg('wolf', 34)}<div class="brand">BELLA <span>/ MA SÓI</span></div></div>
      <button class="iconbtn" data-act="tab" data-v="library" aria-label="Thư viện vai">${SVG.book}</button>
    </div>
    <div class="hero">
      <div class="moon"></div><img class="wolf" src="${icon('wolf')}" alt="Linh vật Sói">
      <img class="float" src="${icon('seer')}" alt="" style="left:6px;top:28px;transform:rotate(-10deg)">
      <img class="float" src="${icon('witch')}" alt="" style="right:4px;top:14px;transform:rotate(12deg)">
      <img class="float" src="${icon('guard')}" alt="" style="left:22px;top:150px;width:50px;height:50px;transform:rotate(8deg)">
      <img class="float" src="${icon('hunter')}" alt="" style="right:18px;top:140px;width:52px;height:52px;transform:rotate(-8deg)">
    </div>
    <div class="label center" style="color:var(--blood-soft);text-align:center">Trò chơi nhóm · ngồi chung một phòng</div>
    <h1 class="mt8" style="text-align:center;font-size:44px;line-height:1">Đêm nay,<br><span class="yellow">ai là Sói?</span></h1>
    <p class="muted" style="text-align:center;font-size:14px;line-height:1.5;margin:10px 0 0">Mỗi người một điện thoại. App làm quản trò,<br>bạn chỉ việc nói dối thật giỏi.</p>
    <div class="col mt16" style="gap:10px">
      <button class="btn primary" data-act="tab" data-v="create">TẠO PHÒNG MỚI</button>
      <button class="btn ghost" data-act="tab" data-v="join">Vào phòng bằng mã</button>
    </div>
    <button class="listitem mt12" data-act="tab" data-v="library" style="min-height:64px">
      <span class="row" style="gap:0">${['wolf', 'seer', 'cupid', 'fool'].map((r, i) => `<img src="${icon(r)}" alt="" style="width:34px;height:34px;margin-left:${i ? -10 : 0}px">`).join('')}</span>
      <span class="grow"><b style="font-size:14px">Thư viện vai</b><br><span class="small muted">14 vai · xem chức năng từng vai</span></span>${SVG.next}
    </button>
    <div class="grow"></div>
    <p class="tiny dim" style="text-align:center;margin:14px 0 0">Bella Game Studio · chơi miễn phí</p>
  </div>`;
}

function entryScreen() {
  const join = S.ui.tab === 'join';
  return `<div class="screen">
    <div class="row">${backBtn('tab', 'home')}<b>${join ? 'Vào phòng' : 'Tạo phòng mới'}</b></div>
    <h1 class="mt20">${join ? 'Nhập mã phòng' : 'Bạn tên gì?'}</h1>
    <p class="muted small mt4" style="margin-bottom:0">${join ? 'Mã 4 số hiện trên máy của chủ phòng.' : 'Bạn sẽ là chủ phòng. Đặt máy giữa bàn để làm quản trò.'}</p>
    ${join ? `<input id="code" class="input codebox mt16" inputmode="numeric" maxlength="4" autocomplete="off" placeholder="····" value="${esc(S.ui.joinCode)}" aria-label="Mã phòng" data-input="joinCode">` : ''}
    <label for="name" class="label mt20">Tên của bạn</label>
    <input id="name" class="input mt8" maxlength="20" autocomplete="nickname" placeholder="Ví dụ: Duy" value="${esc(S.ui.name)}" data-input="name">
    <div class="label mt20">Màu avatar</div>
    <div class="row mt8" style="flex-wrap:wrap">${COLORS.map(c => `<button aria-label="Màu ${c}" data-act="color" data-v="${c}" style="width:40px;height:40px;border-radius:50%;background:${c};border:${S.ui.color === c ? '3px solid #F4F2EC' : 'none'};box-shadow:${S.ui.color === c ? '0 0 0 3px #09090E inset' : 'none'}"></button>`).join('')}</div>
    <div class="grow" style="min-height:24px"></div>
    <button class="btn primary" data-act="${join ? 'join' : 'create'}">${join ? 'VÀO PHÒNG' : 'TẠO PHÒNG'}</button>
  </div>`;
}

function libraryScreen() {
  const f = S.ui.filter;
  const list = ROLE_ORDER.filter(id => f === 'all' || ROLES[id].team === f);
  return `<div class="screen">
    <div class="row">${backBtn('tab', 'home')}<h1 style="font-size:26px">Thư viện vai</h1></div>
    <div class="chips mt12">${[['all', 'Tất cả · 14'], ['wolf', 'Phe Sói'], ['town', 'Phe Dân'], ['solo', 'Phe riêng']].map(([v, l]) => `<button class="choice ${f === v ? 'on' : ''}" data-act="filter" data-v="${v}">${l}</button>`).join('')}</div>
    <div class="list mt12">${list.map(id => roleRow(id)).join('')}</div>
  </div>`;
}
const roleRow = (id, extra = '') => `<button class="listitem" data-act="role" data-v="${id}">${roleImg(id, 54)}
  <span class="grow" style="min-width:0"><span class="row" style="gap:8px"><span class="h3">${ROLES[id].name}</span>${teamTag(id)}${extra}</span>
  <span class="small muted" style="display:block;margin-top:2px;line-height:1.4">${esc(ROLES[id].ability)}</span></span>${SVG.next}</button>`;

// ---------------------------------------------------------------- lobby & setup (host)
function lobbyScreen() {
  const room = R(), host = isHost();
  const counts = room.config.roles;
  return `<div class="screen">
    <div class="row between">
      <div class="row">${backBtn('leave')}<b>Phòng chờ</b></div>
      ${host ? '<span class="chip moon">BẠN LÀ CHỦ PHÒNG</span>' : '<span class="chip">ĐANG CHỜ CHỦ PHÒNG</span>'}
    </div>
    <div class="card row mt16" style="gap:16px">
      <div class="qr" id="qr" aria-label="Mã QR vào phòng"></div>
      <div class="col" style="gap:2px">
        <div class="label">Mã phòng</div>
        <div style="font-family:var(--display);font-weight:800;font-size:46px;line-height:1;color:var(--moon);letter-spacing:4px">${esc(room.code)}</div>
        <button class="choice mt8" data-act="copy" style="height:36px;font-size:12px;color:var(--text)">Sao chép link mời</button>
      </div>
    </div>
    <div class="row between mt20"><div class="h2" style="font-size:20px">Dân làng đã vào</div><div class="small muted"><b class="yellow">${room.players.length}</b> người</div></div>
    <div class="grid4 mt8">${room.players.map(p => `<div class="col center" style="height:86px;border-radius:18px;background:var(--surface);border:1px solid var(--line);justify-content:center;gap:6px;position:relative">
      ${avatar(p.id, '')}<div style="font-size:13px;font-weight:600;max-width:72px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">${esc(p.name)}</div>
      ${p.id === room.hostId ? `<span style="position:absolute;top:6px;right:6px">${SVG.crown}</span>` : host ? `<button data-act="kick" data-v="${p.id}" aria-label="Mời ${esc(p.name)} ra" style="position:absolute;top:2px;right:2px;width:26px;height:26px;border:none;background:none;color:var(--dim)">${SVG.close}</button>` : ''}
    </div>`).join('')}</div>
    ${host ? `<div class="card night row mt12" style="align-items:flex-start;gap:10px"><span class="yellow">${SVG.speaker}</span><div class="small" style="line-height:1.5;color:#B4B2C0">Đặt máy chủ phòng giữa bàn và bật loa. Máy này là <b style="color:var(--text)">giọng quản trò</b> cho cả ván.</div></div>`
      : `<div class="card mt12"><div class="label">Bộ vai dự kiến · ${totalRoles(counts)} vai</div><div class="row mt8" style="flex-wrap:wrap;gap:6px">${roleChips(counts)}</div></div>`}
    <div class="grow" style="min-height:16px"></div>
    ${host ? `<button class="btn primary" data-act="step" data-v="seats" ${room.players.length < MIN_PLAYERS ? 'disabled' : ''}>${room.players.length < MIN_PLAYERS ? `CẦN ÍT NHẤT ${MIN_PLAYERS} NGƯỜI` : 'THIẾT LẬP VÁN →'}</button>`
      : '<div class="btn wait">Chủ phòng đang thiết lập ván…</div>'}
  </div>`;
}
const roleChips = counts => ROLE_ORDER.filter(id => counts[id]).map(id => `<span class="row" style="gap:4px;background:var(--surface2);border-radius:10px;padding:2px 8px 2px 2px">${roleImg(id, 28)}<span class="small"><b>${counts[id] > 1 ? `${counts[id]}× ` : ''}</b>${ROLES[id].name}</span></span>`).join('');

function setupHeader(step, back) {
  return `<div class="row">${backBtn('step', back)}<b class="grow">Thiết lập ván · ${step}/3</b><button class="iconbtn" data-act="sheet" data-v="library" aria-label="Thư viện vai">${SVG.book}</button></div>`;
}

function seatsScreen() {
  const ps = R().players, n = ps.length, sel = S.ui.seatSel;
  const size = 320, cx = 128, cy = 121;
  return `<div class="screen">
    ${setupHeader(1, 'lobby')}
    <h1 class="mt16" style="font-size:30px">Xếp chỗ ngồi</h1>
    <p class="muted small mt4" style="margin-bottom:0;line-height:1.5">Xếp đúng như mọi người đang ngồi quanh bàn, theo chiều kim đồng hồ. Manh mối chỗ ngồi dựa vào thứ tự này.</p>
    <div class="table mt12" style="width:${size}px;height:${size}px">
      <div class="top">${SVG.flip.replace('width="16" height="16"', 'width="28" height="28"').replace('currentColor', '#5A5870')}<div class="tiny dim" style="font-weight:700;letter-spacing:1px;line-height:1.4">THEO CHIỀU<br>KIM ĐỒNG HỒ</div></div>
      ${ps.map((p, i) => {
        const a = (i / n) * Math.PI * 2 - Math.PI / 2;
        const x = Math.round(cx + Math.cos(a) * cx), y = Math.round(cy + Math.sin(a) * cy);
        const ring = sel === i ? 'box-shadow:0 0 0 3px #09090E,0 0 0 6px #F2C14E' : i === 0 ? 'box-shadow:0 0 0 3px #09090E,0 0 0 5px #5A4818' : '';
        return `<button class="seat" style="left:${x}px;top:${y}px" data-act="seat" data-v="${i}" aria-label="Ghế ${i + 1}: ${esc(p.name)}">
          <span class="avatar lg" style="background:${esc(p.color)};${ring}">${esc(p.name[0].toUpperCase())}<span class="num" style="${i === 0 ? 'color:#F2C14E;border-color:#F2C14E' : ''}">${i + 1}</span></span><span class="nm">${esc(p.name)}</span></button>`;
      }).join('')}
    </div>
    <div class="card mt8 row small" style="gap:10px;${sel !== null && sel !== undefined ? 'background:var(--moon-bg);border-color:var(--moon-line)' : ''}">
      <span class="yellow">${SVG.shuffle}</span><span style="color:#C8C6D2;line-height:1.45">${sel !== null && sel !== undefined ? `Đã chọn ${esc(ps[sel].name)}. Chạm người cần đổi chỗ.` : 'Chạm 2 người để đổi chỗ cho nhau. Ghế 1 luôn là máy chủ phòng.'}</span>
    </div>
    <div class="grid2 mt8">
      <button class="choice" data-act="seatShuffle" style="height:48px;color:var(--text)">${SVG.shuffle} Xáo ngẫu nhiên</button>
      <button class="choice" data-act="seatReverse" style="height:48px;color:var(--text)">${SVG.flip} Đảo chiều</button>
    </div>
    <div class="grow" style="min-height:14px"></div>
    <button class="btn primary" data-act="step" data-v="roles">CHỐT CHỖ NGỒI →</button>
  </div>`;
}

function rolesScreen() {
  const room = R(), c = room.config, n = room.players.length, counts = c.roles, total = totalRoles(counts), b = balance(counts);
  const tab = S.ui.rolesTab;
  const head = `${setupHeader(2, 'seats')}
    <div class="seg mt12"><button class="${tab === 'suggest' ? 'on' : ''}" data-act="rolesTab" data-v="suggest">Gợi ý cho bạn</button><button class="${tab === 'custom' ? 'on' : ''}" data-act="rolesTab" data-v="custom">Tự chọn vai</button></div>`;
  const bal = `<div class="card mt12" style="padding:10px 14px"><div class="row between tiny" style="font-weight:700"><span class="blue">PHE DÂN</span><span>${b.label}</span><span class="red">PHE SÓI</span></div><div class="balance mt8"><div style="width:${b.pct}%"></div></div></div>`;
  const status = total === n ? `<span class="chip" style="color:var(--green);background:#12261B;border-color:#2B5A40">${total}/${n} · ĐÃ KHỚP</span>` : `<span class="chip red">${total}/${n} · ${total < n ? `THIẾU ${n - total}` : `THỪA ${total - n}`}</span>`;
  if (tab === 'suggest') {
    return `<div class="screen">${head}
      <div class="card row between mt12"><div><div class="label">Số người chơi</div><div class="tiny dim">Lấy theo phòng chờ</div></div><div class="h1" style="font-size:30px">${n}</div></div>
      <div class="row mt12" style="gap:8px">${Object.entries(STYLES).map(([k, s]) => `<button class="choice flex ${c.rolesAuto && c.style === k ? 'on' : ''}" data-act="style" data-v="${k}">${s.label}</button>`).join('')}</div>
      <div class="card mt12" style="border-color:#3A3220">
        <div class="row" style="gap:8px"><span class="yellow">★</span><div class="h3" style="font-size:20px">${c.rolesAuto ? `Bộ ${STYLES[c.style].label} · ${n} người` : 'Bộ bạn tự chọn'}</div></div>
        <div class="small muted mt4" style="line-height:1.5">${c.rolesAuto ? STYLES[c.style].desc : 'Bạn đang dùng bộ vai tự chọn. Bấm một kiểu ở trên để quay lại gợi ý.'}</div>
        <div class="grid4 mt12">${ROLE_ORDER.filter(id => counts[id]).map(id => `<button data-act="role" data-v="${id}" class="col center" style="height:88px;border-radius:14px;background:var(--surface2);border:1px solid var(--line);justify-content:center;gap:2px;position:relative">${roleImg(id, 44)}<span style="font-size:11px;font-weight:600;line-height:1.2">${ROLES[id].name}</span>${counts[id] > 1 ? `<span class="badge">×${counts[id]}</span>` : ''}</button>`).join('')}</div>
      </div>
      ${bal}
      <div class="grow" style="min-height:14px"></div>
      <button class="btn primary" data-act="step" data-v="rules" ${total !== n ? 'disabled' : ''}>DÙNG BỘ NÀY →</button>
      <button class="linkbtn" data-act="rolesTab" data-v="custom">Chỉnh lại từ bộ này</button>
    </div>`;
  }
  const f = S.ui.filter;
  return `<div class="screen" style="padding-bottom:18px">${head}
    <div class="row between mt12" style="flex-wrap:nowrap;gap:6px"><div class="row" style="gap:6px">${[['all', 'Tất cả'], ['wolf', 'Sói'], ['town', 'Dân'], ['solo', 'Riêng']].map(([v, l]) => `<button class="choice ${f === v ? 'on' : ''}" data-act="filter" data-v="${v}" style="height:34px;padding:0 9px">${l}</button>`).join('')}</div>${status}</div>
    <div class="grid3 mt12">${ROLE_ORDER.filter(id => f === 'all' || ROLES[id].team === f).map(id => {
      const k = counts[id] || 0;
      return `<div class="rolecell ${k ? 'on' : ''} ${ROLES[id].team}">
        <button class="info" data-act="role" data-v="${id}" aria-label="Chức năng ${ROLES[id].name}">i</button>
        ${roleImg(id, 50)}<div class="nm">${ROLES[id].name}</div>
        <div class="stepper mt4"><button data-act="count" data-v="${id}" data-d="-1" aria-label="Bớt ${ROLES[id].name}">−</button><b class="${k ? 'yellow' : 'dim'}">${k}</b><button data-act="count" data-v="${id}" data-d="1" aria-label="Thêm ${ROLES[id].name}">+</button></div>
      </div>`;
    }).join('')}</div>
    ${bal}
    <button class="btn primary mt12" data-act="step" data-v="rules" ${total !== n ? 'disabled' : ''}>${total === n ? 'TIẾP TỤC →' : `CẦN ĐÚNG ${n} VAI`}</button>
  </div>`;
}

function rulesScreen() {
  const c = R().config;
  const toggles = [['reveal', 'Lật vai khi chết', 'Người chết lộ vai cho cả bàn'], ['publicVote', 'Công khai ai vote ai', 'Hiện chi tiết sau mỗi lần bỏ phiếu'], ['lastWords', 'Lời trăng trối', '15 giây cho người bị treo'], ['clues', 'Đố đêm mở khóa manh mối', 'Đủ nửa làng giải đúng thì có mật mã buổi sáng']];
  const chips = (key, opts) => `<div class="row mt8" style="gap:8px">${opts.map(([v, l]) => `<button class="choice flex ${c[key] === v ? 'on' : ''}" data-act="cfg" data-k="${key}" data-v="${v}">${l}</button>`).join('')}</div>`;
  return `<div class="screen">
    ${setupHeader(3, 'roles')}
    <button class="listitem mt12" data-act="step" data-v="roles" style="min-height:60px"><span class="row" style="gap:0">${ROLE_ORDER.filter(id => c.roles[id]).slice(0, 7).map((id, i) => `<img src="${icon(id)}" alt="" style="width:32px;height:32px;margin-left:${i ? -8 : 0}px">`).join('')}</span><span class="grow small" style="font-weight:600">${totalRoles(c.roles)} vai</span><span class="yellow small" style="font-weight:700">Sửa</span></button>
    <div class="label mt16">Thảo luận ban ngày</div>${chips('discussSec', [[120, '2 phút'], [180, '3 phút'], [300, '5 phút']])}
    <div class="label mt16">Mỗi lượt đêm</div>${chips('nightSec', [[20, '20 giây'], [25, '25 giây'], [35, '35 giây']])}
    <div class="label mt16">Luật chơi</div>
    <div class="card mt8" style="padding:0 14px">${toggles.map(([k, l, h]) => `<button class="toggle" data-act="toggle" data-v="${k}" aria-pressed="${!!c[k]}"><span class="grow col"><span style="font-size:14px;font-weight:600">${l}</span><span class="tiny" style="color:#8A8898">${h}</span></span><span class="switch ${c[k] ? 'on' : ''}"></span></button>`).join('')}</div>
    <div class="label mt16">Độ khó câu đố</div>${chips('level', [['easy', 'Dễ'], ['mid', 'Vừa'], ['hard', 'IQ cao']])}
    <div class="label mt16">Giọng quản trò (máy chủ phòng)</div>${chips('voice', [['serious', 'Nghiêm túc'], ['horror', 'Kinh dị'], ['fun', 'Hài hước']])}
    <button class="toggle mt8" data-act="speech" style="border:none" aria-pressed="${S.ui.speech}"><span class="grow small">Đọc to trên máy này</span><span class="switch ${S.ui.speech ? 'on' : ''}"></span></button>
    <button class="btn primary mt16" data-act="start">CHIA VAI BÍ MẬT</button>
  </div>`;
}

// ---------------------------------------------------------------- game screens
function topBar(chip, right = '', night = false) {
  return `<div class="row between">${chip}<div class="row">${right}${rolesBtn(night)}</div></div>`;
}
const nightChip = () => `<span class="chip night">${SVG.moon} ĐÊM ${G().day} · LƯỢT ${G().phase === 'night1' ? 1 : 2}</span>`;
const hostOr = (label, waitText, phase) => isHost() ? `<button class="btn primary" data-act="next" data-v="${phase || G().phase}">${label}</button>` : `<div class="btn wait">${waitText}</div>`;
const nightTotal = () => R().config.nightSec;

function revealScreen() {
  const m = M(), g = G(), role = m.role, r = ROLES[role];
  const team = m.turned ? 'wolf' : r.team;
  const packNames = (m.pack || []).map(pname).join(', ');
  const card = S.ui.peek
    ? `<div class="rolecard front ${team}" data-hold="1">
        <div class="tiny" style="font-weight:700;letter-spacing:2px;color:${team === 'wolf' ? 'var(--blood-soft)' : team === 'town' ? 'var(--town)' : '#E8E3D3'}">VAI CỦA BẠN</div>
        ${roleImg(role, 140, r.name)}
        <div class="h1 mt8" style="font-size:42px;color:${team === 'wolf' ? '#FF5A5F' : team === 'town' ? 'var(--town)' : '#F4F2EC'}">${r.name.toUpperCase()}</div>
        <div class="mt4">${teamTag(role)}</div>
        <div class="small mt8" style="text-align:center;line-height:1.5;color:#D8D6E0">${esc(r.ability)}</div>
        ${m.pack ? `<div class="card red mt8 small" style="width:100%;text-align:center;padding:10px">${role === 'traitor' ? 'Sói là' : 'Đồng bọn'}: <b>${packNames || 'chỉ mình bạn'}</b></div>` : ''}
      </div>`
    : `<div class="rolecard back" data-hold="1">
        <div style="position:absolute;inset:12px;border-radius:22px;border:1px dashed #2A2A3A"></div>
        ${['wolf', 'villager', 'seer', 'witch'].map((x, i) => `<img src="${icon(x)}" alt="" style="position:absolute;${i < 2 ? 'top' : 'bottom'}:26px;${i % 2 ? 'right' : 'left'}:26px;width:40px;height:40px;opacity:.25">`).join('')}
        <div class="fingerprint">${SVG.finger}</div>
        <div class="col center"><div class="h2" style="font-size:24px">Giữ ngón tay để xem vai</div><div class="small muted mt4">Buông ra là thẻ tự úp lại</div></div>
      </div>`;
  return `<div class="screen">
    ${topBar(`<span class="chip">ĐÃ XEM VAI · ${g.seenCount}/${aliveList().length}</span>`)}
    <div class="col center mt16"><div class="small muted">Điện thoại của</div><div class="h1" style="font-size:40px">${pname(meId())}</div></div>
    <div class="mt16">${card}</div>
    <div class="card red row mt12 small" style="gap:10px;color:#E8C7C9">Nghiêng máy về phía mình, đừng để người bên cạnh liếc thấy.</div>
    <div class="grow" style="min-height:12px"></div>
    ${m.seen ? `<div class="btn wait">Chờ mọi người xem vai…</div>` : `<button class="btn ${S.ui.peeked ? 'primary' : 'ghost'}" data-act="seen" ${S.ui.peeked ? '' : 'disabled'}>${S.ui.peeked ? 'ĐÃ NHỚ VAI, SẴN SÀNG' : 'Hãy xem vai trước'}</button>`}
    ${isHost() ? `<button class="linkbtn" data-act="next" data-v="reveal">Bắt đầu đêm ngay (không chờ)</button>` : ''}
  </div>`;
}

function pickGrid(ids, kind, { selected = [], color = 'red', disabled = [], sub = {}, cols = 2 } = {}) {
  return `<div class="grid${cols}">${ids.map(id => `<button class="pick ${selected.includes(id) ? `on ${color}` : ''}" data-act="night" data-k="${kind}" data-v="${id}" ${disabled.includes(id) ? 'disabled' : ''}>
    ${avatar(id, cols === 3 ? 'sm' : '')}<span class="col grow" style="min-width:0"><span class="name" style="overflow:hidden;text-overflow:ellipsis;white-space:nowrap">${pname(id)}</span>${sub[id] ? `<span class="sub">${esc(sub[id])}</span>` : ''}</span></button>`).join('')}</div>`;
}

function puzzleCard(i) {
  const n = M().night, p = n.puzzles[i], mine = n.answers[i];
  return `<div class="card night mt12" style="position:relative;overflow:hidden">
    <div class="row between tiny" style="font-weight:700;letter-spacing:1px"><span class="purple">ĐỐ ĐÊM · CÂU ${i + 1}/2</span><span class="dim">Ai cũng phải trả lời</span></div>
    <div class="h3 mt8" style="font-size:19px">${esc(p.q)}</div>
    <div class="grid2 mt12">${p.o.map((o, k) => `<button class="opt ${mine === k ? 'on' : ''}" data-act="answer" data-i="${i}" data-v="${k}">${esc(o)}</button>`).join('')}</div>
  </div>`;
}

function roleStrip(role, title, color = 'var(--blood-soft)') {
  return `<div class="row mt16" style="gap:12px">${roleImg(role, 58)}<div><div class="label" style="color:${color}">BẠN LÀ ${ROLES[role].name.toUpperCase()}</div><div class="h1" style="font-size:27px">${title}</div></div></div>`;
}

function nightScreen() {
  const g = G(), m = M(), n1 = g.phase === 'night1';
  const head = `${topBar(nightChip(), timer(g.deadline, 'h2 purple'), true)}${progress(g.deadline, nightTotal(), '#8B7DF5')}`;
  if (!m.alive) {
    return `<div class="screen night">${head}
      <div class="col center grow" style="justify-content:center;gap:10px">${roleImg(m.role, 90)}<div class="h2">Bạn đã bị loại</div><div class="small muted" style="text-align:center">Hãy ngồi im, đừng để lộ gì nhé.<br>${g.nightProgress ? `${g.nightProgress.done}/${g.nightProgress.total} người đã xong lượt` : ''}</div></div>
    </div>`;
  }
  const n = m.night, a = n.act, role = m.role, others = aliveList().map(p => p.id).filter(id => id !== meId());
  let body = '';
  if (n1) {
    if (inPack()) {
      const sub = {};
      for (const [w, t] of Object.entries(n.packPicks || {})) if (t) sub[t] = (sub[t] ? sub[t] + ', ' : '') + `${player(w)?.name} chọn`;
      const targets = others.filter(id => !(m.pack || []).includes(id));
      body = roleStrip(m.turned ? 'half' : role, 'Đêm nay cắn ai?') + `<div class="mt12">${pickGrid(targets, 'bite', { selected: [a.target], sub })}</div>
        <div class="card red row mt8 small" style="gap:8px;color:#E8C7C9;padding:10px 12px">Cả bầy phải chọn cùng 1 người${(m.pack || []).length ? ` (${(m.pack || []).map(pname).join(', ')})` : ''}.</div>
        ${m.curseAvailable ? `<button class="toggle card mt8" style="border:1px solid var(--line)" data-act="night" data-k="curse" data-v="${a.curse ? '' : '1'}"><span class="grow small"><b>Dùng lời nguyền đêm nay</b><br><span class="muted">Tiên tri soi Sói sẽ thấy "Dân". Chỉ 1 lần.</span></span><span class="switch ${a.curse ? 'on' : ''}"></span></button>` : ''}
        ${m.maskAvailable ? `<button class="toggle card mt8" style="border:1px solid var(--line)" data-act="night" data-k="mask" data-v="${a.mask ? '' : '1'}"><span class="grow small"><b>Xóa manh mối sáng mai</b><br><span class="muted">Chỉ 1 lần trong ván.</span></span><span class="switch ${a.mask ? 'on' : ''}"></span></button>` : ''}`;
    } else if (role === 'seer') {
      body = roleStrip('seer', 'Đêm nay soi ai?', 'var(--town)') + `<div class="mt12">${pickGrid(others, 'see', { selected: [a.target], color: 'blue', cols: 3 })}</div><div class="small muted mt8">Kết quả hiện ở lượt 2.</div>`;
    } else if (role === 'guard') {
      const all = aliveList().map(p => p.id);
      body = roleStrip('guard', 'Đêm nay che ai?', 'var(--town)') + `<div class="mt12">${pickGrid(all, 'protect', { selected: [a.target], color: 'blue', cols: 3, disabled: m.guardLast ? [m.guardLast] : [], sub: m.guardLast ? { [m.guardLast]: 'đã che đêm qua' } : {} })}</div>`;
    } else if (role === 'cupid' && g.day === 1) {
      const all = aliveList().map(p => p.id);
      body = roleStrip('cupid', 'Ghép đôi 2 người', 'var(--town)') + `<div class="mt12">${pickGrid(all, 'pair', { selected: a.pair, color: 'purple', cols: 3 })}</div><div class="small muted mt8">Đã chọn ${a.pair.length}/2. Chạm lại để bỏ chọn.</div>`;
    } else {
      body = roleStrip(role, 'Bạn nghi ai nhất?', 'var(--town)') + `<div class="mt12">${pickGrid(others, 'suspect', { selected: [n.suspect], color: '', cols: 3 })}</div><div class="tiny muted mt8">Sáng mai hiện bảng nghi ngờ ẩn danh, không ai biết bạn chọn ai.</div>`;
    }
    body += puzzleCard(0);
  } else {
    if (role === 'witch' && m.witch) {
      const bite = n.bite;
      body = roleStrip('witch', 'Dùng bình thuốc?', 'var(--green)') + `
        <div class="card red row mt12" style="gap:12px">${bite ? avatar(bite, 'lg') : roleImg('wolf', 52)}<div class="grow"><div class="label" style="color:var(--blood-soft)">Đêm nay Sói đã cắn</div><div class="h2">${bite ? pname(bite) : 'Không ai'}</div></div></div>
        <div class="grid2 mt8">
          <button class="pick ${a.heal ? 'on blue' : ''}" style="min-height:100px;flex-direction:column;justify-content:center;text-align:center" data-act="night" data-k="heal" data-v="${a.heal ? '' : '1'}" ${!m.witch.heal || !bite || (bite === meId() && g.day > 1) ? 'disabled' : ''}><b>Cứu ${bite ? pname(bite) : ''}</b><span class="tiny green">Bình cứu · ${m.witch.heal ? 'còn 1' : 'đã dùng'}</span></button>
          <button class="pick ${a.poison || S.ui.poison ? 'on purple' : ''}" style="min-height:100px;flex-direction:column;justify-content:center;text-align:center" data-act="poisonOpen" ${!m.witch.poison ? 'disabled' : ''}><b>${a.poison ? `Độc ${pname(a.poison)}` : 'Đầu độc 1 người'}</b><span class="tiny purple">Bình độc · ${m.witch.poison ? 'còn 1' : 'đã dùng'}</span></button>
        </div>
        ${S.ui.poison && m.witch.poison ? `<div class="mt8">${pickGrid(others, 'poison', { selected: [a.poison], color: 'purple', cols: 3 })}</div><button class="linkbtn" data-act="night" data-k="poison" data-v="">Bỏ đầu độc</button>` : ''}`;
    } else if (role === 'white' && m.whiteNight) {
      body = roleStrip('white', 'Giết riêng 1 con Sói?', '#E8E3D3') + `<div class="mt12">${pickGrid(m.pack || [], 'whiteKill', { selected: [a.whiteKill], color: 'red' })}</div><button class="linkbtn" data-act="night" data-k="whiteKill" data-v="">Không giết đêm nay</button>`;
    } else if (role === 'seer' && m.seerLog.length && m.seerLog[m.seerLog.length - 1].day === g.day) {
      const s = m.seerLog[m.seerLog.length - 1];
      body = roleStrip('seer', 'Kết quả soi', 'var(--town)') + `<div class="card ${s.wolf ? 'red' : 'blue'} row mt12" style="gap:14px;border-width:2px;${s.wolf ? 'border-color:var(--blood)' : 'border-color:var(--town)'}">${avatar(s.target, 'lg')}${roleImg(s.wolf ? 'wolf' : 'villager', 40)}<div><div class="label" style="color:${s.wolf ? 'var(--blood-soft)' : 'var(--town)'}">Chỉ mình bạn thấy</div><div class="h2">${pname(s.target)} ${s.wolf ? '<span class="red">là Sói</span>' : '<span class="blue">không phải Sói</span>'}</div></div></div>`;
    } else if (inPack()) {
      const picks = Object.values(n.packPicks || {}).concat([a.target]).filter(Boolean);
      const same = picks.length && picks.every(t => t === picks[0]);
      body = roleStrip(m.turned ? 'half' : role, same ? `Bầy chốt: ${pname(picks[0])}` : 'Bầy chưa thống nhất', 'var(--blood-soft)') + `<div class="small muted mt8">${same ? 'Nếu không ai cứu, sáng mai người này sẽ chết.' : 'Đêm nay không ai bị cắn.'}</div>`;
    } else {
      body = roleStrip(role, 'Lượt 2 của đêm', 'var(--town)') + `<div class="small muted mt8">Trả lời câu đố thứ hai trong lúc chờ.</div>`;
    }
    body += puzzleCard(1);
  }
  const done = n1 ? a.done1 : a.done2;
  return `<div class="screen night">${head}${body}
    <div class="grow" style="min-height:14px"></div>
    ${done ? `<div class="btn wait">${SVG.check} Đã xong · chờ ${g.nightProgress ? `${g.nightProgress.total - g.nightProgress.done} người` : 'mọi người'}</div>` : `<button class="btn ${inPack() && n1 ? 'danger' : 'primary'}" data-act="night" data-k="done">${inPack() && n1 && a.target ? `CHỐT CẮN ${pname(a.target).toUpperCase()}` : 'XONG LƯỢT'}</button>`}
    ${isHost() ? `<button class="linkbtn" data-act="next" data-v="${g.phase}">Kết thúc lượt ngay</button>` : ''}
  </div>`;
}

function myNotes() {
  const m = M(), g = G();
  const list = (m.notes || []).filter(x => x.day === g.day);
  return list.length ? `<div class="card night mt12"><div class="label purple">Chỉ mình bạn thấy</div>${list.map(x => `<div class="small mt4" style="line-height:1.5">${esc(x.text)}</div>`).join('')}</div>` : '';
}

function morningScreen() {
  const g = G(), mo = g.morning, d = mo.deaths;
  const top = Object.entries(mo.suspects).sort((a, b) => b[1] - a[1]).slice(0, 3);
  const maxS = Math.max(1, ...top.map(x => x[1]));
  return `<div class="screen">
    ${topBar(`<span class="chip moon">${SVG.sun} TRỜI SÁNG · NGÀY ${g.day}</span>`, `<span class="small muted">Còn sống <b style="color:var(--text)">${aliveList().length}</b>/${R().players.length}</span>`)}
    <div class="small muted mt16">Đêm qua…</div>
    <h1 class="mt4" style="font-size:32px">${d.length ? d.map(x => `<span class="red">${pname(x.id)}</span>`).join(' và ') + ' đã chết.' : 'Bình yên, không ai chết.'}</h1>
    ${d.map(x => `<div class="card red row mt12" style="gap:14px">${avatar(x.id, 'lg')}<div class="grow"><div style="font-weight:700">${pname(x.id)}</div><div class="small muted">${({ wolf: 'Bị Sói cắn', poison: 'Bị đầu độc', white: 'Bị Sói Trắng giết', love: 'Chết theo người yêu' })[x.cause] || 'Đã chết'}</div></div>${x.role ? `<div class="row" style="gap:6px;background:var(--town-bg);border-radius:12px;padding:4px 10px 4px 4px">${roleImg(x.role, 32)}<b class="small">${ROLES[x.role].name}</b></div>` : '<span class="small dim">Vai ẩn</span>'}</div>`).join('')}
    ${myNotes()}
    ${top.length ? `<div class="card mt12"><div class="row between label"><span>Bảng nghi ngờ ẩn danh</span></div>${top.map(([id, k]) => `<div class="row mt8"><span style="width:56px;font-size:13px;font-weight:700;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">${pname(id)}</span><div class="bar"><div style="width:${(k / maxS) * 100}%"></div></div><span class="small muted" style="width:16px">${k}</span></div>`).join('')}</div>` : ''}
    ${R().config.clues ? `<div class="card ${mo.unlocked && !mo.masked ? 'night' : ''} row mt12" style="gap:12px;${mo.unlocked && !mo.masked ? 'border:1.5px solid var(--night)' : ''}">
      <span class="${mo.unlocked && !mo.masked ? 'purple' : 'dim'}">${mo.unlocked && !mo.masked ? SVG.unlock : SVG.lock}</span>
      <div class="grow"><div style="font-weight:700">${mo.masked ? 'Manh mối đã bị Sói xóa!' : mo.unlocked ? 'Đã mở khóa 1 manh mối' : 'Chưa mở được manh mối'}</div><div class="small muted">Đố đêm: ${mo.correct}/${mo.total} người trả lời đúng cả 2 câu (cần ${mo.need})</div></div></div>` : ''}
    <div class="grow" style="min-height:14px"></div>
    ${hostOr(mo.cipher ? 'GIẢI MẬT MÃ →' : 'BẮT ĐẦU THẢO LUẬN →', 'Chờ chủ phòng tiếp tục…', 'morning')}
  </div>`;
}

function hunterScreen() {
  const g = G(), h = g.hunter.id, mine = h === meId();
  const others = aliveList().map(p => p.id).filter(id => id !== meId());
  return `<div class="screen">
    ${topBar(`<span class="chip red">THỢ SĂN · KÉO THEO</span>`, timer(g.deadline, 'h2 red'))}
    <div class="col center mt20">${roleImg('hunter', 110)}<h1 class="mt8" style="text-align:center">${mine ? 'Bạn kéo theo ai?' : `${pname(h)} là Thợ săn`}</h1><div class="small muted mt4">${mine ? 'Chọn một người sẽ chết cùng bạn.' : 'Đang chọn người kéo theo…'}</div></div>
    ${mine ? `<div class="mt16">${pickGrid(others, 'shoot', { cols: 3 })}</div><button class="linkbtn mt8" data-act="shoot" data-v="">Không kéo theo ai</button>` : ''}
    <div class="grow"></div>
  </div>`;
}

function cipherScreen() {
  const g = G(), c = g.cipher, open = c.status === 'open';
  const tmpl = esc(c.template).replace('___', `<span class="blank">${open ? '? ? ?' : esc(c.status === 'solved' ? c.given : c.answer)}</span>`);
  return `<div class="screen">
    ${topBar(`<span class="chip night">MẬT MÃ · CẢ BÀN CÙNG GIẢI</span>`, open ? timer(g.deadline, 'h2 yellow') : '')}
    ${open ? progress(g.deadline, 60, '#F2C14E') : ''}
    <div class="card night mt16" style="border:1.5px solid var(--night);padding:18px">
      <div class="label purple">${open ? 'Manh mối đang bị khóa' : c.status === 'solved' ? 'Đã giải được!' : 'Giải sai rồi'}</div>
      <div class="h2 mt8" style="font-size:22px;line-height:1.3">${tmpl}</div>
      <div style="height:1px;background:var(--night-line);margin:14px 0 12px"></div>
      <div class="small muted">Giải câu này để điền vào chỗ trống:</div>
      <div class="mt8" style="font-size:19px;font-weight:700;letter-spacing:.5px">${esc(c.prompt)}</div>
      ${c.hint ? `<div class="small yellow mt8">Gợi ý: ${esc(c.hint)}</div>` : ''}
      ${open && alive(meId()) ? `<input id="cipher" class="input mt12" style="text-transform:uppercase" maxlength="20" autocomplete="off" placeholder="Nhập đáp án" value="${esc(S.ui.cipher)}" data-input="cipher" aria-label="Đáp án mật mã">` : ''}
    </div>
    ${!open ? `<div class="card ${c.status === 'solved' ? 'green' : 'red'} mt12"><div class="label ${c.status === 'solved' ? 'green' : 'red'}">${c.status === 'solved' ? 'Manh mối hôm nay' : 'Mất manh mối'}</div><div style="font-weight:700;margin-top:4px">${c.status === 'solved' ? esc(c.reveal) : `Đáp án đúng là "${esc(c.answer)}"${c.given ? `, làng trả lời "${esc(c.given)}"` : ''}.`}</div>${c.by ? `<div class="tiny muted mt4">${pname(c.by)} đã chốt đáp án</div>` : ''}</div>` : ''}
    ${seatMini()}
    <div class="grow" style="min-height:12px"></div>
    ${open ? `<div class="row" style="gap:10px">${g.hintsLeft > 0 ? `<button class="choice" style="height:56px;color:var(--text)" data-act="hint">Gợi ý · còn ${g.hintsLeft}</button>` : ''}${alive(meId()) ? '<button class="btn primary grow" data-act="cipherSend">CHỐT ĐÁP ÁN</button>' : '<div class="btn wait grow">Người đã chết chỉ được xem</div>'}</div>`
      : hostOr('BẮT ĐẦU THẢO LUẬN →', 'Chờ chủ phòng tiếp tục…', 'cipher')}
  </div>`;
}

function seatMini() {
  const ps = R().players, n = ps.length;
  return `<div class="card row mt12" style="gap:14px"><div style="position:relative;width:120px;height:120px;flex-shrink:0">
    <div style="position:absolute;inset:24px;border-radius:50%;background:var(--surface2);border:1px solid var(--line2)"></div>
    ${ps.map((p, i) => { const a = (i / n) * Math.PI * 2 - Math.PI / 2; return `<div title="${esc(p.name)}" style="position:absolute;left:${Math.round(47 + Math.cos(a) * 47)}px;top:${Math.round(47 + Math.sin(a) * 47)}px;width:26px;height:26px;border-radius:50%;background:${i === 0 ? '#F2C14E' : alive(p.id) ? '#2E3A55' : '#2A2A34'};color:${i === 0 ? '#14110A' : alive(p.id) ? '#F4F2EC' : '#5A5870'};font-size:11px;font-weight:800;display:flex;align-items:center;justify-content:center">${i + 1}</div>`; }).join('')}
  </div><div class="small muted" style="line-height:1.5"><b style="color:var(--text)">Sơ đồ chỗ ngồi</b><br>Ghế 1 là máy chủ phòng, đánh số theo chiều kim đồng hồ. Ghế mờ là người đã chết.</div></div>`;
}

function cluesCard() {
  const clues = G().clues;
  if (!clues.length) return '';
  return `<div class="card green mt12"><div class="label green">Manh mối đã có</div>${clues.map(c => `<div class="mt4" style="font-weight:600">Ngày ${c.day}: ${esc(c.text)}</div>`).join('')}</div>`;
}

function discussionScreen() {
  const g = G(), d = g.discussion, total = R().config.discussSec;
  const aliveN = aliveList().length, need = Math.ceil(aliveN * 2 / 3);
  const me = alive(meId());
  return `<div class="screen">
    ${topBar(`<span class="chip moon">THẢO LUẬN · NGÀY ${g.day}</span>`)}
    <div class="ring mt16"><svg width="210" height="210" viewBox="0 0 210 210" aria-hidden="true"><circle cx="105" cy="105" r="92" fill="none" stroke="#1A1A24" stroke-width="14"/><circle data-ring="${g.deadline}" data-total="${total}" cx="105" cy="105" r="92" fill="none" stroke="#F2C14E" stroke-width="14" stroke-linecap="round" stroke-dasharray="578 578" transform="rotate(-90 105 105)"/></svg>
      <div class="inner">${timer(g.deadline, 'h1" style="font-size:56px')}<div class="small muted">còn lại để thảo luận</div></div></div>
    ${cluesCard()}
    ${d.speaker ? `<div class="card row mt12" style="gap:12px">${avatar(d.speaker, '', 'speaker')}<div class="grow"><div class="label yellow">Đang xin nói</div><div style="font-weight:700">${pname(d.speaker)} · không ai được ngắt lời</div></div>${timer(d.until, 'h2 yellow')}</div>` : ''}
    <div class="grid2 mt12">
      <button class="choice" style="height:52px;color:var(--text)" data-act="speak" ${!me || d.spokeMe ? 'disabled' : ''}>${SVG.mic} ${d.spokeMe ? 'Đã xin nói' : 'Xin nói 30 giây'}</button>
      <button class="choice ${d.earlyMe ? 'on' : ''}" style="height:52px" data-act="early" ${!me ? 'disabled' : ''}>Vote sớm ${d.earlyCount}/${need}</button>
    </div>
    <div class="grow" style="min-height:12px"></div>
    ${hostOr('BỎ PHIẾU NGAY', 'Thảo luận bằng miệng nhé!', 'discussion')}
  </div>`;
}

function voteScreen() {
  const g = G(), v = g.vote;
  const list = aliveList().map(p => p.id).filter(id => id !== meId());
  const sel = S.ui.vote ?? v.mine;
  let body;
  if (!v.canVote) body = `<div class="card mt16 small muted">${alive(meId()) ? 'Bạn đã mất quyền bỏ phiếu (Thằng Ngốc đã lộ).' : 'Bạn đã bị loại, chỉ được xem.'}</div>`;
  else if (v.myLocked) body = `<div class="col center mt20" style="gap:10px"><span class="green">${SVG.check}</span><div class="h2">Đã úp phiếu</div><div class="small muted">Chờ mọi người chốt…</div></div>`;
  else body = `<div class="list mt16">${list.map(id => { const seat = R().players.findIndex(p => p.id === id) + 1; const on = sel === id; return `<button class="pick ${on ? 'on' : ''}" style="min-height:58px" data-act="voteSel" data-v="${id}">${avatar(id)}<span class="name grow">${pname(id)}</span><span class="tiny dim">Ghế ${seat}</span><span style="width:24px;height:24px;border-radius:50%;border:${on ? '7px solid var(--moon)' : '2px solid #3A3A4C'}"></span></button>`; }).join('')}
    <button class="pick ${sel === 'skip' ? 'on' : ''}" style="justify-content:center;border-style:dashed" data-act="voteSel" data-v="skip"><span class="small muted" style="font-weight:600">Bỏ qua, không treo ai</span></button></div>`;
  return `<div class="screen">
    ${topBar(`<span class="chip">BỎ PHIẾU KÍN · NGÀY ${g.day}</span>`, `<span class="small muted"><b class="yellow">${v.lockedCount}</b>/${v.voterCount}</span>`)}
    ${progress(g.deadline, R().config.voteSec, '#F2C14E')}
    <h1 class="mt16" style="font-size:32px">Bạn nghi ai<br>là Sói?</h1>
    <div class="small muted mt4">Không ai thấy bạn chọn ai. Hết giờ: ${timer(g.deadline, 'yellow')}</div>
    ${body}
    <div class="grow" style="min-height:12px"></div>
    ${v.canVote && !v.myLocked ? `<button class="btn primary" data-act="voteLock" ${sel ? '' : 'disabled'}>CHỐT &amp; ÚP PHIẾU</button>` : isHost() ? `<button class="btn ghost" data-act="next" data-v="vote">Kết thúc bỏ phiếu ngay</button>` : ''}
  </div>`;
}

function voteResultScreen() {
  const g = G(), v = g.voteResult;
  const rows = Object.entries(v.tally).sort((a, b) => b[1] - a[1]);
  const max = Math.max(1, ...rows.map(r => r[1]), v.skip);
  const died = v.deaths.find(d => d.id === v.hanged);
  const revealRole = v.hanged && (g.known[v.hanged]);
  return `<div class="screen">
    ${topBar(`<span class="chip">KẾT QUẢ PHIẾU · NGÀY ${g.day}</span>`)}
    <h1 class="mt16" style="font-size:32px">${v.hanged ? (v.saved ? `${pname(v.hanged)} bị treo… nhưng sống sót!` : `Làng treo cổ<br><span style="color:#FFB877">${pname(v.hanged)}</span>.`) : esc(v.reason)}</h1>
    <div class="card mt12 col" style="gap:10px">${rows.map(([id, k]) => `<div class="row">${avatar(id, 'sm')}<span style="width:56px;font-size:14px;font-weight:700;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">${pname(id)}</span><div class="bar"><div style="width:${(k / max) * 100}%"></div></div><span class="small muted" style="width:52px;text-align:right">${k} phiếu</span></div>`).join('')}
      <div class="row"><span class="avatar sm" style="background:none;border:1.5px dashed #3A3A4C"></span><span style="width:56px;font-size:14px;font-weight:700" class="muted">Bỏ qua</span><div class="bar"><div style="width:${(v.skip / max) * 100}%;background:#3A3A4C"></div></div><span class="small muted" style="width:52px;text-align:right">${v.skip} phiếu</span></div></div>
    ${v.votes ? `<div class="card mt8 small muted" style="line-height:1.6">${Object.entries(v.votes).map(([a, b]) => `${pname(a)} → ${b === 'skip' ? 'bỏ qua' : pname(b)}`).join(' · ')}</div>` : ''}
    ${v.lastWordsUntil && v.lastWordsUntil > now() ? `<div class="card moon row mt12">${SVG.mic}<div class="grow"><b>Lời trăng trối</b> <span class="muted">của ${pname(v.hanged)}</span></div>${timer(v.lastWordsUntil, 'h2 yellow')}</div>` : ''}
    ${revealRole ? `<div class="card ${ROLES[revealRole].team === 'wolf' ? 'red' : 'blue'} col center mt12" style="border-width:2px"><div class="label">${v.saved ? 'Lộ vai' : 'Lật vai'}</div>${roleImg(revealRole, 90)}<div class="h2 mt4">${pname(v.hanged)} là <span class="${ROLES[revealRole].team === 'wolf' ? 'red' : 'blue'}">${ROLES[revealRole].name}</span></div>${v.saved ? '<div class="small muted mt4">Không chết, nhưng mất quyền bỏ phiếu.</div>' : ''}</div>` : ''}
    ${v.deaths.filter(d => d.cause === 'love').map(d => `<div class="card red mt8 small">${pname(d.id)} chết theo người yêu.</div>`).join('')}
    <div class="grow" style="min-height:12px"></div>
    ${hostOr(`${SVG.moon} TIẾP TỤC`, 'Chờ chủ phòng tiếp tục…', 'voteResult')}
  </div>`;
}

function resultScreen() {
  const g = G(), w = g.winner, roles = g.rolesAll || {};
  const wolfWin = w.team === 'wolf';
  const heroRole = { wolf: 'wolf', town: 'villager', solo: 'white', lovers: 'cupid', none: 'villager' }[w.team];
  const iWon = w.winners.includes(meId());
  return `<div class="screen">
    <div class="row" style="gap:16px;margin-top:18px"><div style="width:96px;height:96px;border-radius:50%;background:var(--moon);box-shadow:0 0 0 8px ${wolfWin ? '#2A0E13' : '#172338'},0 0 0 16px ${wolfWin ? '#160A0E' : '#101826'};display:flex;align-items:center;justify-content:center;flex-shrink:0">${roleImg(heroRole, 86)}</div>
      <div style="margin-left:6px"><div class="label" style="color:${iWon ? 'var(--green)' : 'var(--blood-soft)'}">${iWon ? 'BẠN THẮNG!' : 'BẠN THUA'} · SAU NGÀY ${g.day}</div><h1 style="font-size:32px">${esc(w.text)}</h1></div></div>
    <div class="card mt20" style="padding:6px 14px">${R().players.map((p, i, arr) => { const r = roles[p.id]; const turned = g.turnedAll?.[p.id]; return `<div class="row" style="height:46px;border-bottom:${i < arr.length - 1 ? '1px solid #1F1F2A' : 'none'}">${avatar(p.id, 'sm')}<span class="grow" style="font-size:14px;font-weight:600;color:${alive(p.id) ? 'var(--text)' : '#8A8898'}">${esc(p.name)}${alive(p.id) ? '' : ' · đã chết'}${g.lovers?.includes(p.id) ? ' ♥' : ''}${w.winners.includes(p.id) ? ' <span class="tiny green">THẮNG</span>' : ''}</span><span class="small" style="font-weight:700;color:${(turned || ROLES[r].team === 'wolf') ? 'var(--blood-text)' : ROLES[r].team === 'solo' ? '#E8E3D3' : 'var(--town)'}">${ROLES[r].name}${turned ? ' → Sói' : ''}</span>${roleImg(r, 32)}</div>`; }).join('')}</div>
    <div class="grow" style="min-height:14px"></div>
    ${isHost() ? '<button class="btn primary" data-act="restart">CHƠI VÁN MỚI</button>' : '<div class="btn wait">Chờ chủ phòng mở ván mới…</div>'}
    <button class="btn ghost mt8" style="height:48px" data-act="step" data-v="timeline">Xem diễn biến từng đêm</button>
    <button class="linkbtn" data-act="quit">Rời phòng</button>
  </div>`;
}

function timelineScreen() {
  const g = G(), items = [];
  let last = '';
  for (const e of g.log) {
    const head = `${e.night ? 'ĐÊM' : 'NGÀY'} ${e.day}`;
    if (head !== last) { items.push(`<div class="row mt12 tiny" style="font-weight:700;letter-spacing:1.5px;color:${e.night ? 'var(--night-text)' : 'var(--moon)'}"><span style="width:8px;height:8px;border-radius:50%;background:currentColor"></span>${head}</div>`); last = head; }
    const iconId = Object.keys(ROLES).find(k => ROLES[k].icon === e.icon) || 'villager';
    items.push(`<div class="timeline-item mt4"><div class="card ${e.tone === 'bad' ? 'red' : e.tone === 'good' ? 'green' : ''} row" style="padding:8px 10px;gap:10px;border-radius:14px">${roleImg(iconId, 34)}<div class="small" style="line-height:1.4">${esc(e.text)}</div></div></div>`);
  }
  return `<div class="screen"><div class="row">${backBtn('step', 'result')}<h1 style="font-size:26px">Diễn biến ván</h1></div>${items.join('')}
    <div class="grow" style="min-height:14px"></div>${isHost() ? '<button class="btn primary" data-act="restart">CHƠI VÁN MỚI</button>' : ''}</div>`;
}

// ---------------------------------------------------------------- sheets
function sheet() {
  const s = S.ui.sheet;
  if (!s) return '';
  let inner = '';
  if (s === 'role') inner = roleDetail(S.ui.sheetRole);
  else if (s === 'library') inner = `<div class="row between"><div class="h2">Thư viện vai</div><button class="iconbtn" data-act="closeSheet" aria-label="Đóng">${SVG.close}</button></div><div class="list mt12">${ROLE_ORDER.map(id => roleRow(id)).join('')}</div>`;
  else if (s === 'roles') inner = rolesInGame();
  return `<div class="sheet-wrap" data-act="closeSheet" data-self="1"><div class="sheet" role="dialog" aria-modal="true">${inner}</div></div>`;
}

function roleDetail(id) {
  const r = ROLES[id];
  return `<div class="row between"><button class="iconbtn" data-act="${S.ui.sheetBack ? 'sheet' : 'closeSheet'}" data-v="${S.ui.sheetBack || ''}" aria-label="Quay lại">${SVG.back}</button><button class="iconbtn" data-act="closeSheet" aria-label="Đóng">${SVG.close}</button></div>
    <div class="card ${r.team === 'wolf' ? 'red' : r.team === 'town' ? 'blue' : ''} col center mt12" style="padding:18px">${roleImg(id, 130, r.name)}<div class="h1 mt8" style="font-size:36px">${r.name}</div>
      <div class="row mt8" style="gap:6px;flex-wrap:wrap;justify-content:center">${teamTag(id)}<span class="tag" style="color:var(--night-text);background:#17162A">${esc(r.when.toUpperCase())}</span></div></div>
    <div class="label mt16">Chức năng</div><p style="margin:6px 0 0;line-height:1.55">${esc(r.ability)}</p>
    ${r.tips.length ? `<div class="label mt16">Mẹo chơi</div>${r.tips.map(t => `<div class="row small mt4" style="align-items:flex-start;gap:8px;color:#C8C6D2;line-height:1.5"><span class="yellow">•</span>${esc(t)}</div>`).join('')}` : ''}
    ${r.watch.length ? `<div class="label mt16">Cẩn thận với</div><div class="list mt8">${r.watch.map(w => `<button class="listitem" style="min-height:52px" data-act="role" data-v="${w}">${roleImg(w, 36)}<span class="small"><b>${ROLES[w].name}</b></span></button>`).join('')}</div>` : ''}`;
}

function rolesInGame() {
  const room = R(), g = G(), m = M(), counts = room.config.roles;
  const deadByRole = {};
  if (g) for (const [id, r] of Object.entries(g.known || {})) if (!g.alive[id]) deadByRole[r] = (deadByRole[r] || 0) + 1;
  const mine = m ? `<button class="card ${m.team === 'wolf' ? 'red' : 'blue'} row mt12" style="width:100%;text-align:left;gap:10px" data-act="showRole">${S.ui.showRole ? roleImg(m.turned ? 'half' : m.role, 44) : '<span class="avatar" style="background:#26262E;color:#A09EAD">?</span>'}<span class="grow"><span class="label">Vai của bạn · chạm để ${S.ui.showRole ? 'ẩn' : 'xem'}</span><br><b>${S.ui.showRole ? `${ROLES[m.role].name}${m.turned ? ' (đã hóa Sói)' : ''}${m.pack ? ` · ${m.role === 'traitor' ? 'Sói' : 'đồng bọn'}: ${m.pack.map(pname).join(', ') || 'không'}` : ''}${m.lover ? ` · ♥ ${pname(m.lover)}` : ''}` : '••••••'}</b></span></button>
    ${S.ui.showRole && (m.notes || []).length ? `<div class="card night mt8"><div class="label purple">Sổ tay của bạn</div>${m.notes.map(n => `<div class="small mt4">Ngày ${n.day}: ${esc(n.text)}</div>`).join('')}</div>` : ''}` : '';
  return `<div class="row between"><div class="h2">Vai trong ván này</div><button class="iconbtn" data-act="closeSheet" aria-label="Đóng">${SVG.close}</button></div>
    <div class="small muted mt4">Ai giữ vai nào thì không ai biết. Đây chỉ là danh sách vai.</div>
    ${mine}
    ${g?.clues?.length ? cluesCard() : ''}
    <div class="list mt12">${ROLE_ORDER.filter(id => counts[id]).map(id => `<button class="listitem" data-act="role" data-v="${id}" data-back="roles" style="${deadByRole[id] >= counts[id] ? 'opacity:.6' : ''}">${roleImg(id, 48)}<span class="grow" style="min-width:0"><span class="row" style="gap:8px"><b>${ROLES[id].name}</b><span class="small yellow" style="font-weight:700">×${counts[id]}</span>${teamTag(id)}</span><span class="small muted" style="display:block;margin-top:3px;line-height:1.4">${esc(ROLES[id].ability)}</span>${deadByRole[id] ? `<span class="tag" style="color:var(--blood-soft);background:#2A0E13;display:inline-block;margin-top:6px">${deadByRole[id]} đã chết</span>` : ''}</span></button>`).join('')}</div>`;
}

// ---------------------------------------------------------------- timers & QR
function fmt(ms) { const s = Math.max(0, Math.ceil(ms / 1000)); return s >= 60 ? `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}` : `0:${String(s).padStart(2, '0')}`; }
function tickTimers() {
  const t = now();
  document.querySelectorAll('[data-deadline]').forEach(el => { el.textContent = fmt(Number(el.dataset.deadline) - t); });
  document.querySelectorAll('[data-bar]').forEach(el => { const left = Math.max(0, Number(el.dataset.bar) - t), total = Number(el.dataset.total) * 1000; el.style.width = `${Math.min(100, (left / total) * 100)}%`; });
  document.querySelectorAll('[data-ring]').forEach(el => { const left = Math.max(0, Number(el.dataset.ring) - t), total = Number(el.dataset.total) * 1000; el.setAttribute('stroke-dasharray', `${(left / total) * 578} 578`); });
}
function drawQR() {
  const box = document.getElementById('qr');
  if (!box || !window.qrcode || !R()) return;
  try {
    const q = window.qrcode(0, 'M');
    q.addData(`${location.origin}/?room=${R().code}`);
    q.make();
    box.innerHTML = q.createSvgTag({ cellSize: 4, margin: 0, scalable: true });
  } catch { box.textContent = R().code; }
}

// ---------------------------------------------------------------- events
async function enter(kind) {
  const name = S.ui.name.trim();
  if (!name) { toast('Hãy nhập tên của bạn.'); return; }
  if (kind === 'join' && !/^\d{4}$/.test(S.ui.joinCode)) { toast('Mã phòng gồm 4 chữ số.'); return; }
  try {
    const d = await api('POST', { op: kind, name, color: S.ui.color, code: S.ui.joinCode });
    remember(d.room.code, d.token);
    apply(d.room);
  } catch (e) { toast(e.message); }
}

const handlers = {
  tab: v => { S.ui.tab = v; render(); },
  color: v => { S.ui.color = v; render(); },
  filter: v => { S.ui.filter = v; render(); },
  create: () => enter('create'),
  join: () => enter('join'),
  reload: () => location.reload(),
  role: (v, el) => { S.ui.sheetBack = el.dataset.back || (S.ui.sheet === 'library' ? 'library' : S.ui.sheet === 'roles' ? 'roles' : ''); S.ui.sheet = 'role'; S.ui.sheetRole = v; render(); },
  sheet: v => { S.ui.sheet = v || null; S.ui.sheetBack = ''; render(); },
  closeSheet: (v, el, ev) => { if (el.dataset.self && ev.target !== el) return; S.ui.sheet = null; render(); },
  showRole: () => { S.ui.showRole = !S.ui.showRole; render(); },
  step: v => { if (v === 'result') v = 'lobby'; S.ui.step = v; S.ui.seatSel = null; render(); window.scrollTo(0, 0); },
  rolesTab: v => { S.ui.rolesTab = v; render(); },
  copy: async () => { const link = `${location.origin}/?room=${R().code}`; try { await navigator.clipboard.writeText(link); toast('Đã sao chép link mời.', true); } catch { toast(link, true); } },
  leave: async () => { if (!confirm('Rời phòng này?')) return; try { await api('POST', { op: 'leave', code: S.code }); } catch { /* host may not leave */ } forget(); },
  quit: () => forget(),
  kick: v => { if (confirm(`Mời ${player(v)?.name} ra khỏi phòng?`)) send('kick', { playerId: v }); },
  seat: v => {
    const i = Number(v), sel = S.ui.seatSel;
    if (sel === null || sel === undefined) { S.ui.seatSel = i; render(); return; }
    if (sel === i) { S.ui.seatSel = null; render(); return; }
    const order = R().players.map(p => p.id);
    if (sel === 0 || i === 0) { toast('Ghế 1 luôn là máy chủ phòng.'); S.ui.seatSel = null; render(); return; }
    [order[sel], order[i]] = [order[i], order[sel]];
    S.ui.seatSel = null;
    send('seats', { order });
  },
  seatShuffle: () => { const ids = R().players.map(p => p.id), rest = ids.slice(1); for (let i = rest.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [rest[i], rest[j]] = [rest[j], rest[i]]; } send('seats', { order: [ids[0], ...rest] }); },
  seatReverse: () => { const ids = R().players.map(p => p.id); send('seats', { order: [ids[0], ...ids.slice(1).reverse()] }); },
  style: v => send('config', { patch: { style: v, rolesAuto: true } }),
  count: (v, el) => { const roles = { ...R().config.roles }; roles[v] = Math.max(0, (roles[v] || 0) + Number(el.dataset.d)); send('config', { patch: { roles } }); },
  cfg: (v, el) => { const k = el.dataset.k; const val = ['discussSec', 'nightSec', 'voteSec'].includes(k) ? Number(v) : v; send('config', { patch: { [k]: val } }); },
  toggle: v => send('config', { patch: { [v]: !R().config[v] } }),
  speech: () => { S.ui.speech = !S.ui.speech; store.set('masoi:speech', S.ui.speech); if (S.ui.speech) say('Xin chào, tôi là quản trò Bella.'); render(); },
  start: () => { S.ui.step = 'lobby'; say('Bắt đầu ván mới.'); send('start'); },
  seen: () => send('day', { kind: 'seen' }),
  next: v => send('next', { phase: v }),
  restart: () => { S.ui.step = 'lobby'; send('restart'); },
  answer: (v, el) => send('night', { kind: 'answer', index: Number(el.dataset.i), choice: Number(v) }),
  poisonOpen: () => { S.ui.poison = !S.ui.poison; render(); },
  night: (v, el) => {
    const k = el.dataset.k, a = M().night?.act || {};
    if (k === 'done') return send('night', { kind: 'done' });
    if (k === 'suspect') return send('night', { kind: 'suspect', target: M().night.suspect === v ? null : v });
    if (k === 'pair') { let pair = a.pair || []; pair = pair.includes(v) ? pair.filter(x => x !== v) : [...pair, v].slice(-2); return send('night', { kind: 'pair', pair }); }
    if (k === 'curse' || k === 'mask' || k === 'heal') return send('night', { kind: k, on: v === '1' });
    if (k === 'shoot') return send('day', { kind: 'shoot', target: v });
    const current = k === 'poison' ? a.poison : k === 'whiteKill' ? a.whiteKill : a.target;
    return send('night', { kind: k, target: v === '' || current === v ? null : v });
  },
  shoot: v => send('day', { kind: 'shoot', target: v || null }),
  hint: () => send('hint'),
  cipherSend: () => { if (!S.ui.cipher.trim()) { toast('Hãy nhập đáp án.'); return; } send('day', { kind: 'cipher', answer: S.ui.cipher }); },
  speak: () => send('day', { kind: 'speak' }),
  early: () => send('day', { kind: 'earlyVote', on: !G().discussion.earlyMe }),
  voteSel: v => { S.ui.vote = v; send('day', { kind: 'vote', target: v }); },
  voteLock: () => { const t = S.ui.vote ?? G().vote.mine; if (!t) return; S.ui.vote = undefined; send('day', { kind: 'vote', target: t, lock: true }); }
};

document.addEventListener('click', ev => {
  const el = ev.target.closest('[data-act]');
  if (!el || el.disabled) return;
  const fn = handlers[el.dataset.act];
  if (fn) { ev.preventDefault(); fn(el.dataset.v, el, ev); }
});
document.addEventListener('input', ev => {
  const k = ev.target.dataset?.input;
  if (!k) return;
  let v = ev.target.value;
  if (k === 'joinCode') { v = v.replace(/\D/g, '').slice(0, 4); ev.target.value = v; }
  S.ui[k] = v;
});
document.addEventListener('keydown', ev => {
  if (ev.key !== 'Enter') return;
  const k = ev.target.dataset?.input;
  if (k === 'cipher') handlers.cipherSend();
  else if (k === 'name' || k === 'joinCode') enter(S.ui.tab === 'join' ? 'join' : 'create');
});
// hold to reveal the role card
const holdOn = ev => { if (ev.target.closest('[data-hold]') && !S.ui.peek) { S.ui.peek = true; S.ui.peeked = true; render(); } };
const holdOff = () => { if (S.ui.peek) { S.ui.peek = false; render(); } };
document.addEventListener('pointerdown', holdOn);
document.addEventListener('pointerup', holdOff);
document.addEventListener('pointercancel', holdOff);
document.addEventListener('contextmenu', ev => { if (ev.target.closest('[data-hold]')) ev.preventDefault(); });
document.addEventListener('visibilitychange', () => { if (!document.hidden) poll(); });

setInterval(tickTimers, 500);
setInterval(poll, 1500);
render();
if (S.code) poll();
