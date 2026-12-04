// Night riddles (multiple choice) and morning ciphers that hide a light clue.
// A clue never names a player: it only narrows by seat parity, seat range, adjacency or counts.

export const NIGHT_PUZZLES = {
  easy: [
    { q: 'Tháng nào có 28 ngày?', o: ['Tháng 2', 'Tất cả các tháng', 'Tháng 2 năm nhuận', 'Không tháng nào'], a: 1 },
    { q: 'Bố của Lan có 3 cô con gái: Nhất, Nhì và…?', o: ['Ba', 'Lan', 'Út', 'Tư'], a: 1 },
    { q: 'Đang chạy thi, bạn vượt người thứ 2. Giờ bạn đứng thứ mấy?', o: ['Thứ 1', 'Thứ 2', 'Thứ 3', 'Không biết'], a: 1 },
    { q: 'Bốn góc phòng, mỗi góc 1 con mèo, mỗi con thấy 3 con. Có mấy con mèo?', o: ['4', '12', '16', '3'], a: 0 },
    { q: '1, 2, 4, 8, 16, … số tiếp theo?', o: ['24', '30', '32', '36'], a: 2 },
    { q: 'Cái gì càng lau càng ướt?', o: ['Cái khăn', 'Cái bàn', 'Sàn nhà', 'Cái gương'], a: 0 },
    { q: 'Con gì đầu dê mình ốc?', o: ['Con dốc', 'Con dê', 'Con ốc', 'Con sên'], a: 0 },
    { q: 'Có 10 con chim trên cành, bắn rơi 1 con. Trên cành còn mấy con?', o: ['9', '10', '0', '1'], a: 2 }
  ],
  mid: [
    { q: '2, 3, 5, 9, 17, … số tiếp theo?', o: ['31', '33', '34', '25'], a: 1 },
    { q: '1, 1, 2, 3, 5, 8, … số tiếp theo?', o: ['11', '12', '13', '14'], a: 2 },
    { q: 'Một con ốc leo giếng sâu 10m: ngày leo 3m, đêm tụt 2m. Ngày thứ mấy lên tới miệng giếng?', o: ['7', '8', '10', '9'], a: 1 },
    { q: 'Một quả trứng luộc 5 phút. Luộc 3 quả cùng lúc mất mấy phút?', o: ['15', '5', '10', '3'], a: 1 },
    { q: 'Hôm qua của ngày mai là ngày nào?', o: ['Hôm qua', 'Hôm nay', 'Ngày mai', 'Ngày kia'], a: 1 },
    { q: 'Có 3 quả táo, bạn lấy đi 2 quả. Bạn có mấy quả?', o: ['1', '2', '3', '0'], a: 1 },
    { q: '3, 6, 11, 18, 27, … số tiếp theo?', o: ['36', '38', '40', '35'], a: 1 },
    { q: '100 ngày sau một ngày thứ Hai là thứ mấy?', o: ['Thứ Ba', 'Thứ Tư', 'Thứ Năm', 'Thứ Sáu'], a: 1 },
    { q: 'Một sợi dây cắt 4 nhát thẳng thì được mấy đoạn?', o: ['4', '5', '6', '8'], a: 1 }
  ],
  hard: [
    { q: '2, 6, 12, 20, 30, … số tiếp theo?', o: ['40', '42', '44', '36'], a: 1 },
    { q: 'Cây nến cháy hết trong 1 giờ. Thắp 2 cây cùng lúc, bao lâu thì cả 2 cùng tắt?', o: ['2 giờ', '1 giờ', '30 phút', '1,5 giờ'], a: 1 },
    { q: 'Gấp tờ giấy làm đôi 3 lần rồi đục 1 lỗ. Mở ra có mấy lỗ?', o: ['3', '6', '8', '9'], a: 2 },
    { q: 'Một cây bút và cục tẩy giá 11 nghìn. Bút đắt hơn tẩy 10 nghìn. Cục tẩy giá bao nhiêu?', o: ['1 nghìn', '500 đồng', '1,5 nghìn', '2 nghìn'], a: 1 },
    { q: '5 máy làm 5 sản phẩm trong 5 phút. 100 máy làm 100 sản phẩm mất mấy phút?', o: ['100', '20', '5', '1'], a: 2 },
    { q: 'Lúc 3 giờ đúng, kim giờ và kim phút tạo góc bao nhiêu độ?', o: ['45°', '90°', '120°', '180°'], a: 1 },
    { q: '1, 4, 9, 16, 25, … số tiếp theo?', o: ['30', '35', '36', '49'], a: 2 },
    { q: 'Một hồ sen mỗi ngày nở gấp đôi, ngày 30 kín hồ. Ngày nào kín nửa hồ?', o: ['15', '29', '20', '28'], a: 1 },
    { q: 'A nói: "B nói dối". B nói: "C nói dối". C nói: "A và B đều nói dối". Ai nói thật?', o: ['A', 'B', 'C', 'Không ai'], a: 1 }
  ]
};

export function pickNightPuzzles(level, rand = Math.random) {
  const bank = NIGHT_PUZZLES[level] || NIGHT_PUZZLES.mid;
  const i = Math.floor(rand() * bank.length);
  let j = Math.floor(rand() * (bank.length - 1));
  if (j >= i) j++;
  return [bank[i], bank[j]];
}

// ---------- morning cipher ----------
const strip = s => String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/đ/g, 'd').replace(/Đ/g, 'D').replace(/\s+/g, '').toUpperCase();
export const sameAnswer = (a, b) => strip(a) === strip(b) && strip(a).length > 0;

