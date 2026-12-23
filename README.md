# DB_shop (ร้านค้าออนไลน์ขนาดเล็ก)

ชื่อกลุ่ม: FurryFutaFemboy

เว็บแอปพลิเคชันแบบ Full Stack สำหรับขายและจัดการสินค้า ลูกค้าดูสินค้า ค้นหา และใส่ตะกร้าได้ ผู้ดูแลระบบ (Admin) เพิ่ม แก้ไข ลบสินค้าได้ ข้อมูลเก็บใน MongoDB

 สมาชิกและหน้าที่

| ชื่อ-นามสกุล | รหัสนักศึกษา | หน้าที่ |

| นาย เทพทัต เเสงอรุณ   6840084116 |  Frontend: Bootstrap, Navbar, Postman  |
| นาย ชโยดม เขียวเจริญ   680010198 |  Backend: REST API |
| นาย เดชาธร อธิวรรธนกุล 6840060527 |  Database: Schema  |
| นาย คุณานนท์ ชัยภติพร 6840009947  |  Frontend : ระบบล็อกอิน ใส่รูปภาพ |

## เทคโนโลยีที่ใช้

- Frontend: HTML, CSS, Bootstrap 5, JavaScript, EJS
- Backend: Node.js, Express 5
- Database: MongoDB Atlas + Mongoose

## วิธีติดตั้งและรัน

1. ติดตั้ง [Node.js](https://nodejs.org) (เวอร์ชัน LTS) และมีบัญชี [MongoDB Atlas](https://www.mongodb.com/atlas) (ใช้ฟรีได้) หรือ MongoDB ในเครื่อง
2. โคลนโปรเจกต์และติดตั้งแพ็กเกจ
   ```bash
   git clone https://github.com/W3n-dy/DB_shop.git
   cd DB_shop
   npm install
   ```
3. สร้างไฟล์ `.env` ไว้ที่โฟลเดอร์หลัก (ระดับเดียวกับ `app.js`) โดยคัดลอกจาก `.env.example` แล้วแก้ค่า
   ```
   MONGODB_URI=mongodb+srv://<username>:<password>@<cluster>.mongodb.net/<ชื่อฐานข้อมูล>
   SESSION_SECRET=ข้อความอะไรก็ได้ที่เดายาก
   PORT=3000
   ```
   - `MONGODB_URI` หาได้จาก Atlas: Database → Connect → Drivers
   - ใน Atlas ต้องเพิ่ม IP ของเครื่องที่ Network Access ด้วย
4. รันเซิร์ฟเวอร์
   ```bash
   npm start
   ```
5. เปิดเบราว์เซอร์ที่ http://localhost:3000
   - หน้าร้านค้า: `/`
   - หน้า Admin: `/admin`

## รายการ API

Base URL: `http://localhost:3000/api`

| Method | Path | ใช้ทำอะไร |
|---|---|---|
| GET | `/products` | ดูสินค้าทั้งหมด |
| GET | `/products/:id` | ดูสินค้า 1 ชิ้น |
| POST | `/products` | เพิ่มสินค้า |
| PUT | `/products/:id` | แก้ไขสินค้า |
| DELETE | `/products/:id` | ลบสินค้า |

ตัวอย่าง Body (JSON) สำหรับ POST / PUT:

```json
{
  "name": "โคมไฟดวงจันทร์ 3D",
  "description": "โคมไฟตั้งโต๊ะ เปลี่ยนสีได้",
  "category": "โคมไฟ",
  "price": 380,
  "stock": 20,
  "imageUrl": "https://picsum.photos/seed/lamp/400/300"
}
```

รหัสสถานะที่ API ตอบกลับ: `200` สำเร็จ, `201` สร้างสำเร็จ, `400` ข้อมูลไม่ถูกต้อง, `404` ไม่พบสินค้า

## โครงสร้างโปรเจกต์

```
app.js          จุดเริ่มต้นของเซิร์ฟเวอร์
models/         Schema ของ Mongoose (Product, User, Order)
routes/         shop.js (หน้าร้าน), admin.js (หน้า Admin), api.js (REST API)
views/          หน้าเว็บ EJS (shop, admin, partials)
public/         ไฟล์ static (CSS, รูป)
```
