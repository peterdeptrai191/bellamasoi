# Bella Ma Sói

Ma Sói ngồi chung một phòng, mỗi người một điện thoại. App làm quản trò: chia vai bí mật, chạy các lượt đêm, đọc to bằng giọng máy chủ phòng, đố đêm mở khóa manh mối, bỏ phiếu kín và tổng kết ván.

## Chạy cục bộ

Cần Node.js 22 trở lên, không cần cài thư viện.

```sh
npm start          # http://localhost:3000
npm test           # kiểm thử luật chơi và một ván mô phỏng
```

Không cấu hình Redis thì phòng chơi lưu trong RAM của tiến trình Node (mất khi khởi động lại). Các điện thoại cùng mạng Wi-Fi có thể vào bằng IP LAN của máy.

## Kiến trúc

- `public/` là web tĩnh (HTML/CSS/JS thuần, không build). `public/roles.js` dùng chung cho cả client và server.
- `api/index.js` là Vercel Function duy nhất. `lib/service.js` xử lý thao tác, `lib/engine.js` là luật chơi, `lib/puzzles.js` là ngân hàng câu đố và mật mã.
- Đồng bộ bằng polling mỗi 1,5 giây. Mọi thay đổi ghi vào Redis bằng compare-and-swap để nhiều người bấm cùng lúc không mất dữ liệu.
- Server chỉ gửi cho từng máy đúng những gì máy đó được thấy: vai của mình, đồng bọn (nếu là Sói), kết quả soi (nếu là Tiên tri)…
- Các lượt có giờ được xử lý khi có request, nên cần ít nhất một máy đang mở app.

## Triển khai (Vercel + Upstash, miễn phí)

1. Import repo này vào Vercel (Framework: Other). `vercel.json` đã cấu hình output `public` và function `api/index.js`, region Singapore.
2. Dùng chung database Upstash Redis với Bella Poker: trong Vercel → Storage → chọn database của Bella Poker → **Connect Project** → chọn `bellamasoi`. Vercel tự thêm `KV_REST_API_URL` / `KV_REST_API_TOKEN` (hoặc đặt `UPSTASH_REDIS_REST_URL` / `UPSTASH_REDIS_REST_TOKEN`). Mọi khóa của Ma Sói có tiền tố `masoi:` nên không đụng dữ liệu Bella Poker.
3. Redeploy, mở `/api?code=health` phải thấy `"onlineReady": true`.

Phòng tự hết hạn 12 giờ sau lần ghi cuối.
