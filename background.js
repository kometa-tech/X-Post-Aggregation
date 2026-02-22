// Background Service Worker
// SlackとNotion APIとの通信を処理

// メッセージリスナー
chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
  if (request.action === 'saveTweet') {
    handleSaveTweet(request.data).then(result => {
      sendResponse(result);
    }).catch(error => {
      sendResponse({ success: false, error: error.message });
    });
    return true; // 非同期レスポンスを有効にする
  }
});

// 投稿をSlackとNotionに保存
async function handleSaveTweet(tweetData) {
  try {
    // 設定を取得
    const settings = await chrome.storage.sync.get([
      'slackWebhookUrl',
      'notionApiKey',
      'notionDatabaseId',
      'includeUserInfo',
      'includeDate',
      'includeUrl'
    ]);
    
    // 設定チェック
    if (!settings.slackWebhookUrl && !settings.notionApiKey) {
      return {
        success: false,
        error: '設定が完了していません。拡張機能のアイコンをクリックして設定を行ってください。'
      };
    }
    
    const results = {
      slack: false,
      notion: false
    };
    
    // Slackに送信
    if (settings.slackWebhookUrl) {
      try {
        await sendToSlack(settings, tweetData);
        results.slack = true;
      } catch (error) {
        console.error('Slack送信エラー:', error);
      }
    }
    
    // Notionに送信
    if (settings.notionApiKey && settings.notionDatabaseId) {
      try {
        await sendToNotion(settings, tweetData);
        results.notion = true;
      } catch (error) {
        console.error('Notion送信エラー:', error);
      }
    }
    
    if (results.slack || results.notion) {
      return { success: true, results };
    } else {
      return {
        success: false,
        error: '送信に失敗しました。設定を確認してください。'
      };
    }
  } catch (error) {
    console.error('保存処理エラー:', error);
    return {
      success: false,
      error: error.message || '不明なエラーが発生しました'
    };
  }
}

// Slackに送信
async function sendToSlack(settings, tweetData) {
  const blocks = [
    {
      type: 'section',
      text: {
        type: 'mrkdwn',
        text: tweetData.text || '（本文なし）'
      }
    }
  ];
  
  // 投稿者情報
  if (settings.includeUserInfo !== false && tweetData.userName) {
    blocks.push({
      type: 'context',
      elements: [
        {
          type: 'mrkdwn',
          text: `*投稿者:* ${tweetData.userName} ${tweetData.userHandle ? `(@${tweetData.userHandle})` : ''}`
        }
      ]
    });
  }
  
  // 投稿日時
  if (settings.includeDate !== false && tweetData.date) {
    const date = new Date(tweetData.date);
    blocks.push({
      type: 'context',
      elements: [
        {
          type: 'mrkdwn',
          text: `*投稿日時:* ${date.toLocaleString('ja-JP')}`
        }
      ]
    });
  }
  
  // URL
  if (settings.includeUrl !== false && tweetData.url) {
    blocks.push({
      type: 'section',
      text: {
        type: 'mrkdwn',
        text: `<${tweetData.url}|投稿を見る>`
      }
    });
  }
  
  const payload = {
    blocks: blocks
  };
  
  const response = await fetch(settings.slackWebhookUrl, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json'
    },
    body: JSON.stringify(payload)
  });
  
  if (!response.ok) {
    throw new Error(`Slack送信失敗: ${response.status}`);
  }
}

// Notionに送信
async function sendToNotion(settings, tweetData) {
  const title = tweetData.text 
    ? (tweetData.text.length > 50 ? tweetData.text.substring(0, 50) + '...' : tweetData.text)
    : '（本文なし）';
  
  const properties = {
    'Name': {
      title: [
        {
          text: {
            content: title
          }
        }
      ]
    }
  };
  
  // 本文プロパティ（リッチテキストまたはプレーンテキスト）
  if (tweetData.text) {
    properties['本文'] = {
      rich_text: [
        {
          text: {
            content: tweetData.text.substring(0, 2000) // Notion APIの制限
          }
        }
      ]
    };
  }
  
  // URLプロパティ
  if (settings.includeUrl !== false && tweetData.url) {
    properties['URL'] = {
      url: tweetData.url
    };
  }
  
  // 投稿者プロパティ
  if (settings.includeUserInfo !== false && tweetData.userName) {
    properties['投稿者'] = {
      rich_text: [
        {
          text: {
            content: `${tweetData.userName} ${tweetData.userHandle ? `(@${tweetData.userHandle})` : ''}`
          }
        }
      ]
    };
  }
  
  // 投稿日時プロパティ
  if (settings.includeDate !== false && tweetData.date) {
    properties['投稿日時'] = {
      date: {
        start: tweetData.date
      }
    };
  }
  
  // 取得日時プロパティ
  properties['取得日時'] = {
    date: {
      start: new Date().toISOString()
    }
  };
  
  const payload = {
    parent: {
      database_id: settings.notionDatabaseId
    },
    properties: properties
  };
  
  const response = await fetch('https://api.notion.com/v1/pages', {
    method: 'POST',
    headers: {
      'Authorization': `Bearer ${settings.notionApiKey}`,
      'Content-Type': 'application/json',
      'Notion-Version': '2022-06-28'
    },
    body: JSON.stringify(payload)
  });
  
  if (!response.ok) {
    const errorData = await response.json();
    throw new Error(`Notion送信失敗: ${errorData.message || response.status}`);
  }
}
