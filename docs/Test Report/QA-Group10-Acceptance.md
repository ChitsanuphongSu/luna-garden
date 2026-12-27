# QA Acceptance: กลุ่ม 10 (Google Login & Cloud Save — Firebase)

- วันที่: 2026-12-27
- ผู้ตรวจ: Antigravity (QA) · ผู้พัฒนา: Codex
- Commit ที่ตรวจ: `7d7cc31` "feat: add optional Google sign-in and local-first Firestore saves with conflict recovery"
- ผลรวม: **ผ่านครบทุกข้อที่ทดสอบได้โดยไม่ใช้ Firebase key จริง** (เหลือขั้นตอนให้เจ้าของโปรเจกต์ใส่ `.env.local` + deploy `firestore.rules` เพื่อลองล็อกอิน Google จริงบน 2 เครื่อง)

---

## 1. ผลตรวจอัตโนมัติ ความปลอดภัย และขนาด Bundle
- `npm run lint` (`tsc --noEmit`) ผ่าน
- `npm test` ผ่าน **182 / 182 รายการ, 0 ล้มเหลว, 0 ข้าม (`skipped 0`)** (เพิ่ม 14 unit test ครอบคลุม Guest mode, อัปโหลด/ดาวน์โหลด, Conflict resolution, Throttle, Offline queue และ `parseSave`)
- `vite build` ผ่านใน 2.52s และ **ทุก chunk ต่ำกว่า 500 kB** (`index` 165.24 kB, `firebase-auth` 69.09 kB, `firebase` 83.35 kB, `firebase-firestore` 174.62 kB, `three-core` 386.51 kB)
- **ความปลอดภัย (`game/firestore.rules` & `game/.env.example`):**
  - ล็อกสิทธิ์ `users/{uid}/saves/main` เฉพาะ `request.auth != null && request.auth.uid == uid`
  - ตรวจ schema ครบทุกฟิลด์ด้วย `hasOnly(...)`, `saveVersion == 3`, `raw.size() > 0 && raw.size() < 512000`, `day > 0`, `coins >= 0`, `farmerName.size() <= 128`, `deviceId.size() <= 128`
  - ไม่มี secret หรือ `.env.local` หลุดเข้า git

---

## 2. ผลทดสอบซ้ำในเบราว์เซอร์ (Playwright + Chrome Headless, โหมดไม่มี Firebase env)

| # | หัวข้อทดสอบ | ผล | หลักฐานที่ตรวจพบ |
|---|---|---|---|
| 1 | โหมด Guest โดยไม่ใส่ Firebase env | **ผ่าน** | เปิดเกม → สร้างตัวละคร → เข้าสวน → เก็บหัวไชเท้า → รีโหลด → กดเข้าสวนต่อ: `harvested.radish.normal = 1`, `pageerrors = 0` และ **ไม่มีการโหลด Firebase chunk เลย (`fb_reqs = 0`)** |
| 2 | ตรวจ UI & Accessibility หน้าปก (`390×844`, `844×390`, `1366×768`) | **ผ่าน** | ทั้ง 3 ขนาดจอ `overflow = False`, `smallTargets = []`, `tiny12 = []`, `enAria = []` |
| 3 | ตรวจ UI & Accessibility หน้าตั้งค่า (`390×844`, `844×390`, `1366×768`) | **ผ่าน** | ทั้ง 3 ขนาดจอ `overflow = False`, `smallTargets = []`, `tiny12 = []`, `enAria = []` |

---

## 3. ขั้นตอนสำหรับเจ้าของโปรเจกต์และขั้นสุดท้าย (กลุ่ม 11: PWA)
- **ทดสอบ Firebase จริง (เมื่อพร้อม):** เปิด Google Sign-In, สร้าง Firestore, เพิ่ม Authorized Domains, ใส่ค่า 4 ตัวแปรใน `game/.env.local` และ deploy `game/firestore.rules` ตามคู่มือใน `game/README.md`
- **ขั้นที่ 4 (กลุ่ม 11 — ขั้นสุดท้าย):** ส่ง Prompt กลุ่ม 11 (PWA) ให้ Codex ทำ self-host ฟอนต์ + `game/pwa-public/` + Manifest + Service Worker (โดยให้แน่ใจว่าไม่แคชเส้นทาง Firebase Auth `/__/auth/*` และรองรับ Google login ในโหมด PWA standalone)
