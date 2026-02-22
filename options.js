// Options Script - 詳細設定ページのロジック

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
  const resetButton = document.getElementById('resetButton');
  const messageDiv = document.getElementById('message');
  
  // 保存された設定を読み込む
  loadSettings();
  
  async function loadSettings() {
    const settings = await chrome.storage.sync.get([
      'slackWebhookUrl',
      'notionApiKey',
      'notionDatabaseId',
      'includeUserInfo',
      'includeDate',
      'includeUrl'
    ]);
    
    slackWebhookUrl.value = settings.slackWebhookUrl || '';
    notionApiKey.value = settings.notionApiKey || '';
    notionDatabaseId.value = settings.notionDatabaseId || '';
    includeUserInfo.checked = settings.includeUserInfo !== false;
    includeDate.checked = settings.includeDate !== false;
    includeUrl.checked = settings.includeUrl !== false;
  }
  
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
      showMessage('Slack Webhook URLの形式が正しくありません。https://hooks.slack.com/ で始まるURLを入力してください。', 'error');
      return;
    }
    
    if (newSettings.notionApiKey && !newSettings.notionApiKey.startsWith('ntn_')) {
      showMessage('Notion API Keyの形式が正しくありません。ntn_ で始まるトークンを入力してください。', 'error');
      return;
    }
    
    if (newSettings.notionDatabaseId && newSettings.notionDatabaseId.length !== 32) {
      showMessage('Notion Database IDの形式が正しくありません。32文字のIDを入力してください。', 'error');
      return;
    }
    
    if (!newSettings.slackWebhookUrl && !newSettings.notionApiKey) {
      showMessage('SlackまたはNotionの設定が必要です。少なくとも一方を設定してください。', 'error');
      return;
    }
    
    if (newSettings.notionApiKey && !newSettings.notionDatabaseId) {
      showMessage('Notion API Keyを設定する場合は、Database IDも必要です。', 'error');
      return;
    }
    
    try {
      await chrome.storage.sync.set(newSettings);
      showMessage('✓ 設定を保存しました', 'success');
      
      // ボタンのフィードバック
      saveButton.textContent = '保存完了！';
      setTimeout(() => {
        saveButton.textContent = '設定を保存';
      }, 2000);
    } catch (error) {
      showMessage('設定の保存に失敗しました: ' + error.message, 'error');
      console.error(error);
    }
  });
  
  // 接続テストボタンのイベントリスナー
  testButton.addEventListener('click', async () => {
    const testData = {
      text: 'これはテスト投稿です。\n\nX to Slack & Notion拡張機能の接続テストを実行しています。\n\n設定が正しく機能していれば、このメッセージがSlackとNotionに表示されます。',
      userName: 'テストユーザー',
      userHandle: 'testuser',
      url: 'https://x.com/test/status/1234567890123456789',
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
        let successMsg = '✓ 接続テスト成功！\n\n';
        const results = [];
        if (response.results.slack) results.push('Slack');
        if (response.results.notion) results.push('Notion');
        successMsg += results.join(' と ') + ' への送信が完了しました。';
        showMessage(successMsg, 'success');
      } else {
        showMessage('✗ 接続テスト失敗\n\n' + response.error + '\n\n設定を確認してください。', 'error');
      }
    } catch (error) {
      showMessage('✗ 接続テストエラー\n\n' + error.message + '\n\n拡張機能が正しくインストールされているか確認してください。', 'error');
    } finally {
      testButton.disabled = false;
      testButton.textContent = '接続テスト';
    }
  });
  
  // リセットボタンのイベントリスナー
  resetButton.addEventListener('click', async () => {
    if (!confirm('本当に設定をリセットしますか？\n\nすべての設定が削除されます。この操作は取り消せません。')) {
      return;
    }
    
    try {
      await chrome.storage.sync.clear();
      await loadSettings();
      showMessage('✓ 設定をリセットしました', 'info');
    } catch (error) {
      showMessage('設定のリセットに失敗しました: ' + error.message, 'error');
      console.error(error);
    }
  });
  
  // Enter キーで保存
  [slackWebhookUrl, notionApiKey, notionDatabaseId].forEach(input => {
    input.addEventListener('keypress', (e) => {
      if (e.key === 'Enter') {
        saveButton.click();
      }
    });
  });
});

// メッセージを表示する関数
function showMessage(text, type) {
  const messageDiv = document.getElementById('message');
  messageDiv.textContent = text;
  messageDiv.className = `message ${type} show`;
  
  // 自動で消す（エラーの場合は長めに表示）
  const duration = type === 'error' ? 8000 : 5000;
  setTimeout(() => {
    messageDiv.classList.remove('show');
  }, duration);
}
