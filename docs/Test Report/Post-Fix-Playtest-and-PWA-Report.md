# รายงานทดสอบเล่นจริง ประสิทธิภาพ และสถาปัตยกรรม PWA (Post-Fix Audit)

- วันที่: 2026-12-27
- ผู้ตรวจ: Antigravity (QA) ผ่านทีม Swarm 3 Agent (`playtester`, `perf-qa`, `pwa-architect`) — อ่านอย่างเดียว ไม่ได้แก้โค้ด
- ฐานโค้ดที่ตรวจ: `8e94912` (หลังปิดงานแก้ไขครบทั้ง 6 กลุ่ม)
- วิธีตรวจ:
  - Build `game/` ออกไปยังโฟลเดอร์ชั่วคราวนอก repo แล้วเล่นเกมจริงในเบราว์เซอร์ (Playwright + Chrome Headless บน ANGLE Intel Iris Xe Direct3D11) ที่ความละเอียด `1366×768`, `390×844` และ `844×390`
  - วัดขนาด bundle, network requests, FPS/P95 frame pacing และทดสอบเปลี่ยนห้อง 16 รอบ (48 transitions) พร้อมจับ WebGL2 resource counts และ `performance.memory`
  - ตรวจสอบ `vite.config.ts`, `index.html`, `package.json`, `public/`, `storage.ts`, `sound.ts` สำหรับการทำแอปติดตั้งลงเครื่อง (PWA)

---

## 1. ส่วนที่ดีแล้ว (Strengths จากการเล่นจริง)
- **ความเสถียร:** เล่นผ่านครบทั้งลูป (หน้าปก → แต่งตัว → เนื้อเรื่อง → สวน 3 วัน → นอน/สรุปวัน → ของขวัญ/Streak → ร้านค้า/ยุ้งฉาง/ตลาด → ออเดอร์ → ผสมพันธุ์ → สมุดภาพ → สมุดความทรงจำ → หมู่บ้าน → ตั้งค่า) พบ **0 JS page errors** และ **0 horizontal overflow** ทุกขนาดจอ
- **Art Direction & Core Loop:** โทน 3D storybook อบอุ่นและสม่ำเสมอ ลูปเก็บเกี่ยว/พรวน/ปลูก/รดน้ำ/ลูบโมจิ/นอนทำงานลื่นไหล
- **ความชัดเจนของเศรษฐกิจและ UX:**
  - การ์ดเมล็ดแสดงเงินคงเหลือหลังซื้อทันที (`×1 (10) เหลือ 130`, `×5 (48) เหลือ 92`)
  - ปุ่ม `ดูที่มาราคา` ในยุ้งฉางแจกแจงโบนัสและเพดาน ×2.2 ชัดเจน พร้อมแจ้งจำนวนผักที่กันไว้ให้งาน
  - ผสมพันธุ์พลาดครั้งแรกคืนเงิน 50% (+12 เหรียญ, ปุ๋ย +1) พร้อมคำใบ้เป็นระดับและข้อความภาษาไทยที่เป็นมิตร
  - จดหมายโมจิ (Streak), สมุดความทรงจำ, ระบบเซฟหลายแท็บ, จอยสติ๊กมือถือ และหน้าตั้งค่า (ลดการเคลื่อนไหว, เสียงแยก 3 ช่อง) ทำงานครบถ้วน

---

## 2. ปัญหาที่พบและควรแก้ก่อนปิดเกม (สำหรับกลุ่ม 7: Polish & Performance)

### P0 — ต้องแก้ทันที
| รหัส | ตำแหน่ง | ปัญหาและวิธีทำซ้ำ | แนวทางแก้ |
|---|---|---|---|
| **P0-1** | `game/src/components/village.css:4` vs `stories.css` | ปุ่ม `.memory-entry` (*สมุดความทรงจำ · X ตรา*, *งานที่น้ำพุ*) ใน `สมุดชาวบ้าน` และ `แผนที่หมู่บ้าน` แสดง **ตัวอักษรสีขาวบนพื้นครีม `#fff5de`** (contrast ~1.1:1 อ่านแทบไม่เห็น) เพราะ `.town-panel button { background: #fff5de }` (specificity `0,1,1`) ทับพื้นหลังเข้มของ `.memory-entry` (`0,1,0`) | กำหนดสีพื้นหลังเข้มหรือตัวอักษรเข้ม `#46362c` เฉพาะ `.town-panel button.memory-entry` ให้มี contrast ≥ 4.5:1 |

