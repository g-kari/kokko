import { Hono } from 'hono';
import type { Env } from '../types';
import { listReceipts, getReceiptById, deleteReceiptById } from '../db/schema';

const receipts = new Hono<{ Bindings: Env }>();

// GET /api/receipts — 一覧
receipts.get('/', async (c) => {
  const page = Math.max(1, parseInt(c.req.query('page') ?? '1', 10));
  const limit = Math.min(100, Math.max(1, parseInt(c.req.query('limit') ?? '20', 10)));

  try {
    const { receipts: data, total } = await listReceipts(c.env.DB, page, limit);
    return c.json({
      data,
      meta: { total, page, limit },
    });
  } catch (e) {
    console.error('listReceipts error:', e);
    return c.json({ error: '一覧の取得に失敗しました' }, 500);
  }
});

// GET /api/receipts/:id — 詳細
receipts.get('/:id', async (c) => {
  const id = parseInt(c.req.param('id'), 10);
  if (isNaN(id)) {
    return c.json({ error: '無効なIDです' }, 400);
  }

  try {
    const receipt = await getReceiptById(c.env.DB, id);
    if (!receipt) {
      return c.json({ error: 'レシートが見つかりません' }, 404);
    }
    return c.json({ data: receipt });
  } catch (e) {
    console.error('getReceiptById error:', e);
    return c.json({ error: '詳細の取得に失敗しました' }, 500);
  }
});

// DELETE /api/receipts/:id — 削除
receipts.delete('/:id', async (c) => {
  const id = parseInt(c.req.param('id'), 10);
  if (isNaN(id)) {
    return c.json({ error: '無効なIDです' }, 400);
  }

  try {
    const deleted = await deleteReceiptById(c.env.DB, id);
    if (!deleted) {
      return c.json({ error: 'レシートが見つかりません' }, 404);
    }
    console.log(`[API] DELETE /api/receipts/${id} - deleted`);
    return c.json({ data: { id } });
  } catch (e) {
    console.error('deleteReceiptById error:', e);
    return c.json({ error: '削除に失敗しました' }, 500);
  }
});

export default receipts;
