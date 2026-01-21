// ============================================
// CLO - Background Service Worker
// ============================================

// Set up side panel to open on action click
chrome.sidePanel.setPanelBehavior({ openPanelOnActionClick: true })
  .catch((error) => console.error('Side panel error:', error));

// Listen for messages from content script and side panel
chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  switch (message.type) {
    case 'GARMENT_DETECTED':
      // Forward garment data to side panel
      chrome.runtime.sendMessage({
        type: 'SHOW_GARMENT',
        data: message.data
      }).catch(() => {
        // Side panel might not be open yet, that's okay
      });
      break;
      
    case 'OPEN_SIDEPANEL':
      // Open side panel for the current tab
      if (sender.tab) {
        chrome.sidePanel.open({ tabId: sender.tab.id })
          .catch((error) => console.error('Error opening side panel:', error));
      }
      break;
      
    case 'GET_AVATAR_DATA':
      // Retrieve avatar data from storage
      chrome.storage.local.get(['avatarData', 'measurements'], (result) => {
        sendResponse(result);
      });
      return true; // Keep channel open for async response
      
    case 'SAVE_AVATAR_DATA':
      // Save avatar data to storage
      chrome.storage.local.set({
        avatarData: message.data.avatarData,
        measurements: message.data.measurements
      }, () => {
        sendResponse({ success: true });
      });
      return true;
      
    case 'GET_WISHLIST':
      chrome.storage.local.get(['wishlist'], (result) => {
        sendResponse(result.wishlist || []);
      });
      return true;
      
    case 'ADD_TO_WISHLIST':
      chrome.storage.local.get(['wishlist'], (result) => {
        const wishlist = result.wishlist || [];
        wishlist.push(message.data);
        chrome.storage.local.set({ wishlist }, () => {
          sendResponse({ success: true, count: wishlist.length });
        });
      });
      return true;
      
    case 'REMOVE_FROM_WISHLIST':
      chrome.storage.local.get(['wishlist'], (result) => {
        const wishlist = (result.wishlist || []).filter(
          item => item.id !== message.data.id
        );
        chrome.storage.local.set({ wishlist }, () => {
          sendResponse({ success: true, count: wishlist.length });
        });
      });
      return true;
      
    case 'CAPTURE_PRODUCT_IMAGE':
      // Capture visible tab as image
      if (sender.tab) {
        chrome.tabs.captureVisibleTab(sender.tab.windowId, { format: 'png' }, (dataUrl) => {
          sendResponse({ imageData: dataUrl });
        });
        return true;
      }
      break;
  }
});

// Context menu for right-click on images
chrome.runtime.onInstalled.addListener(() => {
  chrome.contextMenus.create({
    id: 'clo-try-on',
    title: 'Try on with Clo',
    contexts: ['image']
  });
});

chrome.contextMenus.onClicked.addListener((info, tab) => {
  if (info.menuItemId === 'clo-try-on') {
    // Send image URL to content script for processing
    chrome.tabs.sendMessage(tab.id, {
      type: 'PROCESS_IMAGE',
      imageUrl: info.srcUrl
    }).catch(() => {});
    
    // Open side panel
    chrome.sidePanel.open({ tabId: tab.id })
      .catch((error) => console.error('Error opening side panel:', error));
  }
});

console.log('Clo background service worker initialized');
