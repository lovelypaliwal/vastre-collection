require('dotenv').config();
const express = require('express');
const cors = require('cors');
const path = require('path');

require('./db/database'); // initializes + seeds DB on first run

const { router: authRouter } = require('./routes/auth');
const productsRouter = require('./routes/products');
const ordersRouter = require('./routes/orders');

const app = express();
const PORT = process.env.PORT || 3000;

app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

app.use('/uploads', express.static(path.join(__dirname, 'uploads')));
app.use(express.static(path.join(__dirname, 'public')));

app.use('/api/auth', authRouter);
app.use('/api/products', productsRouter);
app.use('/api/orders', ordersRouter);

app.get('/api/health', (req, res) => res.json({ ok: true, service: 'Vastré Collection API' }));

// Fallback: serve storefront for any non-API route (simple SPA-friendly routing)
app.get('*', (req, res, next) => {
  if (req.path.startsWith('/api/') || req.path.startsWith('/uploads/')) return next();
  res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

app.use((err, req, res, next) => {
  console.error(err);
  res.status(500).json({ error: err.message || 'Something went wrong' });
});

app.listen(PORT, () => {
  console.log(`\nVastré Collection server running at http://localhost:${PORT}`);
  console.log(`Storefront:  http://localhost:${PORT}/`);
  console.log(`Admin panel: http://localhost:${PORT}/admin.html\n`);
});
