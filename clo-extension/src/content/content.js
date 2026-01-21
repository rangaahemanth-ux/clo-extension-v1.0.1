// ============================================
// CLO - Content Script
// Detects product images on fashion websites
// ============================================

(function() {
  'use strict';
  
  const Clo = {
    // Known fashion site selectors
    siteSelectors: {
      // Generic selectors that work on most sites
      generic: {
        productImages: [
          'img[class*="product"]',
          'img[class*="gallery"]',
          'img[class*="main-image"]',
          'img[data-zoom]',
          '.product-image img',
          '.product-gallery img',
          '.pdp-image img',
          '[data-component="product-image"] img',
          '.product-detail img',
          '.product__image img'
        ],
        priceSelectors: [
          '[class*="price"]',
          '[data-price]',
          '.product-price',
          '.pdp-price',
          '[itemprop="price"]'
        ],
        titleSelectors: [
          'h1[class*="product"]',
          'h1[class*="title"]',
          '.product-name',
          '.product-title',
          '[itemprop="name"]',
          '.pdp-title'
        ],
        sizeSelectors: [
          '[class*="size"]',
          '[data-size]',
          '.size-selector',
          '.size-options'
        ]
      },
      
      // Site-specific selectors
      zara: {
        productImages: ['.media-image img', '.product-detail-images img'],
        price: '.price__amount',
        title: '.product-detail-info__header-name'
      },
      hm: {
        productImages: ['.product-detail-main-image-container img'],
        price: '.ProductPrice',
        title: '.ProductName'
      },
      asos: {
        productImages: ['[data-test-id="product-gallery"] img'],
        price: '[data-test-id="current-price"]',
        title: '[data-test-id="product-title"]'
      },
      uniqlo: {
        productImages: ['.pdp-image img', '.product-images img'],
        price: '.price-sales',
        title: '.product-name'
      },
      nike: {
        productImages: ['[data-test="product-image"] img'],
        price: '[data-test="product-price"]',
        title: '[data-test="product-title"]'
      },
      nordstrom: {
        productImages: ['.product-photos img'],
        price: '[class*="Price"]',
        title: '[class*="ProductTitle"]'
      }
    },
    
    // Detected products on page
    detectedProducts: [],
    
    // Clo button elements
    cloButtons: new Map(),
    
    init() {
      this.detectSite();
      this.scanForProducts();
      this.setupMutationObserver();
      this.setupMessageListener();
      
      console.log('Clo content script initialized');
    },
    
    detectSite() {
      const hostname = window.location.hostname.toLowerCase();
      
      if (hostname.includes('zara')) this.currentSite = 'zara';
      else if (hostname.includes('hm.com') || hostname.includes('hm.')) this.currentSite = 'hm';
      else if (hostname.includes('asos')) this.currentSite = 'asos';
      else if (hostname.includes('uniqlo')) this.currentSite = 'uniqlo';
      else if (hostname.includes('nike')) this.currentSite = 'nike';
      else if (hostname.includes('nordstrom')) this.currentSite = 'nordstrom';
      else this.currentSite = 'generic';
      
      console.log('Clo detected site:', this.currentSite);
    },
    
    getSelectors() {
      const siteConfig = this.siteSelectors[this.currentSite];
      const generic = this.siteSelectors.generic;
      
      return {
        images: siteConfig?.productImages || generic.productImages,
        price: siteConfig?.price ? [siteConfig.price] : generic.priceSelectors,
        title: siteConfig?.title ? [siteConfig.title] : generic.titleSelectors,
        sizes: siteConfig?.sizes ? [siteConfig.sizes] : generic.sizeSelectors
      };
    },
    
    scanForProducts() {
      const selectors = this.getSelectors();
      const imageSelectors = selectors.images.join(', ');
      
      const images = document.querySelectorAll(imageSelectors);
      
      images.forEach(img => {
        if (this.isValidProductImage(img)) {
          this.addCloButton(img);
        }
      });
      
      // Also scan for large images that might be products
      document.querySelectorAll('img').forEach(img => {
        if (this.isLikelyProductImage(img) && !this.cloButtons.has(img)) {
          this.addCloButton(img);
        }
      });
    },
    
    isValidProductImage(img) {
      // Check if image is visible and reasonably sized
      const rect = img.getBoundingClientRect();
      if (rect.width < 150 || rect.height < 150) return false;
      if (!img.src || img.src.startsWith('data:')) return false;
      
      // Check if already processed
      if (this.cloButtons.has(img)) return false;
      
      return true;
    },
    
    isLikelyProductImage(img) {
      const rect = img.getBoundingClientRect();
      
      // Must be visible and large enough
      if (rect.width < 200 || rect.height < 250) return false;
      if (!img.src || img.src.startsWith('data:')) return false;
      
      // Check aspect ratio (clothing images are usually portrait or square)
      const ratio = rect.height / rect.width;
      if (ratio < 0.8 || ratio > 2) return false;
      
      // Check if in viewport or near it
      if (rect.top > window.innerHeight * 2) return false;
      
      // Check URL patterns
      const src = img.src.toLowerCase();
      const productPatterns = ['product', 'catalog', 'item', 'goods', 'pdp', 'main', 'hero'];
      const hasProductPattern = productPatterns.some(p => src.includes(p));
      
      // Check class/alt for clothing terms
      const classAndAlt = `${img.className} ${img.alt}`.toLowerCase();
      const clothingTerms = ['shirt', 'dress', 'pants', 'jacket', 'coat', 'jeans', 'skirt', 'top', 'blouse', 'sweater', 'hoodie', 'shoe', 'sneaker'];
      const hasClothingTerm = clothingTerms.some(t => classAndAlt.includes(t));
      
      return hasProductPattern || hasClothingTerm || (rect.width > 300 && rect.height > 400);
    },
    
    addCloButton(img) {
      // Create container for positioning
      const container = img.parentElement;
      if (!container) return;
      
      // Ensure container has relative positioning
      const containerStyle = window.getComputedStyle(container);
      if (containerStyle.position === 'static') {
        container.style.position = 'relative';
      }
      
      // Create Clo button
      const btn = document.createElement('button');
      btn.className = 'clo-try-on-btn';
      btn.innerHTML = `
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
          <path d="M20.38 3.46L16 2a4 4 0 01-8 0L3.62 3.46a2 2 0 00-1.34 2.23l.58 3.47a1 1 0 00.99.84H6v10c0 1.1.9 2 2 2h8a2 2 0 002-2V10h2.15a1 1 0 00.99-.84l.58-3.47a2 2 0 00-1.34-2.23z"/>
        </svg>
        <span>Try On</span>
      `;
      
      btn.addEventListener('click', (e) => {
        e.preventDefault();
        e.stopPropagation();
        this.handleTryOn(img);
      });
      
      container.appendChild(btn);
      this.cloButtons.set(img, btn);
      
      // Show button on hover
      container.addEventListener('mouseenter', () => {
        btn.classList.add('visible');
      });
      
      container.addEventListener('mouseleave', () => {
        btn.classList.remove('visible');
      });
    },
    
    handleTryOn(img) {
      // Extract product info
      const productInfo = this.extractProductInfo(img);
      
      // Send to side panel
      chrome.runtime.sendMessage({
        type: 'GARMENT_DETECTED',
        data: productInfo
      });
      
      // Open side panel
      chrome.runtime.sendMessage({ type: 'OPEN_SIDEPANEL' });
      
      console.log('Clo: Trying on product', productInfo);
    },
    
    extractProductInfo(img) {
      const selectors = this.getSelectors();
      
      // Get image URL
      const imageUrl = img.src || img.dataset.src || img.dataset.lazySrc;
      
      // Try to find product title
      let title = '';
      for (const selector of selectors.title) {
        const el = document.querySelector(selector);
        if (el) {
          title = el.textContent.trim();
          break;
        }
      }
      
      // Try to find price
      let price = '';
      for (const selector of selectors.price) {
        const el = document.querySelector(selector);
        if (el) {
          price = el.textContent.trim();
          break;
        }
      }
      
      // Try to find available sizes
      const sizes = [];
      for (const selector of selectors.sizes) {
        const els = document.querySelectorAll(selector);
        els.forEach(el => {
          const sizeText = el.textContent.trim();
          if (sizeText && sizeText.length < 10) {
            sizes.push(sizeText);
          }
        });
        if (sizes.length > 0) break;
      }
      
      // Get page URL
      const pageUrl = window.location.href;
      
      // Generate unique ID
      const id = this.generateId(imageUrl + pageUrl);
      
      return {
        id,
        imageUrl,
        title: title || 'Unknown Product',
        price: price || '',
        sizes: sizes.slice(0, 10),
        pageUrl,
        site: this.currentSite,
        timestamp: Date.now()
      };
    },
    
    generateId(str) {
      let hash = 0;
      for (let i = 0; i < str.length; i++) {
        const char = str.charCodeAt(i);
        hash = ((hash << 5) - hash) + char;
        hash = hash & hash;
      }
      return 'clo_' + Math.abs(hash).toString(36);
    },
    
    setupMutationObserver() {
      // Watch for dynamically loaded content
      const observer = new MutationObserver((mutations) => {
        let shouldScan = false;
        
        mutations.forEach(mutation => {
          if (mutation.addedNodes.length > 0) {
            mutation.addedNodes.forEach(node => {
              if (node.nodeName === 'IMG' || (node.querySelectorAll && node.querySelectorAll('img').length > 0)) {
                shouldScan = true;
              }
            });
          }
        });
        
        if (shouldScan) {
          // Debounce scanning
          clearTimeout(this.scanTimeout);
          this.scanTimeout = setTimeout(() => this.scanForProducts(), 500);
        }
      });
      
      observer.observe(document.body, {
        childList: true,
        subtree: true
      });
    },
    
    setupMessageListener() {
      chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
        switch (message.type) {
          case 'PROCESS_IMAGE':
            // Process right-clicked image
            const productInfo = {
              id: this.generateId(message.imageUrl),
              imageUrl: message.imageUrl,
              title: document.title,
              price: '',
              sizes: [],
              pageUrl: window.location.href,
              site: this.currentSite,
              timestamp: Date.now()
            };
            
            chrome.runtime.sendMessage({
              type: 'GARMENT_DETECTED',
              data: productInfo
            });
            break;
            
          case 'GET_PAGE_INFO':
            sendResponse({
              url: window.location.href,
              title: document.title,
              site: this.currentSite
            });
            break;
        }
      });
    }
  };
  
  // Initialize when DOM is ready
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', () => Clo.init());
  } else {
    Clo.init();
  }
})();
