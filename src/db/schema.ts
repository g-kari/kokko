import type { Receipt, ReceiptItem, ReceiptWithItems, ExtractedReceiptData } from '../types';

export async function listReceipts(
  db: D1Database,
  page: number,
  limit: number,
): Promise<{ receipts: Receipt[]; total: number }> {
  const offset = (page - 1) * limit;

  const [rows, countRow] = await db.batch([
    db
      .prepare(
        `SELECT * FROM receipts ORDER BY purchase_date DESC, created_at DESC LIMIT ? OFFSET ?`,
      )
      .bind(limit, offset),
    db.prepare(`SELECT COUNT(*) as count FROM receipts`),
  ]);

  const receipts = (rows.results as Receipt[]) ?? [];
  const total = (countRow.results[0] as { count: number })?.count ?? 0;

  return { receipts, total };
}

export async function getReceiptById(
  db: D1Database,
  id: number,
): Promise<ReceiptWithItems | null> {
  const [receiptRow, itemsRow] = await db.batch([
    db.prepare(`SELECT * FROM receipts WHERE id = ?`).bind(id),
    db.prepare(`SELECT * FROM receipt_items WHERE receipt_id = ? ORDER BY id`).bind(id),
  ]);

  const receipt = receiptRow.results[0] as Receipt | undefined;
  if (!receipt) return null;

  const items = (itemsRow.results as ReceiptItem[]) ?? [];
  return { ...receipt, items };
}

export async function insertReceipt(
  db: D1Database,
  data: ExtractedReceiptData,
): Promise<number> {
  const result = await db
    .prepare(
      `INSERT INTO receipts (purchase_date, purchase_time, store_name, total_amount, tax_amount, payment_method, raw_extracted_text)
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
    )
    .bind(
      data.purchase_date,
      data.purchase_time,
      data.store_name,
      data.total_amount,
      data.tax_amount,
      data.payment_method,
      data.raw_text,
    )
    .run();

  const receiptId = result.meta.last_row_id as number;

  if (data.items.length > 0) {
    const itemStmts = data.items.map((item) =>
      db
        .prepare(
          `INSERT INTO receipt_items (receipt_id, item_name, quantity, unit_price, subtotal)
           VALUES (?, ?, ?, ?, ?)`,
        )
        .bind(receiptId, item.item_name, item.quantity, item.unit_price, item.subtotal),
    );
    await db.batch(itemStmts);
  }

  return receiptId;
}

export async function deleteReceiptById(db: D1Database, id: number): Promise<boolean> {
  const result = await db.prepare(`DELETE FROM receipts WHERE id = ?`).bind(id).run();
  return (result.meta.changes ?? 0) > 0;
}
