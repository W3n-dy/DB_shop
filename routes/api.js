const router = require('express').Router();
const mongoose = require('mongoose');
const Product = require('../models/Product');

// ตรวจว่า :id ที่ส่งมาเป็น ObjectId ที่ถูกต้อง
function checkId(req, res, next) {
  if (!mongoose.isValidObjectId(req.params.id)) {
    return res.status(400).json({ error: 'id ไม่ถูกต้อง' });
  }
  next();
}

// GET /api/products  ดูสินค้าทั้งหมด
router.get('/products', async (req, res) => {
  const products = await Product.find().sort({ createdAt: -1 });
  res.json(products);
});

// GET /api/products/:id  ดูสินค้า 1 ชิ้น
router.get('/products/:id', checkId, async (req, res) => {
  const product = await Product.findById(req.params.id);
  if (!product) return res.status(404).json({ error: 'ไม่พบสินค้า' });
  res.json(product);
});

// POST /api/products  เพิ่มสินค้า (ส่งข้อมูลเป็น JSON ใน req.body)
router.post('/products', async (req, res) => {
  try {
    const product = await Product.create(req.body);
    res.status(201).json(product);
  } catch (err) {
    res.status(400).json({ error: err.message }); // เช่น ลืมกรอกชื่อ หรือราคาติดลบ
  }
});

// PUT /api/products/:id  แก้ไขสินค้า
router.put('/products/:id', checkId, async (req, res) => {
  try {
    const product = await Product.findByIdAndUpdate(req.params.id, req.body, {
      returnDocument: 'after', // ส่งข้อมูลใหม่กลับมา
      runValidators: true
    });
    if (!product) return res.status(404).json({ error: 'ไม่พบสินค้า' });
    res.json(product);
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

// DELETE /api/products/:id  ลบสินค้า
router.delete('/products/:id', checkId, async (req, res) => {
  const product = await Product.findByIdAndDelete(req.params.id);
  if (!product) return res.status(404).json({ error: 'ไม่พบสินค้า' });
  res.json({ message: 'ลบสินค้าเรียบร้อย', id: product._id });
});

module.exports = router;