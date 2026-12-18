const express = require('express');
const multer = require('multer');
const path = require('path');
const fs = require('fs');
const db = require('../db/database');
const { requireAuth } = require('./auth');

const router = express.Router();

const uploadDir = path.join(__dirname, '..', 'uploads');
if (!fs.existsSync(uploadDir)) fs.mkdirSync(uploadDir, { recursive: true });

const storage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, uploadDir),
  filename: (req, file, cb) => {
    const ext = path.extname(file.originalname).toLowerCase();
    cb(null, `product-${Date.now()}${ext}`);
  }
});
const upload = multer({
  storage,
  limits: { fileSize: 5 * 1024 * 1024 },
  fileFilter: (req, file, cb) => {
    const ok = ['.jpg', '.jpeg', '.png', '.webp'].includes(path.extname(file.originalname).toLowerCase());
    cb(ok ? null : new Error('Only jpg, png or webp images are allowed'), ok);
  }
});

// ---------- Public: list active products ----------
router.get('/', (req, res) => {
  const { category, q } = req.query;
  let sql = 'SELECT * FROM products WHERE active = 1';
  const params = [];
  if (category && category !== 'All') { sql += ' AND category = ?'; params.push(category); }
  if (q) { sql += ' AND name LIKE ?'; params.push(`%${q}%`); }
  sql += ' ORDER BY created_at DESC';
  const rows = db.prepare(sql).all(...params);
  res.json(rows);
});

// ---------- Public: single product ----------
router.get('/:id', (req, res) => {
  const row = db.prepare('SELECT * FROM products WHERE id = ?').get(req.params.id);
  if (!row) return res.status(404).json({ error: 'Product not found' });
  res.json(row);
});

// ---------- Admin: list ALL (including inactive) ----------
router.get('/admin/all', requireAuth, (req, res) => {
  res.json(db.prepare('SELECT * FROM products ORDER BY created_at DESC').all());
});

// ---------- Admin: create ----------
router.post('/', requireAuth, upload.single('image'), (req, res) => {
  const { name, category, price, mrp, description, color, stock } = req.body;
  if (!name || !category || !price || !mrp) return res.status(400).json({ error: 'Name, category, price and MRP are required' });
  const image_path = req.file ? `/uploads/${req.file.filename}` : '';
  const info = db.prepare(`INSERT INTO products (name, category, price, mrp, description, color, image_path, stock)
    VALUES (?,?,?,?,?,?,?,?)`).run(name, category, Number(price), Number(mrp), description || '', color || '#c9a24b', image_path, Number(stock) || 20);
  res.status(201).json(db.prepare('SELECT * FROM products WHERE id = ?').get(info.lastInsertRowid));
});

// ---------- Admin: update ----------
router.put('/:id', requireAuth, upload.single('image'), (req, res) => {
  const existing = db.prepare('SELECT * FROM products WHERE id = ?').get(req.params.id);
  if (!existing) return res.status(404).json({ error: 'Product not found' });
  const { name, category, price, mrp, description, color, stock, active } = req.body;
  const image_path = req.file ? `/uploads/${req.file.filename}` : existing.image_path;
  db.prepare(`UPDATE products SET name=?, category=?, price=?, mrp=?, description=?, color=?, image_path=?, stock=?, active=? WHERE id=?`)
    .run(
      name ?? existing.name,
      category ?? existing.category,
      price !== undefined ? Number(price) : existing.price,
      mrp !== undefined ? Number(mrp) : existing.mrp,
      description ?? existing.description,
      color ?? existing.color,
      image_path,
      stock !== undefined ? Number(stock) : existing.stock,
      active !== undefined ? Number(active) : existing.active,
      req.params.id
    );
  res.json(db.prepare('SELECT * FROM products WHERE id = ?').get(req.params.id));
});

// ---------- Admin: delete ----------
router.delete('/:id', requireAuth, (req, res) => {
  const existing = db.prepare('SELECT * FROM products WHERE id = ?').get(req.params.id);
  if (!existing) return res.status(404).json({ error: 'Product not found' });
  db.prepare('DELETE FROM products WHERE id = ?').run(req.params.id);
  res.json({ ok: true });
});

module.exports = router;
