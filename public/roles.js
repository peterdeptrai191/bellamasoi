// Shared by the server (lib/engine.js) and the browser (public/app.js). Pure data + pure helpers only.

export const ROLES = {
  wolf: {
    name: 'Sói', team: 'wolf', icon: 'wolf', when: 'Đêm · lượt 1',
    ability: 'Mỗi đêm cả bầy chọn chung 1 người để cắn. Thấy mặt đồng bọn.',
    tips: ['Đừng bảo vệ đồng bọn quá lộ liễu khi bỏ phiếu.', 'Thử nhận vai giả để làm rối Tiên tri.'],
    watch: ['seer', 'guard']
  },
  curse: {
    name: 'Sói Nguyền', team: 'wolf', icon: 'curse-wolf', when: 'Đêm · lượt 1',
    ability: 'Cắn cùng bầy. Một lần trong ván được nguyền: đêm đó Tiên tri soi Sói sẽ thấy "Dân".',
    tips: ['Dùng lời nguyền khi đoán Tiên tri sắp soi đồng bọn.'],
    watch: ['seer']
  },
  mask: {
    name: 'Sói Ngụy trang', team: 'wolf', icon: 'mask-wolf', when: 'Đêm · lượt 1',
    ability: 'Cắn cùng bầy. Một lần trong ván được xóa manh mối buổi sáng hôm sau.',
    tips: ['Xóa manh mối vào đêm làng sắp khoanh vùng được bầy Sói.'],
    watch: []
  },
  traitor: {
    name: 'Kẻ Phản Bội', team: 'wolf', icon: 'traitor', when: 'Không hành động',
    ability: 'Biết ai là Sói, nhưng Sói không biết hắn. Tiên tri soi ra "Dân". Thắng cùng phe Sói, nhưng khi đếm người còn sống thì tính là Dân.',
    tips: ['Bênh vực Sói một cách khéo léo, hoặc đứng ra nhận vai giả.'],
    watch: ['seer']
  },
  white: {
    name: 'Sói Trắng', team: 'solo', icon: 'white-wolf', when: 'Đêm · lượt 1 + lượt 2 (đêm chẵn)',
    ability: 'Cắn cùng bầy, bầy tưởng là Sói thường. Mỗi đêm chẵn được giết riêng 1 con Sói. Thắng khi là người duy nhất còn sống.',
    tips: ['Đừng giết Sói quá sớm, bạn vẫn cần bầy để loại bớt dân.'],
    watch: ['seer', 'hunter']
  },
  villager: {
    name: 'Dân làng', team: 'town', icon: 'villager', when: 'Ban ngày',
    ability: 'Không có năng lực đêm. Giải đố, suy luận và bỏ phiếu treo Sói.',
    tips: ['Giải đố đêm thật chuẩn để làng có manh mối.', 'Để ý ai vote theo số đông vào phút cuối.'],
    watch: []
  },
  seer: {
    name: 'Tiên tri', team: 'town', icon: 'seer', when: 'Đêm · lượt 1',
    ability: 'Mỗi đêm soi 1 người. Chỉ mình bạn biết người đó có phải Sói hay không.',
    tips: ['Đừng lộ vai quá sớm, Sói sẽ cắn bạn đầu tiên.', 'Soi người nói nhiều nhất hoặc im lặng nhất.'],
    watch: ['curse', 'traitor']
  },
  guard: {
    name: 'Bảo vệ', team: 'town', icon: 'guard', when: 'Đêm · lượt 1',
    ability: 'Mỗi đêm che 1 người khỏi Sói. Không được che cùng 1 người 2 đêm liền. Được tự che mình.',
    tips: ['Che người vừa tự nhận là Tiên tri.'],
    watch: []
  },
  witch: {
    name: 'Phù thủy', team: 'town', icon: 'witch', when: 'Đêm · lượt 2',
    ability: 'Biết ai bị Sói cắn. Có 1 bình cứu và 1 bình độc, mỗi bình dùng 1 lần. Chỉ được tự cứu mình ở đêm 1.',
    tips: ['Giữ bình độc tới khi chắc chắn ai là Sói.'],
    watch: []
  },
  hunter: {
    name: 'Thợ săn', team: 'town', icon: 'hunter', when: 'Khi chết',
    ability: 'Khi chết (vì bất kỳ lý do gì) được kéo theo 1 người.',
    tips: ['Nhớ sẵn người bạn nghi nhất để bắn khi cần.'],
    watch: []
  },
  elder: {
    name: 'Già làng', team: 'town', icon: 'elder', when: 'Không hành động',
    ability: 'Chịu được 1 lần Sói cắn. Bị treo cổ hoặc bị đầu độc thì chết luôn.',
    tips: ['Bạn có thể đứng ra làm mồi nhử cho Sói.'],
    watch: ['witch']
  },
  fool: {
    name: 'Thằng Ngốc', team: 'town', icon: 'fool', when: 'Ban ngày',
    ability: 'Lần đầu bị treo cổ thì không chết: lật vai và mất quyền bỏ phiếu. Bị Sói cắn vẫn chết bình thường.',
    tips: ['Hành động đáng ngờ một chút để Sói không thèm cắn bạn.'],
    watch: []
  },
  cupid: {
    name: 'Cupid', team: 'town', icon: 'cupid', when: 'Đêm 1',
    ability: 'Đêm 1 ghép đôi 2 người (được ghép cả chính mình). Một người chết thì người kia chết theo.',
    tips: ['Cặp đôi khác phe sẽ thành phe thứ ba: thắng khi chỉ còn 2 người.'],
    watch: []
  },
  half: {
    name: 'Bán Sói', team: 'town', icon: 'half-wolf', when: 'Bị động',
    ability: 'Là Dân, nhưng nếu bị Sói cắn thì hóa Sói thay vì chết. Sáng hôm đó không ai chết.',
    tips: ['Nếu đã hóa Sói, hãy giữ nguyên cách nói chuyện như trước.'],
    watch: []
  }
};

