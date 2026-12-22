const router = require('express').Router();
const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const path = require('path');
const fs = require('fs');
const multer = require('multer');
const User = require('../models/User');
const Product = require('../models/Product');
const Order = require('../models/Order');

/* ---------- ตั้งค่าอัปโหลดรูป ---------- */
const UPLOAD_DIR = path.join(__dirname, '..', 'public', 'uploads');
fs.mkdirSync(UPLOAD_DIR, { recursive: true });

const EXT_BY_MIME = {
  'image/jpeg': '.jpg',
  'image/png': '.png',
  'image/webp': '.webp',
  'image/gif': '.gif'
};

const upload = multer({
  storage: multer.diskStorage({
    destination: UPLOAD_DIR,
    filename: (req, file, cb) =>
      cb(null, Date.now() + '-' + Math.round(Math.random() * 1e6) + EXT_BY_MIME[file.mimetype])
  }),
  limits: { fileSize: 2 * 1024 * 1024 }, // 2MB
  fileFilter: (req, file, cb) =>
    EXT_BY_MIME[file.mimetype] ? cb(null, true) : cb(new Error('รองรับเฉพาะไฟล์ JPG, PNG, WEBP, GIF'))
});

// ห่อ multer เพื่อจับ error แล้วส่งต่อให้ route จัดการเอง
function uploadImage(req, res, next) {
  upload.single('image')(req, res, err => {
    if (err) {
      req.uploadError = err.code === 'LIMIT_FILE_SIZE' ? 'ไฟล์รูปต้องมีขนาดไม่เกิน 2MB' : err.message;
    }
    next();
  });
}

// ลบไฟล์รูปในเครื่อง (เฉพาะรูปที่อัปโหลดไว้ใน /uploads/)
function removeLocalImage(url) {
  if (typeof url !== 'string' || !url.startsWith('/uploads/')) return;
  fs.unlink(path.join(UPLOAD_DIR, path.basename(url)), () => {});
}

/* ---------- Helper ---------- */
function requireAdmin(req, res, next) {
  if (!req.session.isAdmin) return res.redirect('/admin/login');
  next();
}

// คืนค่า { data } ถ้าถูกต้อง หรือ { error } ถ้าไม่ถูกต้อง
function formProduct(body, file) {
  const name = String(body.name || '').trim();
  const description = String(body.description || '').trim();
  const category = String(body.category || '').trim() || 'ทั่วไป';
  const price = Number(body.price);
  const stock = Number(body.stock);
  let imageUrl = String(body.imageUrl || '').trim();

  if (!name || name.length > 100) return { error: 'กรุณากรอกชื่อสินค้า (ไม่เกิน 100 ตัวอักษร)' };
  if (description.length > 500) return { error: 'รายละเอียดต้องไม่เกิน 500 ตัวอักษร' };
  if (!Number.isFinite(price) || price < 0) return { error: 'ราคาต้องเป็นตัวเลขตั้งแต่ 0 ขึ้นไป' };
  if (!Number.isInteger(stock) || stock < 0) return { error: 'จำนวนคงเหลือต้องเป็นจำนวนเต็มตั้งแต่ 0 ขึ้นไป' };

  if (file) {
    imageUrl = '/uploads/' + file.filename; // อัปโหลดไฟล์ใหม่ มีผลเหนือช่องลิงก์
  } else if (imageUrl && !/^(https?:\/\/|\/uploads\/)/i.test(imageUrl)) {
    return { error: 'ลิงก์รูปต้องขึ้นต้นด้วย http:// หรือ https://' };
  }

  return { data: { name, description, category, price, stock, imageUrl } };
}

/* ---------- Login / Logout ---------- */
router.get('/login', (req, res) => res.render('admin/login', { error: null }));

router.post('/login', async (req, res) => {
  const user = await User.findOne({ email: String(req.body.email || '').toLowerCase() });
  if (!user || !(await bcrypt.compare(String(req.body.password || ''), user.passwordHash))) {
    return res.status(401).render('admin/login', { error: 'อีเมลหรือรหัสผ่านไม่ถูกต้อง' });
  }
  if (user.role !== 'admin') {
    return res.status(403).render('admin/login', { error: 'บัญชีนี้ไม่มีสิทธิ์ผู้ดูแลระบบ' });
  }
  req.session.regenerate(err => {
    if (err) return res.status(500).send('Session error');
    req.session.isAdmin = true;
    res.redirect('/admin');
  });
});

router.post('/logout', requireAdmin, (req, res) =>
  req.session.destroy(() => res.redirect('/'))
);

/* ---------- รายการสินค้า ---------- */
router.get('/', requireAdmin, async (req, res) => {
  const q = String(req.query.q || '').slice(0, 80);
  const escaped = q.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const products = await Product
    .find(q ? { name: { $regex: escaped, $options: 'i' } } : {})
    .sort({ createdAt: -1 });
  res.render('admin/index', { products, q });
});

/* ---------- เพิ่มสินค้า ---------- */
router.get('/products/new', requireAdmin, (req, res) =>
  res.render('admin/form', { product: null, error: null })
);

router.post('/products', requireAdmin, uploadImage, async (req, res) => {
  const fail = msg => {
    if (req.file) removeLocalImage('/uploads/' + req.file.filename);
    return res.status(400).render('admin/form', { product: req.body, error: msg });
  };
  if (req.uploadError) return fail(req.uploadError);

  const { data, error } = formProduct(req.body, req.file);
  if (error) return fail(error);

  await Product.create(data);
  res.redirect('/admin');
});

/* ---------- แก้ไขสินค้า ---------- */
router.get('/products/:id/edit', requireAdmin, async (req, res) => {
  if (!mongoose.isValidObjectId(req.params.id)) return res.sendStatus(404);
  const product = await Product.findById(req.params.id);
  if (!product) return res.status(404).send('ไม่พบสินค้า');
  res.render('admin/form', { product, error: null });
});

router.post('/products/:id/edit', requireAdmin, uploadImage, async (req, res) => {
  if (!mongoose.isValidObjectId(req.params.id)) return res.sendStatus(404);

  const fail = msg => {
    if (req.file) removeLocalImage('/uploads/' + req.file.filename);
    return res.status(400).render('admin/form', {
      product: { ...req.body, _id: req.params.id },
      error: msg
    });
  };
  if (req.uploadError) return fail(req.uploadError);

  const { data, error } = formProduct(req.body, req.file);
  if (error) return fail(error);

  const old = await Product.findByIdAndUpdate(req.params.id, data, {
    runValidators: true,
    returnDocument: 'before' // ได้ข้อมูลเก่ากลับมา ไว้ลบรูปเดิม
  });
  if (!old) {
    if (req.file) removeLocalImage(data.imageUrl);
    return res.status(404).send('ไม่พบสินค้า');
  }
  if (old.imageUrl !== data.imageUrl) removeLocalImage(old.imageUrl);
  res.redirect('/admin');
});

/* ---------- ลบสินค้า ---------- */
router.post('/products/:id/delete', requireAdmin, async (req, res) => {
  if (!mongoose.isValidObjectId(req.params.id)) return res.sendStatus(404);
  const deleted = await Product.findByIdAndDelete(req.params.id);
  if (deleted) removeLocalImage(deleted.imageUrl);
  res.redirect('/admin');
});

/* ---------- ออเดอร์ ---------- */
router.get('/orders', requireAdmin, async (req, res) => {
  const orders = await Order.find().sort({ createdAt: -1 });
  res.render('admin/orders', { orders });
});

module.exports = router;