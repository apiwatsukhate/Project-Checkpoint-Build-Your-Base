# CS100 Power Up! — Learning Portfolio & Challenge Exchange

เว็บแอปพลิเคชันระบบจัดการ Learning Portfolio ที่พัฒนาต่อยอดจาก Checkpoint สำหรับรายวิชา CS100 เพื่อนำไปรันใช้งานจริงบน **AWS EC2** รองรับการเก็บข้อมูลแบบ Server-side JSON การแลกเปลี่ยน Portfolio Item JSON ระหว่างบูธกิจกรรม และฟีเจอร์ **Color Challenge (สุ่มสี)** ประจำบูธของกลุ่มครับ

## ฟีเจอร์หลัก (Features)

- **Portfolio & Item Management:** สร้างโปรไฟล์ Portfolio ของตัวเอง รวมถึงเพิ่ม แก้ไข และลบรายการผลงาน พร้อมเขียน Reflection ครบ 4 ส่วน (`whatIDid`, `whatILearned`, `challenge`, `nextStep`) และแนบลิงก์หลักฐาน (`evidence`)
- **Server-side JSON Storage & Validation:** อ่านและบันทึกข้อมูลผ่าน Node.js/Express Server (และรองรับ PHP Server) โดยระบบจะตรวจสอบความถูกต้องและเช็กข้อมูลซ้ำฝั่ง Server ก่อนบันทึกเสมอ รวมถึงเก็บไฟล์ JSON ไว้นอกโฟลเดอร์ที่เปิดเข้าถึงผ่าน URL โดยตรงได้
- **Color Challenge (สุ่มสี):** สุ่มสีง่ายๆ ที่เตรียมไว้ในระบบ แสดงชื่อสีพร้อมแถบประวัติสีล่าสุด สามารถกด Copy ชื่อสี หรือกดปุ่มเพื่อเติมโจทย์สีลงในช่อง `description` ของฟอร์มสร้าง Item ประจำบูธ (`#booth-generator-form`) ได้ทันที
- **Challenge Booth & Portfolio Item Exchange:**
  - **Host Booth:** กรอกข้อมูลผู้เล่นที่ผ่าน Challenge เพื่อสร้างโค้ด Portfolio Item JSON ตามโครงสร้างมาตรฐาน แล้วให้เพื่อนกด Copy หรือดาวน์โหลดเป็นไฟล์ `.json` กลับไปได้
  - **Tester Import:** วางข้อความ JSON หรืออัปโหลดไฟล์ `.json` ที่ได้จากบูธเพื่อน ระบบจะตรวจสอบรูปแบบและเช็ก ID ซ้ำให้ จากนั้นเลือก Portfolio ของตัวเอง แก้ไข Reflection ตามจริง แล้วบันทึกลง Server พร้อมรองรับการ Export เฉพาะ Portfolio ของตัวเองออกมาเป็น `my-portfolio.json`

## โครงสร้างโปรเจกต์ (Project Structure)

```text
Project-Checkpoint-Build-Your-Base/
├── server.js                          # Express server และ API routes หลัก
├── router.php                         # ทางเลือกสำหรับรันด้วย PHP Built-in Server
├── validator.js / validator.php       # ตรวจสอบความถูกต้องของข้อมูล Portfolio และ Item
├── item-exchange-validator.js / .php  # ตรวจสอบรูปแบบ JSON ที่รับมาจากต่างกลุ่ม
├── package.json                       # รายการ Dependencies และ scripts
├── .gitignore                         # ป้องกันการอัปโหลด node_modules คีย์ลับ หรือไฟล์ที่ไม่ต้องการขึ้น Git
├── data/                              # โฟลเดอร์เก็บไฟล์ข้อมูล JSON (จัดการผ่าน Server เท่านั้น)
│   ├── portfolio.json                 # ไฟล์ฐานข้อมูลหลักของระบบ
│   ├── both-challenge.json            # ข้อมูลตัวอย่างกิจกรรม Challenge ประจำบูธ
│   ├── sample-portfolio-1.json        # ข้อมูลตัวอย่างชุดที่ 1
│   └── sample-portfolio-2.json        # ข้อมูลตัวอย่างชุดที่ 2
└── public/
    ├── index.html                     # โครงสร้างหน้าเว็บและ UI (Bootstrap 5 + Font Awesome)
    ├── script.js                      # จัดการการทำงานหน้าเว็บและเชื่อมต่อ API
    ├── exchange.js                    # จัดการระบบ Generate / Import / Export Portfolio Item JSON
    ├── color-challenge.js             # ระบบสุ่มสีสำหรับกิจกรรม Color Challenge
    └── css/
        └── style.css                  # สไตล์ตกแต่งเพิ่มเติมของหน้าเว็บ
```

## การติดตั้งและรันในเครื่อง (Local Setup)

1. **โคลน Repository และเข้าสู่โฟลเดอร์โปรเจกต์:**
   ```bash
   git clone https://github.com/apiwatsukhate/Project-Checkpoint-Build-Your-Base.git
   cd Project-Checkpoint-Build-Your-Base
   ```

2. **ติดตั้ง Dependencies:**
   ```bash
   npm install
   ```

