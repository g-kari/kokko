import type { ExtractedReceiptData } from '../types';
import { applyPrivacyFilter } from './privacy-filter';

const EXTRACT_PROMPT = `このレシート画像から購入情報を抽出してください。
個人情報（氏名、住所、電話番号、会員番号）は一切含めないでください。

以下のJSON形式のみで回答してください（他のテキストは不要）:
{
  "store_name": "店舗名",
  "purchase_date": "YYYY-MM-DD または null",
  "purchase_time": "HH:MM または null",
  "total_amount": 合計金額（整数、円） または null,
  "tax_amount": 消費税額（整数、円） または null,
  "payment_method": "支払方法 または null",
  "items": [
    {
      "item_name": "商品名",
      "quantity": 数量（整数）,
      "unit_price": 単価（整数、円） または null,
      "subtotal": 小計（整数、円） または null
    }
  ]
}`;

interface AiResponse {
  response?: string;
  result?: { response?: string };
}

function parseAiJson(text: string): Partial<ExtractedReceiptData> {
  // JSON ブロックを抽出
  const jsonMatch = text.match(/\{[\s\S]*\}/);
  if (!jsonMatch) {
    throw new Error('JSON not found in AI response');
  }

  try {
    return JSON.parse(jsonMatch[0]) as Partial<ExtractedReceiptData>;
  } catch {
    // JSON パース失敗時は正規表現フォールバック
    console.warn('[AI] JSON parse failed, using regex fallback');
    const storeName =
      text.match(/"store_name"\s*:\s*"([^"]+)"/)?.[1] ?? 'レシート';
    const totalMatch = text.match(/"total_amount"\s*:\s*(\d+)/);
    return {
      store_name: storeName,
      total_amount: totalMatch ? parseInt(totalMatch[1], 10) : null,
      items: [],
    };
  }
}

export async function extractReceiptData(
  ai: Ai,
  imageBytes: Uint8Array,
): Promise<ExtractedReceiptData> {
  const start = Date.now();
  console.log(`[AI] 画像解析開始: サイズ=${imageBytes.byteLength}bytes`);

  const imageArray = Array.from(imageBytes);

  const response = (await (ai.run as (model: string, input: unknown) => Promise<unknown>)(
    '@cf/meta/llama-3.2-11b-vision-instruct',
    {
      prompt: EXTRACT_PROMPT,
      image: imageArray,
      max_tokens: 1024,
    },
  )) as AiResponse;

  const rawText =
    (response?.response ?? (response?.result?.response)) ?? '';
  const elapsed = Date.now() - start;

  // プライバシーフィルタ適用
  const { filtered: filteredText } = applyPrivacyFilter(rawText);

  let parsed: Partial<ExtractedReceiptData>;
  try {
    parsed = parseAiJson(filteredText);
  } catch (e) {
    console.error('[AI] パース失敗:', e);
    parsed = { store_name: 'レシート', items: [] };
  }

  const result: ExtractedReceiptData = {
    store_name: parsed.store_name ?? 'レシート',
    purchase_date: parsed.purchase_date ?? null,
    purchase_time: parsed.purchase_time ?? null,
    total_amount: parsed.total_amount ?? null,
    tax_amount: parsed.tax_amount ?? null,
    payment_method: parsed.payment_method ?? null,
    items: (parsed.items ?? []).map((item) => ({
      item_name: item.item_name ?? '不明',
      quantity: item.quantity ?? 1,
      unit_price: item.unit_price ?? null,
      subtotal: item.subtotal ?? null,
    })),
    raw_text: filteredText,
  };

  console.log(
    `[AI] 抽出完了: store=${result.store_name}, items=${result.items.length}, total=${result.total_amount} - ${elapsed}ms`,
  );

  return result;
}
