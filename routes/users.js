const express = require('express');
const router = express.Router();
const db = require('../config/db');
const { verifyToken, adminOnly } = require('../middleware/auth');

// GET /api/users - Ambil semua user (admin only)
router.get('/', verifyToken, adminOnly, async (req, res) => {
  try {
    const [users] = await db.query(
      'SELECT id, nama, email, role, created_at FROM users ORDER BY created_at DESC'
    );
    res.json(users);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Gagal mengambil data user.' });
  }
});

// GET /api/users/stats - Statistik dashboard (admin only)
router.get('/stats', verifyToken, adminOnly, async (req, res) => {
  try {
    const [total] = await db.query('SELECT COUNT(*) as total FROM tickets');
    const [baru] = await db.query("SELECT COUNT(*) as total FROM tickets WHERE status = 'Baru'");
    const [diproses] = await db.query("SELECT COUNT(*) as total FROM tickets WHERE status = 'Diproses'");
    const [selesai] = await db.query("SELECT COUNT(*) as total FROM tickets WHERE status = 'Selesai'");
    const [kritis] = await db.query("SELECT COUNT(*) as total FROM tickets WHERE prioritas = 'Kritis'");
    const [totalUser] = await db.query("SELECT COUNT(*) as total FROM users WHERE role = 'user'");

    res.json({
      total: total[0].total,
      baru: baru[0].total,
      diproses: diproses[0].total,
      selesai: selesai[0].total,
      kritis: kritis[0].total,
      totalUser: totalUser[0].total,
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Gagal mengambil statistik.' });
  }
});

module.exports = router;