3. **รัน Server:**
   ```bash
   npm start
   ```
   *(หรือหากต้องการรันด้วย PHP สามารถใช้คำสั่ง `php -S 0.0.0.0:8000 router.php`)*

4. **เปิดใช้งานผ่านเบราว์เซอร์ที่:**
   ```text
   http://localhost:3000
   ```
   *(หลีกเลี่ยงการเปิดไฟล์ `index.html` ผ่าน `file:///` โดยตรงเพื่อให้ระบบเชื่อมต่อกับ API ได้)*

## การนำไปใช้งานบน AWS EC2 (Deployment)

- **ตั้งค่า Security Group:** เปิด Inbound Port เฉพาะที่จำเป็นต่อการใช้งาน เช่น `22` (SSH) และ Port ของแอปพลิเคชันอย่าง `3000` (หรือ `80`/`443` หากตั้งค่า Reverse Proxy)
- **ความปลอดภัยของข้อมูลลับ:** ห้ามนำไฟล์คีย์ (`.pem` / `.ppk`), AWS Credentials หรือ Passwords ขึ้น GitHub และตรวจสอบไฟล์ `.gitignore` ให้เรียบร้อยก่อน Commit เสมอ
- **รันบน EC2:**
  ```bash
  git clone https://github.com/apiwatsukhate/Project-Checkpoint-Build-Your-Base.git
  cd Project-Checkpoint-Build-Your-Base
  npm install
  npm start
  ```
  *(แนะนำให้ใช้ `pm2` เช่น `pm2 start server.js` เพื่อให้เซิร์ฟเวอร์ทำงานค้างไว้ในเบื้องหลัง และข้อมูลในไฟล์ JSON ยังคงอยู่ครบแม้จะ Restart Server หรือ Reboot EC2)*
- **เข้าใช้งานผ่าน Public IP หรือ Public URL ของ EC2:**
  ```text
  http://<EC2_PUBLIC_IP>:3000
  ```

## การทดสอบระบบเบื้องต้น (Basic Testing Checklist)

- **Cross-device & Persistence:** ลองเพิ่มหรือแก้ไขข้อมูลจากเบราว์เซอร์หนึ่ง แล้วเปิดดูจากอีกเบราว์เซอร์หรืออีกเครื่อง รวมถึงทดลอง Restart Server หรือ Reboot EC2 เพื่อยืนยันว่าข้อมูลที่บันทึกไว้ไม่หาย
- **Server Validation & File Access:** ทดสอบส่งข้อมูลไม่ครบ JSON ผิดรูปแบบ หรือลิงก์หลักฐานไม่ถูกต้องเพื่อดูว่า Server ปฏิเสธได้จริง และลองเข้า `http://<EC2_PUBLIC_IP>:3000/data/portfolio.json` เพื่อยืนยันว่าไม่สามารถดาวน์โหลดไฟล์ JSON ของ Server ผ่าน URL โดยตรงได้
- **Portfolio Item Exchange:** ทดสอบเล่น Challenge → Generate/Copy JSON (หรือดาวน์โหลด `.json`) → Paste/Import → เลือก Portfolio และปรับแก้ Reflection → Save → Refresh หน้าเว็บเพื่อยืนยันว่าข้อมูลถูกบันทึกและแสดงผลถูกต้อง รวมถึงทดสอบ Import ID ซ้ำเพื่อเช็กว่าระบบป้องกันไม่ให้บันทึกซ้ำได้
- **Individual Export:** ทดสอบกดปุ่ม Export JSON จากการ์ด Portfolio ของตัวเอง เพื่อดาวน์โหลดไฟล์ `my-portfolio.json` ที่มีเฉพาะข้อมูลของตัวเองหลัง Import รายการจาก Challenge ต่างกลุ่ม

---

- **GitHub Repository URL:** https://github.com/apiwatsukhate/Project-Checkpoint-Build-Your-Base.git
- **Game Challenge Portal:** https://apiwatsukhate.github.io/GameChallenge/
- **รายชื่อสมาชิกกลุ่มและบทบาท (Group 9):**
  - **อภิวัชร์ สุขะเต** — ดูแล Backend ไฟล์ JSON และโครงสร้าง Backend โดยรวม รวมถึงตรวจเช็กความเรียบร้อย
  - **ปัณณทัต ปลื้ม** — ดูแลภาพรวม Frontend, Backend และทำส่วน Challenge รวมถึงตรวจเช็กและปรับแต่งงานโดยรวม
  - **ศุภกร ทำดี** — จัดการไฟล์ Backend ช่วยเพื่อนโดยรวม และคอยตรวจเสนอจุดที่ควรปรับแก้ไข
  - **รฎาพร ดู่ป้อง** — คิดกิจกรรม Challenge ตกแต่ง Frontend และคอยตรวจงานภาพรวม
  - **ปดิวรัดา ฝ่ายเฉลิมพลี** — เขียนตกแต่ง Frontend จัด Layout และจัดโครงสร้างไฟล์/โฟลเดอร์ตามโจทย์
  - **สาริศา อินทมาตร์** — ตกแต่งหน้าเว็บ เขียน Frontend และช่วยเพื่อนเสริมรายละเอียดโดยรวมเบ็ดเตล็ด