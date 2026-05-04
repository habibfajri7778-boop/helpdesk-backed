const express = require('express');
const router = express.Router();
const db = require('../config/db');
const { verifyToken } = require('../middleware/auth');

// POST /api/comments - Tambah komentar
router.post('/', verifyToken, async (req, res) => {
  const { ticket_id, isi } = req.body;

  if (!ticket_id || !isi) {
    return res.status(400).json({ message: 'ticket_id dan isi komentar wajib diisi.' });
  }

  try {
    // Cek tiket ada
    const [tickets] = await db.query('SELECT * FROM tickets WHERE id = ?', [ticket_id]);
    if (tickets.length === 0) {
      return res.status(404).json({ message: 'Tiket tidak ditemukan.' });
    }

    // User biasa hanya bisa komentar di tiketnya sendiri
    if (req.user.role !== 'admin' && tickets[0].user_id !== req.user.id) {
      return res.status(403).json({ message: 'Anda tidak punya akses ke tiket ini.' });
    }

    await db.query(
      'INSERT INTO comments (ticket_id, user_id, isi) VALUES (?, ?, ?)',
      [ticket_id, req.user.id, isi]
    );

    res.status(201).json({ message: 'Komentar berhasil ditambahkan.' });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Gagal menambahkan komentar.' });
  }
});

module.exports = router;
