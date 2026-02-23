// X（Twitter）のページにアイコンを挿入するContent Script

const ICON_SVG = `
<svg width="18" height="18" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
  <path d="M19 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2z" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>
  <path d="M9 11l3 3l5-5" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>
</svg>
`;

// 投稿情報を抽出する関数
function extractTweetInfo(article) {
  try {
    const tweetTextElement = article.querySelector('[data-testid="tweetText"]');
    const tweetText = tweetTextElement ? tweetTextElement.innerText : '';
    
    // 投稿者情報を取得
    const userNameElement = article.querySelector('[data-testid="User-Name"]');
    let userName = '';
    let userHandle = '';
    
    if (userNameElement) {
      const nameSpan = userNameElement.querySelector('span');
      userName = nameSpan ? nameSpan.innerText : '';
      
      const handleLink = userNameElement.querySelector('a[role="link"]');
      if (handleLink) {
        const href = handleLink.getAttribute('href');
        userHandle = href ? href.replace('/', '') : '';
      }
    }
    
    // 投稿URLを取得
    const timeElement = article.querySelector('time');
    let tweetUrl = '';
    let tweetDate = '';
    
    if (timeElement) {
      tweetDate = timeElement.getAttribute('datetime') || '';
      const linkElement = timeElement.closest('a');
      if (linkElement) {
        const href = linkElement.getAttribute('href');
        tweetUrl = href ? `https://x.com${href}` : '';
      }
    }
    
    return {
      text: tweetText,
      userName: userName,
      userHandle: userHandle,
      url: tweetUrl,
      date: tweetDate
    };
  } catch (error) {
    console.error('投稿情報の抽出に失敗しました:', error);
    return null;
  }
}

// アイコンクリック時の処理
function handleIconClick(event, article) {
  event.preventDefault();
  event.stopPropagation();
  
  const tweetInfo = extractTweetInfo(article);
  
  if (!tweetInfo) {
    showNotification('投稿情報の取得に失敗しました', 'error');
    return;
  }
  
  // Background scriptに送信
  chrome.runtime.sendMessage({
    action: 'saveTweet',
    data: tweetInfo
  }, (response) => {
    if (chrome.runtime.lastError) {
      showNotification('エラーが発生しました', 'error');
      return;
    }
    
    if (response && response.success) {
      const results = [];
      if (response.results.slack) results.push('Slack');
      if (response.results.notion) results.push('Notion');
      
      let message = '保存完了';
      if (results.length > 0) {
        message = results.join(' と ') + ' に保存しました';
      }
      
      showNotification(message, 'success');
      const icon = event.currentTarget;
      icon.style.color = '#1a1a1a';
      setTimeout(() => {
        icon.style.color = '';
      }, 2000);
    } else {
      showNotification(response?.error || '保存に失敗しました', 'error');
    }
  });
}

// 通知を表示
function showNotification(message, type) {
  const notification = document.createElement('div');
  notification.className = `x-notion-slack-notification ${type}`;
  notification.textContent = message;
  document.body.appendChild(notification);
  
  setTimeout(() => {
    notification.classList.add('show');
  }, 10);
  
  setTimeout(() => {
    notification.classList.remove('show');
    setTimeout(() => {
      notification.remove();
    }, 300);
  }, 3000);
}

