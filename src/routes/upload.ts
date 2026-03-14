import { Hono } from 'hono';
import type { Env } from '../types';
import { extractReceiptData } from '../services/ai-extractor';
import { insertReceipt } from '../db/schema';

const upload = new Hono<{ Bindings: Env }>();

const MAX_FILE_SIZE = 10 * 1024 * 1024; // 10MB

// POST /api/receipts/upload
upload.post('/upload', async (c) => {
  const start = Date.now();

  let formData: FormData;
  try {
    formData = await c.req.formData();
  } catch {
    return c.json({ error: 'フォームデータの解析に失敗しました' }, 400);
  }

  const fileEntry = formData.get('image');
  if (!fileEntry) {
    return c.json({ error: 'imageフィールドが必要です' }, 400);
  }

  // FormDataEntry は File（Blob + name）として扱う
  const file = fileEntry as unknown as {
    type: string;
    size: number;
    arrayBuffer: () => Promise<ArrayBuffer>;
  };

  if (!file.type || !file.type.startsWith('image/')) {
    return c.json({ error: '画像ファイルのみアップロード可能です' }, 400);
  }

  if (file.size > MAX_FILE_SIZE) {
    return c.json({ error: 'ファイルサイズは10MB以下にしてください' }, 400);
  }

  try {
    // 画像をArrayBufferとして読み込む（メモリ上でのみ保持）
    const buffer = await file.arrayBuffer();
    const imageBytes = new Uint8Array(buffer);

    // AI解析 & 個人情報除去
    const extracted = await extractReceiptData(c.env.AI, imageBytes);

    // DB保存
    const receiptId = await insertReceipt(c.env.DB, extracted);

    const elapsed = Date.now() - start;
    console.log(`[API] POST /api/receipts/upload - status: 201 - ${elapsed}ms`);

    return c.json(
      {
        data: {
          id: receiptId,
          store_name: extracted.store_name,
          purchase_date: extracted.purchase_date,
          total_amount: extracted.total_amount,
          items_count: extracted.items.length,
        },
      },
      201,
    );
  } catch (e) {
    console.error('upload error:', e);
    return c.json({ error: 'レシートの処理に失敗しました' }, 500);
  }
});

export default upload;
