const router = require('express').Router();
const mongoose = require('mongoose');
const Product = require('../models/Product');
const Order = require('../models/Order');
router.get('/', async (req, res) => {
  const q = String(req.query.q || '').slice(0, 80);
  const escaped = q.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const products = await Product.find(q ? { name: { $regex: escaped, $options: 'i' } } : {}).sort({ createdAt: -1 });
  res.render('shop/index', { products, q });
});
router.get('/product/:id', async (req, res) => {
  if (!mongoose.isValidObjectId(req.params.id)) return res.sendStatus(404);
  const product = await Product.findById(req.params.id);
  if (!product) return res.sendStatus(404);
  res.render('shop/detail', { product });
});
router.post('/cart/add/:id', async (req, res) => {
  if (!mongoose.isValidObjectId(req.params.id)) return res.sendStatus(404);
  const product = await Product.findById(req.params.id);
  if (!product || product.stock < 1) return res.status(400).send('สินค้าหมดหรือไม่พบสินค้า');
  const cart = req.session.cart || {};
  cart[product.id] = Math.min((cart[product.id] || 0) + 1, product.stock);
  req.session.cart = cart;
  res.redirect('/cart');
});
async function cartDetails(cart) {
  const ids = Object.keys(cart).filter(id => mongoose.isValidObjectId(id));
  const products = await Product.find({ _id: { $in: ids } });
  const items = products.map(p => ({ product: p, quantity: Math.min(cart[p.id], p.stock) })).filter(i => i.quantity > 0);
  return { items, total: items.reduce((sum, i) => sum + i.quantity * i.product.price, 0) };
}
router.get('/cart', async (req, res) => {
  const detail = await cartDetails(req.session.cart || {});
  res.render('shop/cart', { ...detail, error: null });
});
router.post('/cart/remove/:id', (req, res) => {
  if (req.session.cart) delete req.session.cart[req.params.id];
  res.redirect('/cart');
});
router.post('/checkout', async (req, res) => {
  const customerName = String(req.body.customerName || '').trim();
  const phone = String(req.body.phone || '').trim();
  const { items, total } = await cartDetails(req.session.cart || {});
  if (!customerName || !phone || items.length === 0) {
    return res.status(400).render('shop/cart', { items, total, error: 'กรุณากรอกชื่อ เบอร์โทร และเลือกสินค้า' });
  }
  // LAB only: simple stock updates. Production should use MongoDB transactions
  // and handle concurrent purchases atomically.
  for (const item of items) {
    const result = await Product.updateOne({ _id: item.product.id, stock: { $gte: item.quantity } }, { $inc: { stock: -item.quantity } });
    if (!result.modifiedCount) return res.status(409).send('สต็อกเปลี่ยน กรุณากลับไปตรวจตะกร้า');
  }
  const order = await Order.create({
    customerName, phone, total,
    items: items.map(i => ({ product: i.product.id, name: i.product.name, quantity: i.quantity, unitPrice: i.product.price }))
  });
  req.session.cart = {};
  res.render('shop/success', { order });
});
module.exports = router;
