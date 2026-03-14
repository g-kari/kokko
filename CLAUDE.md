# CLAUDE.md

## プロジェクト概要

**kokko** — レシートの写真をアップロードし、AIで読み取った情報（個人情報除去済み）を蓄積・一覧表示するWebアプリ。

デプロイ先: `kokko.0g0.xyz`

## 技術スタック

- **ランタイム**: Cloudflare Workers + Hono
- **AI/OCR**: Cloudflare Workers AI (`@cf/meta/llama-3.2-11b-vision-instruct`)
- **DB**: Cloudflare D1 (SQLite)
- **フロントエンド**: Vanilla HTML/CSS/JS（Workerから静的配信、モバイルファースト）
- **依存**: `hono` のみ（ランタイム）

## ディレクトリ構成

```
kokko/
├── CLAUDE.md
├── .claude/rules/        # トピック別ルール
├── src/
│   ├── index.ts          # Honoエントリーポイント
│   ├── types.ts          # 型定義
│   ├── routes/
│   │   ├── receipts.ts   # レシートCRUD API
│   │   └── upload.ts     # 画像アップロード＆AI処理
│   ├── services/
│   │   ├── ai-extractor.ts   # Workers AI Vision統合
│   │   └── privacy-filter.ts # 個人情報除去
│   ├── db/
│   │   └── schema.ts     # D1クエリヘルパー
│   └── middleware/
│       └── logger.ts     # リクエストログ
├── migrations/
│   └── 0001_initial.sql
├── public/
│   ├── index.html
│   ├── style.css
│   └── app.js
├── wrangler.toml
├── package.json
└── tsconfig.json
```

## ビルド・開発コマンド

```bash
npm run dev          # wrangler dev（ローカル、AIなし）
npm run dev:remote   # wrangler dev --remote（AIあり）
npm run deploy       # wrangler deploy
npm run typecheck    # tsc --noEmit
```

## 注意事項

- Workers AI のローカルテスト: `wrangler dev --remote` が必要
- 元画像は保存しない（メモリ上で処理後に破棄）
- 詳細ルールは `.claude/rules/` 参照
