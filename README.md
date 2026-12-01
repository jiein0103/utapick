# Karaoke Picker

YouTube Music のプレイリストを同期し、Gemini AI でジャンル・スピード感・推定BPM・音域を自動分類して、カラオケの選曲を効率化するための個人用 Web アプリです。

## 主な機能

- **ランダム選曲（抽選）**: ジャンル（AND / OR / NOT除外）、スピード感、喉の調子・音域、アーティスト、今日歌った曲の除外でリアルタイム絞り込み
- **YouTube Music 同期 & Gemini AI 自動分類**: プレイリストを全件取得し、新規追加曲のみを 18 曲ずつのバッチで自動分類（手動編集は保護）
- **曲一覧・手動編集**: キーワード検索・絞り込み・各タグや曲名の手動修正・手動追加
- **セトリ履歴**: 今日歌った曲を時刻つきで記録、テキストコピーで LINE 等に共有、リセット対応
- **完全クライアントサイド永続化 & JSON移行**: すべて `localStorage` に保存し、JSON エクスポート / インポートで PC・スマホ間のデータ移行が可能

## ローカル開発

```bash
npm install
npm run dev
```

## ビルド

```bash
npm run build
```

## GitHub Pages 公開

`main` ブランチへプッシュすると `.github/workflows/deploy.yml` により自動ビルド・デプロイされます。
GitHub リポジトリの **Settings > Pages > Build and deployment > Source** を **GitHub Actions** に設定してください。
