# Auto-sync from the source site

Chạy định kỳ để lấy bài mới/bài sửa từ `https://therighthairstyles.com` về bản clone.

## Cơ chế mới (khuyến nghị): WordPress REST API + ISR

- `tools/sync-wp.mjs` gọi `/wp-json/wp/v2/posts` và `/pages` với `modified_after=<lần sync trước>` → biết chính xác bài mới **và bài sửa**, kể cả khi sitemap không gửi `lastmod`.
- Với mỗi bài đổi, script capture HTML đã hydrate của đúng URL đó, ghi vào `raw-html`, rồi chạy lại slice + rewrite link.
- Trang Next dùng `export const revalidate = 3600` (ISR) → nội dung tự revalidate sau tối đa 1 giờ.
- `tools/sync-source.mjs` (sitemap) giữ lại làm fallback cho author/category/web-story không nằm trong WP posts/pages.

Lần đầu chạy mỗi script chỉ **seed trạng thái**, không capture lại. `wp-state.json` đã seed; `sitemap-state.json` đã seed.

## Cơ chế cũ (fallback sitemap)

1. `tools/sync-source.mjs` đọc `sitemap.xml` (và các child sitemap), lấy `path` + `lastmod`.
2. So với `docs/research/sitemap-state.json`:
   - URL mới → capture HTML đã hydrate bằng Playwright (4 workers, retry 2 lần).
   - `lastmod` đổi → capture lại.
   - Không đổi → bỏ qua.
3. Ghi URL mới vào `docs/research/routes.txt`.
4. Chạy lại `slice-routes.mjs` → `rewrite-links.mjs` → `fix-broken-links.mjs`.
5. `npm run build` tạo SSG; commit/push → Vercel/GitHub Actions tự deploy.

Lần đầu chạy chỉ **seed trạng thái** (đã làm xong: 2.605 URL), không capture lại.

## Chạy tay

```bash
node tools/sync-source.mjs
npm run build
git add -A && git commit -m "chore: sync" && git push
```

## Tự động bằng GitHub Actions

File `.github/workflows/sync-source.yml` chạy mỗi 6 giờ (`0 */6 * * *`) và qua `workflow_dispatch`.

Trước khi dùng:
```bash
git remote add origin <repo-của-bạn>.git
git push -u origin HEAD
```
Sau đó workflow có thể push commit sync. Vào tab **Actions → Sync source site → Run workflow** để chạy ngay.

Nếu dùng Vercel: import repo, Vercel sẽ tự deploy mỗi lần sync push.

## Giới hạn

- Chỉ lấy các route có trong sitemap. Bài/xóa khỏi sitemap sẽ không tự xóa khỏi clone (cần dọn tay).
- `lastmod` do bên nguồn cung cấp; nếu họ không đưa `lastmod`, chỉ phát hiện URL mới.
- Nội dung vẫn phụ thuộc JS/CSS của domain gốc; muốn tự chủ hoàn toàn cần mirror asset + localize JS, hoặc chuyển sang WP REST API + ISR.
- Chỉ dùng cho nội dung bạn sở hữu hoặc được phép sao chép.