export const ROLE_ORDER = ['wolf', 'curse', 'mask', 'traitor', 'white', 'villager', 'seer', 'guard', 'witch', 'hunter', 'elder', 'fool', 'cupid', 'half'];
export const TEAM_LABEL = { wolf: 'PHE SÓI', town: 'PHE DÂN', solo: 'PHE RIÊNG' };
export const MIN_PLAYERS = 4;
export const MAX_PLAYERS = 18;

// Balance weights (same idea as the design's balance bar): share of "town power".
const WEIGHT = { wolf: 3, curse: 3.5, mask: 3.3, traitor: 2, white: 2.5, villager: 1, seer: 2.2, guard: 1.6, witch: 2, hunter: 1.4, elder: 1.3, fool: 1.1, cupid: 1, half: 0.6 };
export function balance(counts) {
  let town = 0, wolf = 0;
  for (const [id, n] of Object.entries(counts || {})) {
    if (!ROLES[id] || !n) continue;
    if (ROLES[id].team === 'town') town += n * WEIGHT[id]; else wolf += n * WEIGHT[id];
  }
  const pct = town + wolf > 0 ? Math.round((town / (town + wolf)) * 100) : 50;
  const label = pct > 66 ? 'Lợi Dân nhiều' : pct > 58 ? 'Hơi lợi Dân' : pct >= 46 ? 'Cân bằng' : pct >= 38 ? 'Hơi lợi Sói' : 'Lợi Sói nhiều';
  return { pct, label };
}
export const totalRoles = counts => Object.values(counts || {}).reduce((a, b) => a + (Number(b) || 0), 0);

export const STYLES = {
  balanced: { label: 'Cân bằng', desc: 'Đủ vai lấy thông tin và vai bảo vệ, hai phe ngang tay. Hợp với nhóm đã chơi vài lần.' },
  newbie: { label: 'Người mới', desc: 'Ít vai, luật đơn giản, dễ nhớ. Hợp cho ván đầu tiên của cả nhóm.' },
  chaos: { label: 'Hỗn loạn', desc: 'Nhiều vai bất ngờ: tình yêu, nguyền rủa, hóa Sói. Ván nhanh và khó đoán.' }
};

// Suggested role set for n players in a style. Always sums to n.
export function suggestRoles(n, style = 'balanced') {
  n = Math.max(MIN_PLAYERS, Math.min(MAX_PLAYERS, Number(n) || 0));
  const wolves = Math.max(1, Math.round(n / 4));
  const c = {};
  const add = (id, k = 1) => { c[id] = (c[id] || 0) + k; };
  let specials;
  if (style === 'newbie') {
    add('wolf', wolves);
    specials = ['seer', 'guard'];
    if (n >= 9) specials.push('witch');
    if (n >= 12) specials.push('hunter');
  } else if (style === 'chaos') {
    const pack = [];
    pack.push('curse');
    if (n >= 10) pack.push('mask');
    if (n >= 14) pack.push('white');
    const plain = Math.max(0, wolves - pack.length);
    if (plain) add('wolf', plain);
    pack.slice(0, wolves).forEach(id => add(id));
    if (n >= 8) { add('wolf', 0); }
    specials = ['seer', 'witch', 'cupid', 'fool', 'half'];
    if (n >= 9) specials.push('hunter');
    if (n >= 10) specials.push('guard');
    if (n >= 12) specials.push('traitor', 'elder');
  } else {
    add('wolf', wolves);
    specials = ['seer', 'guard', 'witch', 'hunter'];
    if (n >= 10) specials.push('elder');
    if (n >= 12) specials.push('cupid', 'fool');
    if (n >= 15) specials.push('curse', 'traitor');
  }
  for (const id of specials) { if (totalRoles(c) < n - 1) add(id); }
  // a curse wolf in the balanced 15+ set replaces a plain wolf
  if (style === 'balanced' && c.curse && c.wolf > 1) c.wolf -= 1;
  const rest = n - totalRoles(c);
  if (rest > 0) add('villager', rest);
  for (const k of Object.keys(c)) if (!c[k]) delete c[k];
  return c;
}

// The killing pack (who wakes up to bite) — not the traitor, who never wakes.
export const isPackRole = id => id === 'wolf' || id === 'curse' || id === 'mask' || id === 'white';
