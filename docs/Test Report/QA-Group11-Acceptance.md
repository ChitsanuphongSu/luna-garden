# QA Acceptance: กลุ่ม 11 (PWA ติดตั้งลงเครื่องและออฟไลน์ 100% — ขั้นสุดท้าย)

- วันที่: 2026-12-27
- ผู้ตรวจ: Antigravity (QA) · ผู้พัฒนา: Codex
- Commit ที่ตรวจ: `fd93ddd` "Make Luna Garden installable and offline-ready with save-aware PWA updates"
- ผลรวม: **ผ่านครบทุกข้อ (7/7 ผ่าน 100%) — ปิดโปรเจกต์ Luna Garden ครบทั้ง 11 กลุ่มอย่างสมบูรณ์**

---

## 1. ผลตรวจอัตโนมัติและโครงสร้าง Build
- `npm run lint` (`tsc --noEmit`) ผ่าน
- `npm test` ผ่าน **182 / 182 รายการ, 0 ล้มเหลว, 0 ข้าม (`skipped 0`)**
- `vite build` ผ่านใน 2.91s (`PWA v2.0.0`, `mode: generateSW`, `precache: 95 entries / 2702.61 KiB`, ขนาดรวม `2.66 MiB`, chunk ใหญ่สุด `three-core` 386.51 kB < 500 kB)
- **ตรวจสอบ `vite.config.ts` & `index.html`:**
  - `publicDir: 'pwa-public'`, `registerType: 'prompt'`, `navigateFallbackDenylist: [/^\/__\/auth/]`, `runtimeCaching: []`
  - `index.html` มี `viewport-fit=cover`, `theme-color` (`#549266`), meta tags สำหรับ iOS standalone, ไอคอนครบ และไม่มี `<link>` Google Fonts เหลืออยู่แล้ว

---

## 2. ผลทดสอบซ้ำในเบราว์เซอร์ (Playwright + Chrome Headless บน `localhost`)

| # | หัวข้อทดสอบ | ผล | หลักฐานที่ตรวจพบ |
|---|---|---|---|
| 1 | `dist/` hygiene: ไม่มีไฟล์เก่าจาก `game/public/` หลุดเข้า build | **ผ่าน** | `leaks = []` (ไม่พบ `creek.png`, `garden-cover.jpg`, `assets/aistudio/`) |
| 2 | ไฟล์ PWA และไอคอนครบถ้วน | **ผ่าน** | ครบทั้ง `manifest.webmanifest`, `sw.js`, `favicon.svg`, `apple-touch-icon-180.png`, `icon-192.png`, `icon-512.png`, `icon-512-maskable.png` (`missing = []`) |
| 3 | `sw.js` ยกเว้นเส้นทาง Firebase Auth (`/__/auth`) | **ผ่าน** | ตรวจพบ regex denylist สำหรับ `/__/auth` ใน `sw.js` ที่สร้างจริง |
| 4 | Web App Manifest ถูกต้อง | **ผ่าน** | `name: "สวนผักลูน่า (Luna Garden)"`, `short_name: "สวนผักลูน่า"`, `display: "standalone"`, `icons: 3` (รวม maskable) |
| 5 | Service Worker ลงทะเบียนและ `activated` | **ผ่าน** | `navigator.serviceWorker.ready` คืนสถานะ `state = 'activated'` |
| 6 | โหมด Guest ออนไลน์: **0 external requests & 0 console/page errors** | **ผ่าน** | `ext = []`, `errs = []`, `cerrs = []` (ปัญหา Google Fonts `ERR_NAME_NOT_RESOLVED` หายขาด 100%) |
| 7 | **Offline 100% (`set_offline(True)`) → Reload → สร้างตัวละคร → เข้าสวน → เก็บผัก** | **ผ่าน** | โหลดจาก Service Worker cache ได้ครบ, เก็บหัวไชเท้าสำเร็จ (`harvested.radish.normal = 1`), `errs = []`, `cerrs = []` |

---

## 3. สิ่งที่เหลือสำหรับ Deploy จริง (เจ้าของโปรเจกต์)
1. ใส่ค่า Firebase Web Config ใน `game/.env.local` (หรือ Environment Variables บน Cloudflare Pages / Vercel) และ deploy `game/firestore.rules`
2. Deploy ขึ้น HTTPS (เช่น Cloudflare Pages / Vercel) เพื่อเปิดใช้ปุ่ม **ติดตั้งแอป** บน Android / Windows / macOS และทดสอบ *แชร์ → เพิ่มไปยังหน้าจอโฮม* + Google Sign-In บน iOS จริง

**ปิดงาน QA ครบทั้ง 11 กลุ่มของ Luna Garden อย่างสมบูรณ์ครับ!**
