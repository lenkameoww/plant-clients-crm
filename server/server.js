const express = require('express');
const cors = require('cors');
const { DatabaseSync } = require('node:sqlite');
const crypto = require('node:crypto');
const path = require('path');
const DB_PATH = process.env.DB_PATH || 'customers.db';
const app = express();
const PORT = process.env.PORT || 3000;

app.use(cors({
  origin: true, // разрешает запросы с любого домена, включая ваш *.up.railway.app
  methods: ["GET", "POST", "PUT", "DELETE", "OPTIONS"],
  allowedHeaders: ["Content-Type"]
}));
app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));

// Подключаемся к файлу базы данных. Если файла нет — он создастся.
const db = new DatabaseSync(DB_PATH);

// Создаём таблицу, если её ещё нет
db.exec(`
  CREATE TABLE IF NOT EXISTS customers (
    id TEXT PRIMARY KEY,
    nickname TEXT NOT NULL,
    plants_json TEXT NOT NULL,
    amount INTEGER NOT NULL,
    type TEXT NOT NULL,
    status TEXT NOT NULL,
    is_paid INTEGER NOT NULL DEFAULT 0,
    is_memo_offered INTEGER NOT NULL DEFAULT 0,
    created_at TEXT,
    scheduled_date TEXT,
    fullname TEXT,
    phone TEXT,
    pvz TEXT,
    company TEXT,
    delivery_payment TEXT,
    delivery_cost INTEGER DEFAULT 0,
    delivery_date TEXT,
    pickup_date TEXT
  )
`);

// Превращает строку из БД в объект, который ждёт фронтенд
function rowToCustomer(row) {
  return {
    id: row.id,
    nickname: row.nickname,
    plants: JSON.parse(row.plants_json),
    amount: row.amount,
    type: row.type,
    status: row.status,
    isPaid: !!row.is_paid,
    isMemoOffered: !!row.is_memo_offered,
    createdAt: row.created_at,
    scheduledDate: row.scheduled_date,
    fullname: row.fullname,
    phone: row.phone,
    pvz: row.pvz,
    company: row.company,
    deliveryPayment: row.delivery_payment,
    deliveryCost: row.delivery_cost,
    deliveryDate: row.delivery_date,
    pickupDate: row.pickup_date
  };
}

// GET — вернуть всех покупателей
app.get('/api/customers', (req, res) => {
  try {
    const rows = db.prepare('SELECT * FROM customers ORDER BY created_at DESC').all();
    res.json(rows.map(rowToCustomer));
  } catch (e) {
    console.error(e);
    res.status(500).json({ error: 'Ошибка чтения из БД' });
  }
});

// POST — создать нового
app.post('/api/customers', (req, res) => {
  try {
    const c = req.body;
    const id = crypto.randomUUID();

    db.prepare(`
      INSERT INTO customers (
        id, nickname, plants_json, amount, type, status,
        is_paid, is_memo_offered, created_at, scheduled_date,
        fullname, phone, pvz, company,
        delivery_payment, delivery_cost, delivery_date, pickup_date
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `).run(
      id,
      c.nickname,
      JSON.stringify(c.plants || []),
      c.amount || 0,
      c.type,
      c.status,
      c.isPaid ? 1 : 0,
      c.isMemoOffered ? 1 : 0,
      c.createdAt || null,
      c.scheduledDate || null,
      c.fullname || null,
      c.phone || null,
      c.pvz || null,
      c.company || null,
      c.deliveryPayment || null,
      c.deliveryCost || 0,
      c.deliveryDate || null,
      c.pickupDate || null
    );

    res.status(201).json({ ...c, id });
  } catch (e) {
    console.error(e);
    res.status(500).json({ error: 'Ошибка записи в БД' });
  }
});

// PUT — обновить по id
app.put('/api/customers/:id', (req, res) => {
  try {
    const existing = db.prepare('SELECT * FROM customers WHERE id = ?').get(req.params.id);
    if (!existing) return res.status(404).json({ error: 'Not found' });

    const c = req.body;
    db.prepare(`
      UPDATE customers SET
        nickname = ?, plants_json = ?, amount = ?, type = ?, status = ?,
        is_paid = ?, is_memo_offered = ?, created_at = ?, scheduled_date = ?,
        fullname = ?, phone = ?, pvz = ?, company = ?,
        delivery_payment = ?, delivery_cost = ?, delivery_date = ?, pickup_date = ?
      WHERE id = ?
    `).run(
      c.nickname,
      JSON.stringify(c.plants || []),
      c.amount || 0,
      c.type,
      c.status,
      c.isPaid ? 1 : 0,
      c.isMemoOffered ? 1 : 0,
      c.createdAt || null,
      c.scheduledDate || null,
      c.fullname || null,
      c.phone || null,
      c.pvz || null,
      c.company || null,
      c.deliveryPayment || null,
      c.deliveryCost || 0,
      c.deliveryDate || null,
      c.pickupDate || null,
      req.params.id
    );

    res.json({ ...c, id: req.params.id });
  } catch (e) {
    console.error(e);
    res.status(500).json({ error: 'Ошибка обновления' });
  }
});

// DELETE — удалить по id
app.delete('/api/customers/:id', (req, res) => {
  try {
    db.prepare('DELETE FROM customers WHERE id = ?').run(req.params.id);
    res.status(204).send();
  } catch (e) {
    console.error(e);
    res.status(500).json({ error: 'Ошибка удаления' });
  }
});

app.listen(PORT, '0.0.0.0', () => {
  console.log(`Сервер запущен: http://localhost:${PORT}`);
});;