### P1 — ประสิทธิภาพ หน่วยความจำ และ UX สำคัญ
| รหัส | ตำแหน่ง | ปัญหาและหลักฐาน | แนวทางแก้ |
|---|---|---|---|
| **P1-1** | `game/src/App.tsx:163-176`, `Garden3D.tsx`, `Town.tsx` | **WebGL2 context สะสมตอนเปลี่ยนห้อง:** ทดสอบสลับ สวน ↔ ลานหมู่บ้าน ↔ ในบ้าน 16 รอบ (48 ครั้ง) DOM คงที่ (309) และ buffer ไม่รั่ว **แต่** unmount/remount `<Canvas>` สร้าง WebGL2 context ใหม่ **2 ตัว/รอบ (34 ตัว)** และทิ้ง **+8 textures, +38 programs, +6 FBOs/รอบ** (`totalJSHeapSize` พุ่ง `35.7 → 113.7 MB`) เสี่ยง WebGL context eviction บน iOS Safari (จำกัด 8–16 contexts) | เรียก `gl.dispose()` + `gl.forceContextLoss()` ตอน unmount `<Canvas>` หรือใช้ `<Canvas>` ร่วมกันตัวเดียวแล้วสลับฉากข้างใน |
| **P1-2** | `game/vite.config.ts`, `game/src/main.tsx:1,6-7`, `App.tsx`, `Wardrobe.tsx`, `Stories.tsx` | **Cold load ช้า (~9.0s) + จอว่างไม่มีตัวโหลด + 2 chunk เกิน 500 kB:** `models-*.js` 991.18 kB (271 kB gzip) และ `index-*.js` 619.01 kB (184 kB gzip; รวม dev galleries `ModelGallery`, `DecorGallery`, `CropGallery` และ modal หนักๆ); เข้าสวนครั้งแรกใช้ ~8.96s และหน้าแต่งตัว/เนื้อเรื่องเป็นกล่องว่าง ~1.5–2.5s | แยก chunk ด้วย `codeSplitting` (แยก `three`, lazy-load 3 dev galleries และ modal หนักๆ), preload `FittingRoom`/`StoryStage`/`Garden3D` ช่วง idle หน้าปก และใส่ loading shimmer อุ่นๆ ในกรอบ 3D |
| **P1-3** | `game/src/world/Town.tsx` | **Village Plaza (1366×768) เฟรมกระตุกเป็นระยะ:** Garden กลางวัน/กลางคืน+ฝนวิ่ง 59.9 FPS (P95 16.8–17.0 ms) แต่ Village Plaza บนเดสก์ท็อปได้ P95 **29.8 FPS (33.6 ms, max 50.1 ms, 13/120 เฟรมเกิน 33.3 ms)** | ตรวจจุด allocate/re-render หรือ shadow/draw call ใน `Town.tsx` เพื่อให้ P95 ต่ำกว่า 20–25 ms |
| **P1-4** | `game/src/App.tsx:177-185`, `MochiTutorialBubble.tsx`, `TitleScreen.tsx`, `index.css` | **HUD แน่นบนมือถือและแถบจำลองอากาศลอยค้าง:** แถบ `จำลองเช้า/ค่ำ/ฝน` ลอยค้างตลอดเวลาดูเหมือนเครื่องมือ Dev; บน `390×844` HUD + กล่องโมจิกิน ~45% ของจอ; บน `844×390` กล่องโมจิชนปุ่ม `ลูบ โมจิ` และ `TitleScreen` ตัดหัว/ท้าย | ซ่อนแถบจำลองอากาศไว้ใต้ปุ่ม `แดดสดใส ▾` เป็นค่าเริ่มต้น; พับกล่องสอนโมจิเป็นแถบ 1 บรรทัด (แตะขยายได้) บนจอมือถือ/จอเตี้ย (`max-height: 520px` หรือ `max-width: 640px`); กระชับแนวตั้ง `TitleScreen` ที่ `max-height: 480px` |
| **P1-5** | `game/src/components/ActionDock.tsx`, `ShopModal.tsx` | **แถบเลื่อนแนวนอนโดนตัดคำโดยไม่มีสัญญาณเลื่อน (1366×768):** ถาดเมล็ด (`max-w-3xl`) ตัดคำเมล็ดที่ 3 (`สตรอว์เบอร์รีน้ำค้...`) และแท็บร้านค้าตัดแท็บที่ 7 (`น้อง...`) | ขยายความกว้างถาดเมล็ดบนเดสก์ท็อป (`max-w-4xl`/`max-w-5xl`) และเพิ่ม gradient fade / ปุ่มเลื่อนด้านขวาให้รู้ว่าเลื่อนได้ |

