# X to Slack & Notion

Xの投稿をワンクリックでSlackとNotionに保存できるChrome拡張機能です。

## 📋 機能

- ✅ X上の各投稿にアイコンを表示
- ✅ ワンクリックでSlackとNotionに同時送信
- ✅ 投稿本文、投稿者、日時、URLなどを自動保存
- ✅ 送信内容のカスタマイズが可能

## 📦 ファイル構成

```
3/
├── manifest.json           # 拡張機能のマニフェストファイル
├── background.js           # Background Service Worker（API通信処理）
├── content.js              # Content Script（Xページへのアイコン挿入）
├── content.css             # Content Scriptのスタイル
├── popup.html              # ポップアップ設定画面のHTML
├── popup.css               # ポップアップのスタイル
├── popup.js                # ポップアップのロジック
├── options.html            # 詳細設定ページのHTML
├── options.css             # 詳細設定ページのスタイル
├── options.js              # 詳細設定ページのロジック
├── icons/                  # アイコン画像フォルダ
│   ├── icon16.png
│   ├── icon32.png
│   ├── icon48.png
│   └── icon128.png
├── インストール手順書.md   # 詳細なインストール手順
└── README.md               # このファイル
```

## 🚀 クイックスタート

詳細なインストール手順は [インストール手順書.md](./インストール手順書.md) をご覧ください。

### 簡易手順

1. **Slack Webhook URLを取得**
   - Slackで「Incoming Webhooks」アプリを追加
   - Webhook URLをコピー

2. **Notion API Keyを取得**
   - https://www.notion.so/my-integrations でIntegrationを作成
   - Integration Token（`ntn_...`）とDatabase IDを取得
   - データベースにIntegrationを接続

3. **Chrome拡張機能をインストール**
   - `chrome://extensions/` を開く
   - 「デベロッパー モード」をON
   - 「パッケージ化されていない拡張機能を読み込む」でこのフォルダを選択

4. **拡張機能を設定**
   - Chromeツールバーの拡張機能アイコンをクリック
   - Slack Webhook URLとNotion設定を入力
   - 「保存」→「接続テスト」で動作確認

5. **使用開始**
   - X（Twitter）を開く
   - 投稿のアクションバーに表示されるアイコンをクリック

## 💡 使い方

1. X（https://x.com）を開きます
2. 各投稿のアクションバー（ブックマークアイコンの左側）に拡張機能のアイコンが表示されます
3. アイコンをクリックすると、その投稿がSlackとNotionに保存されます
4. 画面右下に「SlackとNotionに保存しました」という通知が表示されます

## ⚙️ 設定項目

### Slack設定
- **Webhook URL**: Incoming Webhooksから取得したURL

### Notion設定
- **API Key**: Integration Token（`secret_`で始まる）
- **Database ID**: 保存先データベースの32文字のID

### 送信オプション
- 投稿者情報を含める
- 投稿日時を含める
- 投稿URLを含める

## 🗂️ Notionデータベース構造（推奨）

| プロパティ名 | Notion UI上の型 | API上の型 | 説明 |
|------------|----------------|-----------|------|
| Name | タイトル | title | 投稿の最初の50文字 |
| 本文 | テキスト | rich_text | 投稿の全文 |
| URL | URL | url | 投稿へのリンク |
| 投稿者 | テキスト | rich_text | ユーザー名とハンドル |
| 投稿日時 | 日付 | date | 投稿が作成された日時 |
| 取得日時 | 日付 | date | 保存した日時 |

> **注意**: NotionのUI上では「テキスト」と表示されますが、これがAPI上の「rich_text」型です。プライベートなデータベースでも問題なく動作します。

## 🔧 技術仕様

- **Manifest Version**: 3
- **対応ブラウザ**: Google Chrome（最新版）
- **対象サイト**: https://x.com / https://twitter.com
- **API**:
  - Slack Incoming Webhooks
  - Notion API v2022-06-28

## 📝 開発情報

### 主要コンポーネント

#### Content Script (`content.js`)
- Xの投稿にアイコンを動的に挿入
- MutationObserverで新しい投稿を監視
- 投稿情報を抽出してBackground Scriptに送信

#### Background Service Worker (`background.js`)
- Slack Incoming Webhooksへの送信処理
- Notion APIへの送信処理
- 設定の管理（Chrome Storage API）

#### Popup UI (`popup.html/css/js`)
- 簡易設定画面
- 接続ステータス表示
- 接続テスト機能

#### Options Page (`options.html/css/js`)
- 詳細設定画面
- 送信オプションのカスタマイズ
- 設定のリセット機能

## ⚠️ 注意事項

1. **デベロッパーモード**
   - この拡張機能はChrome Web Storeで公開されていないため、デベロッパーモードでのインストールが必要です
   - Chromeの起動時に警告が表示される場合がありますが、「キャンセル」で続行できます

2. **Notion Integrationの接続**
   - NotionデータベースにIntegrationを接続することを忘れないでください
   - 接続しないと保存が失敗します

3. **API制限**
   - Slack Incoming Webhooksには1秒あたり1リクエストの制限があります
   - Notion APIには1秒あたり3リクエストの制限があります

4. **プライバシー**
   - この拡張機能はクリックされた投稿の情報のみを送信します
   - タイムライン全体を収集することはありません

## 🐛 トラブルシューティング

問題が発生した場合は、[インストール手順書.md](./インストール手順書.md) の「トラブルシューティング」セクションを参照してください。

よくある問題：
- アイコンが表示されない → ページを再読み込み
- Notionへの送信が失敗 → Integrationの接続を確認
- Slackへの送信が失敗 → Webhook URLを確認

## 📄 ライセンス

このプロジェクトは個人利用・商用利用ともに自由に使用できます。

## 🤝 貢献

バグ報告や機能追加の提案を歓迎します。

## 📮 サポート

詳細なサポート情報は [インストール手順書.md](./インストール手順書.md) をご覧ください。

---

**Version**: 1.0.0  
**Last Updated**: 2024
