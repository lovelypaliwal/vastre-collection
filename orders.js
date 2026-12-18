const express = require('express');
const db = require('../db/database');
const { requireAuth } = require('./auth');

const router = express.Router();

function genOrderCode() {
  return 'VAS' + Math.floor(100000 + Math.random() * 900000);
}

// ---------- Public: place order ----------
// NOTE ON REAL PAYMENTS:
// This endpoint records the order immediately (works fully for Cash on Delivery).
// For UPI / Card / Net Banking / Wallet, to accept REAL money you must create a
// payment-gateway order (e.g. Razorpay) here BEFORE marking payment_status as 'paid',
// then verify the gateway's payment signature in a webhook/callback route.
// Look for the "RAZORPAY INTEGRATION POINT" comment below.
router.post('/', (req, res) => {
  const { customer_name, phone, address, city, state, pincode, address_type, payment_method, items } = req.body;

  if (!customer_name || !phone || !address || !payment_method || !Array.isArray(items) || items.length === 0) {
    return res.status(400).json({ error: 'Missing required order details' });
  }
  if (!/^[0-9]{10}$/.test(phone)) {
    return res.status(400).json({ error: 'Enter a valid 10-digit mobile number' });
  }

  // Recalculate prices server-side from DB (never trust client-sent prices)
  const productStmt = db.prepare('SELECT * FROM products WHERE id = ? AND active = 1');
  let subtotal = 0;
  const resolvedItems = [];
  for (const it of items) {
    const p = productStmt.get(it.product_id);
    if (!p) return res.status(400).json({ error: `Product ${it.product_id} not available` });
    const qty = Math.max(1, Number(it.qty) || 1);
    subtotal += p.price * qty;
    resolvedItems.push({ product_id: p.id, product_name: p.name, price: p.price, qty });
  }
  const delivery_fee = subtotal > 999 ? 0 : 79;
  const total = subtotal + delivery_fee;
  const order_code = genOrderCode();

  // ===== RAZORPAY INTEGRATION POINT =====
  // if (['upi','card','netbanking','wallet'].includes(payment_method)) {
  //   const Razorpay = require('razorpay');
  //   const instance = new Razorpay({ key_id: process.env.RAZORPAY_KEY_ID, key_secret: process.env.RAZORPAY_KEY_SECRET });
  //   const rzpOrder = await instance.orders.create({ amount: total * 100, currency: 'INR', receipt: order_code });
  //   // return rzpOrder.id to the frontend, open Razorpay Checkout, verify signature in a webhook,
  //   // then update payment_status to 'paid' only after verification succeeds.
  // }
  // ========================================

  const insertOrder = db.prepare(`INSERT INTO orders
    (order_code, customer_name, phone, address, city, state, pincode, address_type, payment_method, payment_status, subtotal, delivery_fee, total)
    VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?)`);
  const insertItem = db.prepare(`INSERT INTO order_items (order_id, product_id, product_name, price, qty) VALUES (?,?,?,?,?)`);

  const tx = db.transaction(() => {
    const payment_status = payment_method === 'cod' ? 'pending_cod' : 'pending';
    const info = insertOrder.run(order_code, customer_name, phone, address, city || '', state || '', pincode || '', address_type || 'Home', payment_method, payment_status, subtotal, delivery_fee, total);
    for (const it of resolvedItems) insertItem.run(info.lastInsertRowid, it.product_id, it.product_name, it.price, it.qty);
    return info.lastInsertRowid;
  });

  const orderId = tx();
  res.status(201).json({ order_code, order_id: orderId, subtotal, delivery_fee, total });
});

// ---------- Public: look up an order by code + phone (order tracking) ----------
router.get('/track/:code', (req, res) => {
  const { phone } = req.query;
  const order = db.prepare('SELECT * FROM orders WHERE order_code = ? AND phone = ?').get(req.params.code, phone);
  if (!order) return res.status(404).json({ error: 'Order not found. Check your order ID and phone number.' });
  const items = db.prepare('SELECT * FROM order_items WHERE order_id = ?').all(order.id);
  res.json({ ...order, items });
});

// ---------- Admin: list all orders ----------
router.get('/', requireAuth, (req, res) => {
  const orders = db.prepare('SELECT * FROM orders ORDER BY created_at DESC').all();
  const itemsStmt = db.prepare('SELECT * FROM order_items WHERE order_id = ?');
  const withItems = orders.map(o => ({ ...o, items: itemsStmt.all(o.id) }));
  res.json(withItems);
});

// ---------- Admin: update order/payment status ----------
router.put('/:id/status', requireAuth, (req, res) => {
  const { order_status, payment_status } = req.body;
  const existing = db.prepare('SELECT * FROM orders WHERE id = ?').get(req.params.id);
  if (!existing) return res.status(404).json({ error: 'Order not found' });
  db.prepare('UPDATE orders SET order_status = COALESCE(?, order_status), payment_status = COALESCE(?, payment_status) WHERE id = ?')
    .run(order_status || null, payment_status || null, req.params.id);
  res.json(db.prepare('SELECT * FROM orders WHERE id = ?').get(req.params.id));
});

module.exports = router;