// アイコンを挿入する関数
function insertIcon(article) {
  // 既にアイコンが挿入されているかチェック
  if (article.querySelector('.x-notion-slack-icon')) {
    return;
  }
  
  // 複数の方法でアクションバーを探す
  let actionBar = article.querySelector('[role="group"]');
  
  // 方法1: role="group"で探す
  if (!actionBar) {
    const groups = article.querySelectorAll('[role="group"]');
    // 最後のgroup要素がアクションバーである可能性が高い
    if (groups.length > 0) {
      actionBar = groups[groups.length - 1];
    }
  }
  
  // 方法2: data-testidでアクションボタンを含む親要素を探す
  if (!actionBar) {
    const reply = article.querySelector('[data-testid="reply"]');
    if (reply) {
      actionBar = reply.closest('[role="group"]');
    }
  }
  
  if (!actionBar) {
    console.log('アクションバーが見つかりませんでした');
    return;
  }
  
  // ブックマークボタンの親要素（ラッパー）を探す
  let bookmarkWrapper = null;
  
  // 方法1: data-testidで探す
  const bookmarkIcon = actionBar.querySelector('[data-testid="bookmark"]') || actionBar.querySelector('[data-testid="removeBookmark"]');
  if (bookmarkIcon) {
    // アイコンの親のボタン要素、さらにその親のラッパーを取得
    const button = bookmarkIcon.closest('[role="button"]');
    if (button) {
      bookmarkWrapper = button.parentElement;
    }
  }
  
  // 方法2: aria-labelで探す
  if (!bookmarkWrapper) {
    const buttons = actionBar.querySelectorAll('[role="button"]');
    for (const btn of buttons) {
      const ariaLabel = btn.getAttribute('aria-label');
      if (ariaLabel && (ariaLabel.includes('ブックマーク') || ariaLabel.includes('Bookmark'))) {
        bookmarkWrapper = btn.parentElement;
        break;
      }
    }
  }
  
  // 方法3: 最後の子要素を使用（ブックマークは通常最後）
  if (!bookmarkWrapper) {
    const children = actionBar.children;
    if (children.length > 0) {
      bookmarkWrapper = children[children.length - 1];
    }
  }
  
  if (!bookmarkWrapper) {
    console.log('ブックマークボタンが見つかりませんでした');
    return;
  }
  
  // アイコンボタンを作成（ブックマークと同じ構造で）
  const iconWrapper = document.createElement('div');
  iconWrapper.className = 'x-notion-slack-icon-wrapper';
  iconWrapper.innerHTML = `
    <div class="x-notion-slack-icon" role="button" tabindex="0" aria-label="Slack・Notionに保存" title="Slack・Notionに保存">
      ${ICON_SVG}
    </div>
  `;
  
  const icon = iconWrapper.querySelector('.x-notion-slack-icon');
  icon.addEventListener('click', (e) => handleIconClick(e, article));
  
  // キーボードアクセシビリティ
  icon.addEventListener('keypress', (e) => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      handleIconClick(e, article);
    }
  });
  
  // ブックマークボタンの直前（左側）に挿入
  bookmarkWrapper.parentNode.insertBefore(iconWrapper, bookmarkWrapper);
  console.log('アイコンを挿入しました');
}

// 投稿を監視してアイコンを挿入
function observeTweets() {
  console.log('[X to Slack & Notion] 投稿の監視を開始します');
  
  // 既存の投稿にアイコンを挿入
  const articles = document.querySelectorAll('article[data-testid="tweet"]');
  console.log(`[X to Slack & Notion] ${articles.length}件の投稿が見つかりました`);
  
  articles.forEach(article => {
    insertIcon(article);
  });
  
  // 代替セレクタも試す（XのDOM構造が変わった場合に備えて）
  if (articles.length === 0) {
    const alternativeArticles = document.querySelectorAll('article[role="article"]');
    console.log(`[X to Slack & Notion] 代替セレクタで${alternativeArticles.length}件の投稿が見つかりました`);
    alternativeArticles.forEach(article => {
      insertIcon(article);
    });
  }
  
  // 新しく追加される投稿を監視
  const observer = new MutationObserver((mutations) => {
    mutations.forEach((mutation) => {
      mutation.addedNodes.forEach((node) => {
        if (node.nodeType === 1) {
          // 追加されたノード自体が投稿の場合
          if (node.matches && (node.matches('article[data-testid="tweet"]') || node.matches('article[role="article"]'))) {
            insertIcon(node);
          }
          // 追加されたノードの子孫に投稿がある場合
          if (node.querySelectorAll) {
            const articles = node.querySelectorAll('article[data-testid="tweet"], article[role="article"]');
            articles.forEach(article => {
              insertIcon(article);
            });
          }
        }
      });
    });
  });
  
  observer.observe(document.body, {
    childList: true,
    subtree: true
  });
  
  console.log('[X to Slack & Notion] MutationObserverを設定しました');
}

// ページ読み込み完了後に実行
if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', observeTweets);
} else {
  observeTweets();
}

// 少し遅延してもう一度実行（XはSPAなのでDOM構築に時間がかかる場合がある）
setTimeout(observeTweets, 2000);
setTimeout(observeTweets, 5000);

// ページ遷移を検知（SPAのため）
let lastUrl = location.href;
new MutationObserver(() => {
  const currentUrl = location.href;
  if (currentUrl !== lastUrl) {
    lastUrl = currentUrl;
    console.log('[X to Slack & Notion] ページ遷移を検知しました');
    setTimeout(observeTweets, 1000);
  }
}).observe(document, { subtree: true, childList: true });