const reverseSpaced = w => [...w].reverse().join(' ');

function mathFor(n, rand) {
  // a small expression that evaluates to n (n >= 0)
  const a = 2 + Math.floor(rand() * 4), b = 2 + Math.floor(rand() * 3);
  const prod = a * b;
  const diff = prod - n;
  if (diff >= 0) return `${a} × ${b} − ${diff}`;
  return `${a} × ${b} + ${-diff}`;
}

// ctx: { seats: [{id, seat, alive}], wolves: [ids of alive pack wolves], victimSeat, wokeCount, n }
// returns a cipher or null when no clue fits
export function makeCipher(ctx, day, rand = Math.random) {
  const { seats, wolves, n } = ctx;
  if (!wolves.length) return null;
  const seatOf = id => seats.find(s => s.id === id).seat;
  const wSeats = wolves.map(seatOf);
  const adjacent = (x, y) => Math.abs(x - y) === 1 || Math.abs(x - y) === n - 1;
  const options = [];

  // parity
  const hasEven = wSeats.some(s => s % 2 === 0), hasOdd = wSeats.some(s => s % 2 === 1);
  const parityWord = hasEven && hasOdd ? (rand() < 0.5 ? 'CHẴN' : 'LẺ') : hasEven ? 'CHẴN' : 'LẺ';
  options.push({ kind: 'word', word: parityWord, template: 'Có ít nhất 1 Sói ngồi ở ghế số ___.', easy: true });

  // seat range (two halves)
  const half = Math.floor(n / 2);
  const inFirst = wSeats.some(s => s >= 1 && s <= half);
  const inSecond = wSeats.some(s => s > half);
  const pickFirst = inFirst && inSecond ? rand() < 0.5 : inFirst;
  const lo = pickFirst ? 1 : half + 1, hi = pickFirst ? half : n;
  const anchor = lo + Math.floor(rand() * (hi - lo + 1));
  options.push({ kind: 'range', number: anchor, lo, hi, template: `Có ít nhất 1 Sói ngồi trong nửa bàn chứa ghế số ___ (nửa 1–${half} hoặc ${half + 1}–${n}).`, reveal: `Có ít nhất 1 Sói ngồi trong các ghế ${lo}–${hi}.` });

  // adjacency (needs 2+ wolves)
  if (wSeats.length >= 2) {
    let any = false;
    for (let i = 0; i < wSeats.length; i++) for (let j = i + 1; j < wSeats.length; j++) if (adjacent(wSeats[i], wSeats[j])) any = true;
    options.push({ kind: 'word', word: any ? 'CÓ' : 'KHÔNG', template: 'Hai con Sói ___ ngồi cạnh nhau.', reveal: any ? 'Có ít nhất 2 con Sói ngồi cạnh nhau.' : 'Hai con Sói KHÔNG ngồi cạnh nhau.' });
  }

  // neighbours of last night's victim
  if (ctx.victimSeat) {
    const near = wSeats.some(s => adjacent(s, ctx.victimSeat));
    options.push({ kind: 'word', word: near ? 'CÓ' : 'KHÔNG', template: 'Sói ___ ngồi sát nạn nhân đêm qua.', reveal: near ? 'Có Sói ngồi ngay cạnh nạn nhân đêm qua.' : 'Không có Sói nào ngồi ngay cạnh nạn nhân đêm qua.' });
  }

  // how many people woke up last night
  if (ctx.wokeCount > 0) {
    options.push({ kind: 'number', number: ctx.wokeCount, template: 'Đêm qua có ___ người thức dậy làm nhiệm vụ.', reveal: `Đêm qua có ${ctx.wokeCount} người thức dậy làm nhiệm vụ.` });
  }

  const pool = day <= 1 ? options.filter(o => o.kind !== 'range') : options;
  const pick = pool[Math.floor(rand() * pool.length)];
  return encode(pick, rand);
}

function encode(c, rand) {
  if (c.kind === 'word') {
    const style = rand();
    let prompt, hint;
    if (style < 0.5) {
      prompt = `Đọc ngược mật mã: ${reverseSpaced(c.word)}`;
      hint = 'Đọc các chữ cái từ phải sang trái.';
    } else {
      const firstWords = {
        'KHÔNG': 'Khỉ · Hổ · Ông · Ngựa · Gà',
        'CÓ': 'Cáo · Ó',
        'CHẴN': 'Cá · Hươu · Ăn · Nai',
        'LẺ': 'Lúa · Ẻ'
      };
      if (firstWords[c.word] && c.word !== 'LẺ' && c.word !== 'CHẴN') {
        prompt = `Ghép chữ cái đầu: ${firstWords[c.word]}`;
        hint = 'Lấy chữ cái đầu tiên của mỗi từ, giữ nguyên dấu.';
      } else {
        prompt = `Đọc ngược mật mã: ${reverseSpaced(c.word)}`;
        hint = 'Đọc các chữ cái từ phải sang trái.';
      }
    }
    return { type: 'word', prompt, hint, template: c.template, answer: c.word, reveal: c.reveal || c.template.replace('___', c.word) };
  }
  const expr = mathFor(c.number, rand);
  return { type: 'number', prompt: `Tính: ${expr} = ?`, hint: 'Nhân trước, cộng trừ sau.', template: c.template, answer: String(c.number), reveal: c.reveal || c.template.replace('___', String(c.number)) };
}
