# Luna Garden

เกมปลูกผักภาษาไทย ใช้ฉาก 3D เท่านั้น สร้างด้วย React, TypeScript, Vite และ Three.js เบราว์เซอร์ต้องรองรับ WebGL 2

## Google และ Cloud Save (เลือกเปิดได้)

ถ้าค่า Firebase ไม่ครบ เกมจะใช้เซฟในเบราว์เซอร์เท่านั้น ไม่โหลด Firebase SDK

1. ใน Firebase Console ลงทะเบียน Web App สร้าง Cloud Firestore ฐาน (default) และเปิด Authentication → Sign-in method → Google
2. เพิ่ม localhost และโดเมนเกมใน Authentication → Settings → Authorized domains สำหรับมือถือและ PWA ให้ตั้งค่า [redirect ตามโดเมนที่โฮสต์](https://firebase.google.com/docs/auth/web/redirect-best-practices) รวมถึง URI `https://<authDomain>/__/auth/handler` ใน OAuth client
3. ตรวจว่าโปรเจกต์มีเฉพาะกฎของเกม หรือรวมกฎเดิมก่อน deploy เพราะคำสั่งนี้จะแทนที่กฎของฐานข้อมูล จาก game/ ใช้ Firebase CLI ที่ล็อกอินแล้วรัน `firebase deploy --only firestore:rules --project <project-id>` ตรวจว่าเจ้าของเท่านั้นที่อ่านและเขียน users/{uid}/saves/main ได้
4. สร้าง game/.env.local ใส่ตัวแปร VITE_FIREBASE_API_KEY, VITE_FIREBASE_AUTH_DOMAIN, VITE_FIREBASE_PROJECT_ID และ VITE_FIREBASE_APP_ID จาก apiKey, authDomain, projectId และ appId ของ Web App ตามลำดับ รีสตาร์ต Vite หรือ build ใหม่ ค่า VITE_ ถูกส่งให้เบราว์เซอร์ ห้ามใส่ private key หรือ service account และห้าม commit ไฟล์นี้

เกมซิงก์เมื่อเข้าสู่ระบบ เปลี่ยนวัน กลับหน้าปก กดซิงก์ หรือหยุดแก้เซฟ 25 วินาที ถ้าเซฟต่างกันให้สำรอง JSON ทั้งสองฉบับก่อนเลือก ออกจากระบบแล้วเซฟในเครื่องยังอยู่ ระวังเมื่อใช้เครื่องร่วมกัน

## เปิดเกมจากโฟลเดอร์ game

ใช้ Node.js 22.17.1 และ npm 10 ที่ทดสอบกับโปรเจกต์นี้

```powershell
npm ci
npm run dev
```

เปิด [หน้าปก](http://localhost:3000/) แล้วเริ่มสวนหรือเล่นต่อ Phase P และ Q เสร็จแล้ว มีสวนริมห้วย โรงครัว แผงขายและสมุดความทรงจำ ตรวจของตกแต่งทั้ง 40 แบบได้ที่ [แกลเลอรีของตกแต่ง](http://localhost:3000/?gallery=decor)

## เซฟและการกู้คืน

เกมอ่านเซฟ v1 ถึง v3 และบันทึกลง localStorage ของเว็บไซต์นี้ หากเบราว์เซอร์บล็อกพื้นที่จัดเก็บ ให้ส่งออกเซฟก่อนปิดแท็บหรือโหลดใหม่

หาก WebGL 2 ใช้งานไม่ได้ ให้กด **ส่งออกเซฟ** บนหน้าแจ้งปัญหา เปิดการเร่งกราฟิกแล้วโหลดใหม่ หรือเปิดเกมบนเครื่องที่รองรับ จากหน้าปกเลือก **จัดการเซฟและสำเนาสำรอง** แล้วนำเข้า JSON

## ตรวจงาน

```powershell
npm run lint
npm test
npm run build
npm run preview
```

`npm test` เปิดเซิร์ฟเวอร์ Vite บนเครื่องชั่วคราวเพื่อทดสอบ Chrome ด้วย Python 3 และ Playwright ที่ติดตั้งไว้แล้ว หากขาด Python, Playwright หรือ Chrome จะรายงานว่าเว้นการทดสอบเบราว์เซอร์ ตรวจจำนวน `skipped` ในผลทดสอบด้วย

ระบบเก็บสำเนารายวันเมื่อเปลี่ยนวันในสวน และแยกไฟล์ที่เสียหายไว้ให้ดาวน์โหลดจากหน้าจัดการเซฟ หากเซฟในแท็บอื่นเปลี่ยน ให้ส่งออกสวนในแท็บที่ขึ้นคำเตือนก่อนโหลดหน้าใหม่

ใช้ `npm run clean` เพื่อล้าง `dist/` และ `server.js` ก่อนสร้างใหม่ ดู[แผนพัฒนา](../Plan.md) และ[ผลวัดประสิทธิภาพ](PERFORMANCE.md)
