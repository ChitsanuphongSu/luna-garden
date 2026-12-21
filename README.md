# สวนผักลูน่า • Luna Garden

เกมปลูกผักภาษาไทยสำหรับเบราว์เซอร์ พัฒนาต่อจาก Phase E ด้วย React, Vite และ TypeScript

## เปิดเกมในเครื่อง

ทดสอบด้วย Node.js 22.17.1 และ npm 10 ใน PowerShell จากรากโปรเจกต์

```powershell
Set-Location game
npm ci
npm run dev
```

เปิด http://localhost:3000 ในเบราว์เซอร์ เกมใช้ localStorage แยกตามโปรไฟล์ โดเมน และพอร์ต ก่อนย้ายเครื่องให้ดาวน์โหลดเซฟในเมนูตั้งค่าหรือหน้าปก แล้วนำเข้า JSON จากหน้าปกบนเครื่องปลายทาง การ push โค้ดไม่ย้ายเซฟผู้เล่น

## ตรวจสอบการเปลี่ยนแปลง

จาก game/ รัน npm run lint, npm test, npm run build และ npx tsx scripts/balance-sim.ts ตามลำดับ หลัง build ใช้ Python พร้อม Playwright และ Google Chrome รัน python scripts/phase_f_smoke.py เพื่อสร้างภาพตรวจรับใหม่ด้วยข้อมูลจำลอง

- [แผนพัฒนา](Plan.md) และ [รายละเอียดรายเฟส](Prompts/)
- [รายงาน Phase F](docs/Phase%20Reports/report_phase_F.md)
- [ประวัติการเปลี่ยนแปลง](CHANGELOG.md)
- แท็ก phase-e คือซอร์สตั้งต้นสำหรับพัฒนา ไฟล์ ZIP ต้นฉบับเก็บเฉพาะในเครื่องที่ backups/Phase-E-Original/ มีค่า SHA-256 ใน README ของโฟลเดอร์
- แท็ก phase-f คือรุ่นเซฟ v3 โค้ด Phase E อ่าน v3 ไม่ได้ หากต้องการตรวจรุ่นเก่าให้ใช้เบราว์เซอร์คนละโปรไฟล์

## สวนทดลอง Phase G

หลังเปิดเกมด้วย npm run dev เข้า [สวน 3D](http://localhost:3000/?world=3d) จากนั้นเริ่มเกมหรือเล่นต่อ ทดลองเฉพาะ 9 แปลงแรก ปุ่ม 2D กลับสู่สวนเต็ม สถานะเกมใช้ร่วมกันเมื่อเปิดผ่านชื่อโฮสต์และพอร์ตเดียวกัน [ผลทดสอบพร้อมภาพ](docs/Phase%20Reports/report_phase_G.md)
