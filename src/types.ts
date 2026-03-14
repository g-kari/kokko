export interface Env {
  DB: D1Database;
  AI: Ai;
}

export interface Receipt {
  id: number;
  purchase_date: string | null;
  purchase_time: string | null;
  store_name: string;
  total_amount: number | null;
  tax_amount: number | null;
  payment_method: string | null;
  raw_extracted_text: string | null;
  created_at: string;
}

export interface ReceiptItem {
  id: number;
  receipt_id: number;
  item_name: string;
  quantity: number;
  unit_price: number | null;
  subtotal: number | null;
}

export interface ReceiptWithItems extends Receipt {
  items: ReceiptItem[];
}

export interface ExtractedReceiptData {
  store_name: string;
  purchase_date: string | null;
  purchase_time: string | null;
  total_amount: number | null;
  tax_amount: number | null;
  payment_method: string | null;
  items: Array<{
    item_name: string;
    quantity: number;
    unit_price: number | null;
    subtotal: number | null;
  }>;
  raw_text: string;
}
