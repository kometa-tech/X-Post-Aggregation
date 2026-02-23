// Popup Script - 設定画面のロジック

document.addEventListener('DOMContentLoaded', async () => {
  // 要素の取得
  const slackWebhookUrl = document.getElementById('slackWebhookUrl');
  const notionApiKey = document.getElementById('notionApiKey');
  const notionDatabaseId = document.getElementById('notionDatabaseId');
  const includeUserInfo = document.getElementById('includeUserInfo');
  const includeDate = document.getElementById('includeDate');
  const includeUrl = document.getElementById('includeUrl');
  const saveButton = document.getElementById('saveButton');
  const testButton = document.getElementById('testButton');
  const messageDiv = document.getElementById('message');
  const slackStatus = document.getElementById('slackStatus');
  const notionStatus = document.getElementById('notionStatus');
  const helpLink = document.getElementById('helpLink');
  
  // 保存された設定を読み込む
  const settings = await chrome.storage.sync.get([
    'slackWebhookUrl',
    'notionApiKey',
    'notionDatabaseId',
    'includeUserInfo',
    'includeDate',
    'includeUrl'
  ]);
  
  if (settings.slackWebhookUrl) {
    slackWebhookUrl.value = settings.slackWebhookUrl;
    slackStatus.textContent = '✓';
    slackStatus.classList.add('active');
  } else {
    slackStatus.classList.add('inactive');
  }
  
  if (settings.notionApiKey) {
    notionApiKey.value = settings.notionApiKey;
  }
  
  if (settings.notionDatabaseId) {
    notionDatabaseId.value = settings.notionDatabaseId;
  }
  
  if (settings.notionApiKey && settings.notionDatabaseId) {
    notionStatus.textContent = '✓';
    notionStatus.classList.add('active');
  } else {
    notionStatus.classList.add('inactive');
  }
  
  includeUserInfo.checked = settings.includeUserInfo !== false;
  includeDate.checked = settings.includeDate !== false;
  includeUrl.checked = settings.includeUrl !== false;
  
  // 保存ボタンのイベントリスナー
  saveButton.addEventListener('click', async () => {
    const newSettings = {
      slackWebhookUrl: slackWebhookUrl.value.trim(),
      notionApiKey: notionApiKey.value.trim(),
      notionDatabaseId: notionDatabaseId.value.trim(),
      includeUserInfo: includeUserInfo.checked,
      includeDate: includeDate.checked,
      includeUrl: includeUrl.checked
    };
    
    // 入力検証
    if (newSettings.slackWebhookUrl && !newSettings.slackWebhookUrl.startsWith('https://hooks.slack.com/')) {
      showMessage('Slack Webhook URLの形式が正しくありません', 'error');
      return;
    }
    
    if (newSettings.notionApiKey && !newSettings.notionApiKey.startsWith('ntn_')) {
      showMessage('Notion API Keyの形式が正しくありません（ntn_で始まる必要があります）', 'error');
      return;
    }
    
    if (!newSettings.slackWebhookUrl && !newSettings.notionApiKey) {
      showMessage('SlackまたはNotionの設定が必要です', 'error');
      return;
    }
    
    try {
      await chrome.storage.sync.set(newSettings);
      showMessage('設定を保存しました', 'success');
      
      // ステータス更新
      if (newSettings.slackWebhookUrl) {
        slackStatus.textContent = '✓';
        slackStatus.classList.add('active');
        slackStatus.classList.remove('inactive');
      } else {
        slackStatus.textContent = '⚫';
        slackStatus.classList.add('inactive');
        slackStatus.classList.remove('active');
      }
      
      if (newSettings.notionApiKey && newSettings.notionDatabaseId) {
        notionStatus.textContent = '✓';
        notionStatus.classList.add('active');
        notionStatus.classList.remove('inactive');
      } else {
        notionStatus.textContent = '⚫';
        notionStatus.classList.add('inactive');
        notionStatus.classList.remove('active');
      }
    } catch (error) {
      showMessage('設定の保存に失敗しました', 'error');
      console.error(error);
    }
  });
  
  // 接続テストボタンのイベントリスナー
  testButton.addEventListener('click', async () => {
    const testData = {
      text: 'これはテスト投稿です。X to Slack & Notion拡張機能の接続テストを実行しています。',
      userName: 'テストユーザー',
      userHandle: 'testuser',
      url: 'https://x.com/test/status/1234567890',
      date: new Date().toISOString()
    };
    
    testButton.disabled = true;
    testButton.textContent = 'テスト中...';
    
    try {
      const response = await chrome.runtime.sendMessage({
        action: 'saveTweet',
        data: testData
      });
      
      if (response.success) {
        const results = [];
        if (response.results.slack) results.push('✓ Slack');
        if (response.results.notion) results.push('✓ Notion');
        
        let successMsg = '接続テスト成功\n\n';
        if (results.length > 0) {
          successMsg += results.join('\n') + '\n\n送信完了しました';
        } else {
          successMsg += '送信先が設定されていません';
        }
        showMessage(successMsg, 'success');
      } else {
        showMessage('接続テスト失敗\n\n' + response.error, 'error');
      }
    } catch (error) {
      showMessage('接続テストエラー\n\n' + error.message, 'error');
    } finally {
      testButton.disabled = false;
      testButton.textContent = '接続テスト';
    }
  });
  
  // ヘルプリンクのイベントリスナー
  helpLink.addEventListener('click', (e) => {
    e.preventDefault();
    const helpText = `
【Slack Webhook URLの取得方法】
1. Slackワークスペースの設定から「アプリ」を選択
2. 「Incoming Webhooks」を検索してインストール
3. チャンネルを選択してWebhook URLを取得

【Notion API Keyの取得方法】
1. https://www.notion.so/my-integrations にアクセス
2. 「新しいインテグレーション」を作成
3. 表示されるトークン（secret_...）をコピー

【Notion Database IDの取得方法】
1. Notionでデータベースページを開く
2. URLの「?」の前の32文字がDatabase ID
   例: notion.so/abc123...def456?v=...
       → abc123...def456 がDatabase ID
3. データベースにインテグレーションを接続
   （データベース右上の「...」→「接続」→作成したインテグレーション）
    `;
    alert(helpText.trim());
  });
  
  // パスワード表示/非表示トグル
  document.querySelectorAll('.toggle-visibility').forEach(button => {
    button.addEventListener('click', () => {
      const targetId = button.getAttribute('data-target');
      const input = document.getElementById(targetId);
      
      if (input.type === 'password') {
        input.type = 'text';
        button.classList.add('visible');
      } else {
        input.type = 'password';
        button.classList.remove('visible');
      }
    });
  });
});

// メッセージを表示する関数
function showMessage(text, type) {
  const messageDiv = document.getElementById('message');
  messageDiv.textContent = text;
  messageDiv.className = `message ${type} show`;
  
  setTimeout(() => {
    messageDiv.classList.remove('show');
  }, 5000);
}
