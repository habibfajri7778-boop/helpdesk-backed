const express = require('express');
const router = express.Router();
const db = require('../config/db');
const { verifyToken, adminOnly } = require('../middleware/auth');

// Generate kode tiket otomatis
async function generateKode() {
  const [rows] = await db.query('SELECT COUNT(*) as total FROM tickets');
  const number = rows[0].total + 1;
  return `TKT-${String(number).padStart(3, '0')}`;
}

// GET /api/tickets - Ambil semua tiket
// Admin: semua tiket | User: tiket milik sendiri
router.get('/', verifyToken, async (req, res) => {
  try {
    let query = `
      SELECT t.*, u.nama as nama_user, u.email as email_user
      FROM tickets t
      JOIN users u ON t.user_id = u.id
    `;
    let params = [];

    if (req.user.role !== 'admin') {
      query += ' WHERE t.user_id = ?';
      params.push(req.user.id);
    }

    query += ' ORDER BY t.created_at DESC';

    const [tickets] = await db.query(query, params);
    res.json(tickets);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Gagal mengambil data tiket.' });
  }
});

// GET /api/tickets/:id - Detail tiket
router.get('/:id', verifyToken, async (req, res) => {
  try {
    const [tickets] = await db.query(`
      SELECT t.*, u.nama as nama_user, u.email as email_user
      FROM tickets t
      JOIN users u ON t.user_id = u.id
      WHERE t.id = ?
    `, [req.params.id]);

    if (tickets.length === 0) {
      return res.status(404).json({ message: 'Tiket tidak ditemukan.' });
    }

    const ticket = tickets[0];

    // User biasa hanya bisa lihat tiket miliknya
    if (req.user.role !== 'admin' && ticket.user_id !== req.user.id) {
      return res.status(403).json({ message: 'Anda tidak punya akses ke tiket ini.' });
    }

    // Ambil komentar
    const [comments] = await db.query(`
      SELECT c.*, u.nama as nama_user, u.role
      FROM comments c
      JOIN users u ON c.user_id = u.id
      WHERE c.ticket_id = ?
      ORDER BY c.created_at ASC
    `, [req.params.id]);

    res.json({ ...ticket, comments });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Gagal mengambil detail tiket.' });
  }
});

// POST /api/tickets - Buat tiket baru
router.post('/', verifyToken, async (req, res) => {
  const { judul, deskripsi, kategori, prioritas } = req.body;

  if (!judul || !deskripsi) {
    return res.status(400).json({ message: 'Judul dan deskripsi wajib diisi.' });
  }

  try {
    const kode = await generateKode();

    await db.query(
      'INSERT INTO tickets (kode, judul, deskripsi, kategori, prioritas, user_id) VALUES (?, ?, ?, ?, ?, ?)',
      [kode, judul, deskripsi, kategori || 'Umum', prioritas || 'Sedang', req.user.id]
    );

    res.status(201).json({ message: `Tiket ${kode} berhasil dibuat!`, kode });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Gagal membuat tiket.' });
  }
});

// PUT /api/tickets/:id/status - Update status (admin only)
router.put('/:id/status', verifyToken, adminOnly, async (req, res) => {
  const { status } = req.body;
  const validStatus = ['Baru', 'Diproses', 'Menunggu', 'Selesai', 'Ditutup'];

  if (!validStatus.includes(status)) {
    return res.status(400).json({ message: 'Status tidak valid.' });
  }

  try {
    await db.query('UPDATE tickets SET status = ? WHERE id = ?', [status, req.params.id]);
    res.json({ message: 'Status tiket berhasil diperbarui.' });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Gagal memperbarui status.' });
  }
});

// DELETE /api/tickets/:id - Hapus tiket (admin only)
router.delete('/:id', verifyToken, adminOnly, async (req, res) => {
  try {
    await db.query('DELETE FROM tickets WHERE id = ?', [req.params.id]);
    res.json({ message: 'Tiket berhasil dihapus.' });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Gagal menghapus tiket.' });
  }
});

module.exports = router;
