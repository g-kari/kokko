# API設計ルール

対象ファイル: `src/routes/**/*.ts`

## エンドポイント

| メソッド | パス | 説明 |
|---------|------|------|
| `POST` | `/api/receipts/upload` | 画像→AI解析→DB保存 |
| `GET` | `/api/receipts` | 一覧（ページネーション付き） |
| `GET` | `/api/receipts/:id` | 詳細（明細含む） |
| `DELETE` | `/api/receipts/:id` | 削除 |

## レスポンス形式

```typescript
// 成功
{ "data": <payload> }

// 一覧
{ "data": [...], "meta": { "total": number, "page": number, "limit": number } }

// エラー
{ "error": "エラーメッセージ" }
```

## バリデーション

- 入力バリデーションは必須
- ファイルアップロード: 画像形式（image/*）、最大10MB
- ID パラメータ: 整数チェック

## ログ出力（必須）

全APIで以下をログ出力:
```typescript
console.log(`[API] POST /api/receipts/upload - status: 200 - ${ms}ms`);
```

## ステータスコード

- `200` — 成功（GET, DELETE）
- `201` — 作成成功（POST）
- `400` — バリデーションエラー
- `404` — リソース未存在
- `500` — サーバーエラー