### P2 — งานขัดเงา (Polish) และข้อตกค้างจาก QA 1–4
| รหัส | ตำแหน่ง | รายละเอียดและแนวทางแก้ |
|---|---|---|
| **P2-1** | `game/src/components/wardrobe.css:71` | ที่ `844×390` `@media(max-height:490px) and (orientation:landscape)` ตั้ง `.dressing { font-size: 12px }` ทำให้ `.hat-note` แท็บ `ประดับ` เหลือ **10.8px** (และ `.coach` ที่ `index.css:539` เหลือ 12px) → ปรับ floor เป็น `13px` (`max(13px, .9em)`) |
| **P2-2** | `game/src/App.tsx:183` vs `index.css:529` | แถบเตือน *เล่นชั่วคราว* (`library.status === 'blocked'`, `top-16`) ทับ `.coach` (`top: 78px`) → ย้ายแถบเตือนไปด้านล่างหรือขยับ offset |
| **P2-3** | `game/src/main.tsx:21-31` | ปุ่มใน `RootBoundary` (*ส่งออกเซฟ*, *รีเซ็ต*) ยังไม่มีสไตล์กรอบปุ่ม → ใส่สไตล์ `min-h-11 rounded-xl` ให้เหมือนหน้า WebGL ล่มใน `App.tsx:112-114` |
| **P2-4** | `game/src/game/storage.ts:191-198` | หลัง `SaveSession.reset()` ปุ่ม `เข้าสวนต่อจากเดิม` หายจนกว่าจะรีโหลดแม้เซฟยังอยู่ในดิสก์ → แสดงตัวเลือกโหลดเซฟเดิมจากหน้าจัดการเซฟ หรือรีโหลดอย่างสะอาดหลังรีเซ็ต |
| **P2-5** | `HybridModal.tsx`, `GardenGifts.tsx`, `ActionDock.tsx`, `Town.tsx` | เพิ่ม top/bottom scroll padding ใน `HybridModal` (แบนเนอร์บนชิดหัว) และ `GardenGifts` (ปุ่มล่างชิดขอบ); ขยับเลขคีย์ลัด `1–6` บน `ActionDock` ไม่ให้แตะไอคอนและซ่อนบนจอสัมผัส (`@media (pointer: coarse)`); เพิ่มป้ายชื่อ/ไอคอนคุยจางๆ เหนือชาวบ้านที่อยู่ในจอใน `Town` |

---

## 3. ตารางผลวัดประสิทธิภาพอ้างอิง (Baseline ก่อนกลุ่ม 7)

- **Build (`vite build` v8.4.5):** 15 ไฟล์, **1,861.46 kB raw (1.78 MiB)** / **538.73 kB gzip**
- **External requests:** 1 รายการ (`fonts.googleapis.com` สำหรับ Mali/Prompt — ล้มเหลวตอนออฟไลน์)
- **Frame Pacing (120 rAF samples, Hardware ANGLE Intel Iris Xe Direct3D11):**

| Viewport | ฉาก | Median FPS (ms) | P95 FPS (ms) | Max ms | Frames >33.3ms |
|---|---|---:|---:|---:|---:|
| `1366×768` | Garden (Day) | 59.9 (16.7) | 59.5 (16.8) | 16.9 | 0 |
| `1366×768` | Garden (Night + Rain) | 59.9 (16.7) | 59.2 (16.9) | 17.0 | 0 |
| `1366×768` | **Village Plaza (Day)** | **59.9 (16.7)** | **29.8 (33.6)** | **50.1** | **13** |
| `390×844` | Garden (Day / Night+Rain) | 59.9–60.1 | 58.8–59.2 | 17.1 | 0 |
| `390×844` | Village Plaza (Day) | 60.2 (16.6) | 58.8 (17.0) | 17.1 | 0 |

- **16-Cycle Room Transition (Garden → Plaza → Home → Garden × 16):**
  - Cycle 0: Used Heap 19.69 MB, Total Heap 35.73 MB, DOM 309, WebGL Contexts 2, Textures 17, Programs 60, FBOs 10
  - Cycle 16: Used Heap 49.41 MB, Total Heap 113.68 MB, DOM 309, WebGL Contexts 34, Textures 147, Programs 676, FBOs 106

---

## 4. สถาปัตยกรรมการติดตั้งลงเครื่อง (สำหรับกลุ่ม 8: PWA ขั้นสุดท้าย)

### มติที่แนะนำ: **PWA เป็นแนวทางหลัก (เหมาะสม 9.5/10)**
- ตัวเกมเบา (~1.86 MB raw / ~539 KB gzip), 3D และ Web Audio เป็น procedural 100%, ไม่มี backend และมี `env(safe-area-inset-*)` + ระบบเซฟ/ส่งออกอยู่แล้ว
- ติดตั้งได้ครบ **Windows, macOS, Linux, Android, iOS** ในโค้ดเดียว และต่อยอดเป็น **PWABuilder / TWA** (Google Play / Microsoft Store) ได้ในอนาคต (+1 วัน)

