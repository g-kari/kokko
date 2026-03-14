# コーディング規約

## TypeScript

- strict mode 有効
- `any` 型は原則禁止（Workers AI レスポンス等やむを得ない場合のみ）
- 型定義は `src/types.ts` に集約
- インターフェース名は `I` プレフィックスなし

## フォーマット

- インデント: 2スペース
- クォート: シングルクォート
- セミコロン: あり
- 末尾カンマ: ES5スタイル（オブジェクト・配列の最後の要素にカンマ）

## Hono ルーティング

```typescript
// ルートは src/routes/*.ts に分割
// index.ts でマウント
app.route('/api/receipts', receiptsRoute);
app.route('/api/receipts', uploadRoute);
```

## D1 クエリ

- 必ず prepared statements を使用
- `db.prepare(sql).bind(...args).first()` / `.all()` / `.run()`
- トランザクションが必要な場合は `db.batch()`

## エラーハンドリング

```typescript
// APIエラーは統一フォーマット
return c.json({ error: 'メッセージ' }, 400);

// 予期しないエラー
try {
  // ...
} catch (e) {
  console.error('操作名 error:', e);
  return c.json({ error: '処理に失敗しました' }, 500);
}
```

## ファイル構成

- ルート1ファイル = 1リソース（receipts, upload）
- サービス層でビジネスロジックを分離
- DB操作は `src/db/schema.ts` のヘルパー経由