### สิ่งที่ต้องทำในกลุ่ม 8 (PWA Implementation Checklist)
1. **Self-host ฟอนต์:** ติดตั้ง `@fontsource/mali` (500/600/700) และ `@fontsource/prompt` (400/500/600/700) นำเข้าใน `game/src/main.tsx` และลบ Google Fonts `<link>` ออกจาก `game/index.html` เพื่อให้ออฟไลน์ 100% ไม่มี `ERR_NAME_NOT_RESOLVED`
2. **แยกโฟลเดอร์ไฟล์ PWA (`game/pwa-public/`):** ห้ามเปิด `publicDir: 'public'` ใน `game/vite.config.ts` เพราะ `game/public/` มีไฟล์อ้างอิงเก่า 2.45 MB (`creek.png`, `garden-cover.jpg`, `assets/aistudio/`) ให้สร้าง `game/pwa-public/` ใส่เฉพาะไอคอน (`favicon.svg`, `apple-touch-icon-180.png`, `icon-192.png`, `icon-512.png`, `icon-512-maskable.png`) แล้วตั้ง `publicDir: 'pwa-public'`
3. **อัปเดต `game/index.html`:** เพิ่ม `viewport-fit=cover` (เพื่อให้ `env(safe-area-inset-*)` ทำงานบน iOS), `theme-color` (`#549266`), `apple-mobile-web-app-capable`, `apple-mobile-web-app-status-bar-style`, `apple-mobile-web-app-title` และลิงก์ไอคอน
4. **ตั้งค่า Service Worker + Manifest:** ใช้ `vite-plugin-pwa@latest` (รองรับ Vite 8; หากติดขัด Rolldown ให้ใช้ `workbox-build` post-build script ~25 บรรทัดแทน) ตั้ง `display: "standalone"`, `background_color: "#ece6d8"`, `theme_color: "#549266"`, `start_url: "./"`, `scope: "./"`, `registerType: 'prompt'` (ป้องกัน lazy chunk 404 กลางเกม), precache `**/*.{js,css,html,svg,png,woff2}`
5. **UX อัปเดตและติดตั้ง (`src/game/pwa.ts`):**
   - เมื่อมี SW ใหม่ (`onNeedRefresh`) แสดงแถบภาษาไทย *"มีอัปเดตใหม่ — กดรีโหลด"* ที่ flush `SaveSession` ก่อนรีโหลด
   - ดัก `beforeinstallprompt` แสดงปุ่ม *ติดตั้งแอป* ในหน้าปก/ตั้งค่า; บน iOS ที่ยังไม่ standalone แสดงคำแนะนำ 1 บรรทัด (*แชร์ → เพิ่มไปยังหน้าจอโฮม*) และแจ้งสั้นๆ ว่าเซฟบน iOS Home Screen แยกจาก Safari (แนะนำส่งออก/นำเข้า JSON)
6. **ความทนทานของเซฟและเสียงบน iOS:**
   - เรียก `navigator.storage?.persist?.()` (แบบ silent try/catch) ใน `storage.ts`/ตอนเปิดเกม
   - แก้ `game/src/game/sound.ts` ให้ resume `AudioContext` เมื่อ `ctx.state !== 'running'` (รองรับสถานะ `'interrupted'` บน iOS standalone)
7. **การตรวจรับกลุ่ม 8:** ผ่าน `lint`, `test`, `build`; ตรวจว่าไม่มีไฟล์จาก `game/public/` เดิมหลุดเข้า `dist/`; ทดสอบ `vite preview` โหมด Offline (0 external requests, โหลดและเล่นได้ครบ) และตรวจ Manifest + Service Worker ใน Chrome DevTools

---

## 5. แผนการทำงาน 3 ขั้นตอน (อนุมัติแล้ว)
1. **ขั้นที่ 1 (กลุ่ม 7 — Codex):** แก้ P0, P1 และ P2 ในหัวข้อ 2 ทั้งหมด → ส่ง Antigravity ตรวจรับ (รวมวัด memory 16 รอบและ P95 Village Plaza ซ้ำ)
2. **ขั้นที่ 2 (เจ้าของโปรเจกต์):** ทดสอบเล่นจริงบนมือถือจริง (Android/iOS) และเบราว์เซอร์จริง (Safari/Firefox) 10–15 นาที เพื่อยืนยันความสนุกและสัมผัสจริง
3. **ขั้นที่ 3 (กลุ่ม 8 — Codex):** ทำ PWA ติดตั้งลงเครื่องครบตามหัวข้อ 4 → ส่ง Antigravity ตรวจรับ Offline / Manifest / Service Worker / `dist/` hygiene
