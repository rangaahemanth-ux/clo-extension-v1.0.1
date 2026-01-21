// ============================================
// CLO - Side Panel Application
// Pure JavaScript - No External Dependencies
// ============================================

const App = {
    // State
    currentView: 'onboarding',
    hasAvatar: false,
    imageData: null,
    gender: 'male',
    heightCm: 170,
    measurements: null,
    currentGarment: null,
    wishlist: [],
    avatarRotation: 0,
    
    // DOM Elements
    el: {},
    
    // Canvas
    canvas: null,
    ctx: null,
    
    init() {
        this.cacheElements();
        this.bindEvents();
        this.loadSavedData();
        this.setupMessageListener();
        console.log('Clo side panel initialized');
    },
    
    cacheElements() {
        this.el = {
            // Views
            onboardingView: document.getElementById('onboarding-view'),
            setupView: document.getElementById('setup-view'),
            tryonView: document.getElementById('tryon-view'),
            wishlistView: document.getElementById('wishlist-view'),
            settingsView: document.getElementById('settings-view'),
            
            // Header
            wishlistBtn: document.getElementById('wishlist-btn'),
            wishlistCount: document.getElementById('wishlist-count'),
            settingsBtn: document.getElementById('settings-btn'),
            
            // Onboarding
            startSetupBtn: document.getElementById('start-setup-btn'),
            
            // Setup
            backToOnboarding: document.getElementById('back-to-onboarding'),
            uploadZone: document.getElementById('upload-zone'),
            uploadPreview: document.getElementById('upload-preview'),
            fileInput: document.getElementById('file-input'),
            cameraBtn: document.getElementById('camera-btn'),
            heightInput: document.getElementById('height-input'),
            unitSelect: document.getElementById('unit-select'),
            genderMale: document.getElementById('gender-male'),
            genderFemale: document.getElementById('gender-female'),
            generateAvatarBtn: document.getElementById('generate-avatar-btn'),
            
            // Try-on
            avatarCanvas: document.getElementById('avatar-canvas'),
            rotateLeftBtn: document.getElementById('rotate-left-btn'),
            frontBtn: document.getElementById('front-btn'),
            rotateRightBtn: document.getElementById('rotate-right-btn'),
            editAvatarBtn: document.getElementById('edit-avatar-btn'),
            sizeRecommendation: document.getElementById('size-recommendation'),
            garmentEmpty: document.getElementById('garment-empty'),
            garmentInfo: document.getElementById('garment-info'),
            garmentImage: document.getElementById('garment-image'),
            garmentTitle: document.getElementById('garment-title'),
            garmentPrice: document.getElementById('garment-price'),
            fitValue: document.getElementById('fit-value'),
            addWishlistBtn: document.getElementById('add-wishlist-btn'),
            viewProductBtn: document.getElementById('view-product-btn'),
            
            // Wishlist
            backFromWishlist: document.getElementById('back-from-wishlist'),
            wishlistEmpty: document.getElementById('wishlist-empty'),
            wishlistItems: document.getElementById('wishlist-items'),
            
            // Settings
            backFromSettings: document.getElementById('back-from-settings'),
            recreateAvatarBtn: document.getElementById('recreate-avatar-btn'),
            clearDataBtn: document.getElementById('clear-data-btn'),
            
            // Loading
            loadingOverlay: document.getElementById('loading-overlay'),
            loadingText: document.getElementById('loading-text'),
            
            // Camera
            cameraModal: document.getElementById('camera-modal'),
            cameraVideo: document.getElementById('camera-video'),
            captureBtn: document.getElementById('capture-btn'),
            closeCamera: document.getElementById('close-camera'),
            hiddenCanvas: document.getElementById('hidden-canvas')
        };
        
        this.canvas = this.el.avatarCanvas;
        this.ctx = this.canvas.getContext('2d');
    },
    
    bindEvents() {
        // Header
        this.el.wishlistBtn.addEventListener('click', () => this.showView('wishlist'));
        this.el.settingsBtn.addEventListener('click', () => this.showView('settings'));
        
        // Onboarding
        this.el.startSetupBtn.addEventListener('click', () => this.showView('setup'));
        
        // Setup
        this.el.backToOnboarding.addEventListener('click', () => this.showView('onboarding'));
        this.el.uploadZone.addEventListener('click', () => this.el.fileInput.click());
        this.el.uploadZone.addEventListener('dragover', (e) => { e.preventDefault(); });
        this.el.uploadZone.addEventListener('drop', (e) => this.handleDrop(e));
        this.el.fileInput.addEventListener('change', (e) => this.handleFileSelect(e));
        this.el.cameraBtn.addEventListener('click', () => this.openCamera());
        this.el.genderMale.addEventListener('click', () => this.setGender('male'));
        this.el.genderFemale.addEventListener('click', () => this.setGender('female'));
        this.el.heightInput.addEventListener('input', () => this.updateHeight());
        this.el.generateAvatarBtn.addEventListener('click', () => this.generateAvatar());
        
        // Try-on controls
        this.el.rotateLeftBtn.addEventListener('click', () => this.rotateAvatar(-30));
        this.el.frontBtn.addEventListener('click', () => this.setAvatarRotation(0));
        this.el.rotateRightBtn.addEventListener('click', () => this.rotateAvatar(30));
        this.el.editAvatarBtn.addEventListener('click', () => this.showView('setup'));
        
        // Garment actions
        this.el.addWishlistBtn.addEventListener('click', () => this.addToWishlist());
        this.el.viewProductBtn.addEventListener('click', () => this.viewProduct());
        
        // Wishlist
        this.el.backFromWishlist.addEventListener('click', () => this.showView('tryon'));
        
        // Settings
        this.el.backFromSettings.addEventListener('click', () => this.showView('tryon'));
        this.el.recreateAvatarBtn.addEventListener('click', () => this.showView('setup'));
        this.el.clearDataBtn.addEventListener('click', () => this.clearAllData());
        
        // Camera
        this.el.captureBtn.addEventListener('click', () => this.capturePhoto());
        this.el.closeCamera.addEventListener('click', () => this.closeCamera());
    },
    
    // ============================================
    // VIEW MANAGEMENT
    // ============================================
    
    showView(viewName) {
        const views = ['onboarding', 'setup', 'tryon', 'wishlist', 'settings'];
        views.forEach(v => {
            const el = this.el[v + 'View'];
            if (el) el.classList.toggle('hidden', v !== viewName);
        });
        
        this.currentView = viewName;
        
        if (viewName === 'tryon') {
            this.drawAvatar();
        } else if (viewName === 'wishlist') {
            this.renderWishlist();
        } else if (viewName === 'settings') {
            this.updateSettingsDisplay();
        }
    },
    
    // ============================================
    // DATA PERSISTENCE
    // ============================================
    
    loadSavedData() {
        chrome.storage.local.get(['hasAvatar', 'gender', 'heightCm', 'measurements', 'wishlist', 'imageData'], (result) => {
            if (result.hasAvatar) {
                this.hasAvatar = true;
                this.gender = result.gender || 'male';
                this.heightCm = result.heightCm || 170;
                this.measurements = result.measurements;
                this.imageData = result.imageData;
                this.wishlist = result.wishlist || [];
                this.updateWishlistCount();
                this.showView('tryon');
            } else {
                this.showView('onboarding');
            }
        });
    },
    
    saveData() {
        chrome.storage.local.set({
            hasAvatar: this.hasAvatar,
            gender: this.gender,
            heightCm: this.heightCm,
            measurements: this.measurements,
            imageData: this.imageData,
            wishlist: this.wishlist
        });
    },
    
    clearAllData() {
        if (confirm('Clear all data including your avatar and wishlist?')) {
            chrome.storage.local.clear(() => {
                this.hasAvatar = false;
                this.imageData = null;
                this.measurements = null;
                this.wishlist = [];
                this.currentGarment = null;
                this.updateWishlistCount();
                this.showView('onboarding');
            });
        }
    },
    
    // ============================================
    // IMAGE HANDLING
    // ============================================
    
    handleDrop(e) {
        e.preventDefault();
        const file = e.dataTransfer.files[0];
        if (file && file.type.startsWith('image/')) {
            this.loadImage(file);
        }
    },
    
    handleFileSelect(e) {
        const file = e.target.files[0];
        if (file) this.loadImage(file);
    },
    
    loadImage(file) {
        const reader = new FileReader();
        reader.onload = (e) => {
            this.imageData = e.target.result;
            this.el.uploadPreview.src = this.imageData;
            this.el.uploadZone.classList.add('has-image');
            this.el.generateAvatarBtn.disabled = false;
        };
        reader.readAsDataURL(file);
    },
    
    // ============================================
    // CAMERA
    // ============================================
    
    async openCamera() {
        try {
            this.cameraStream = await navigator.mediaDevices.getUserMedia({
                video: { facingMode: 'user', width: 640, height: 480 }
            });
            this.el.cameraVideo.srcObject = this.cameraStream;
            this.el.cameraModal.classList.add('visible');
        } catch (err) {
            alert('Camera access denied');
        }
    },
    
    capturePhoto() {
        const video = this.el.cameraVideo;
        const canvas = this.el.hiddenCanvas;
        canvas.width = video.videoWidth;
        canvas.height = video.videoHeight;
        canvas.getContext('2d').drawImage(video, 0, 0);
        this.imageData = canvas.toDataURL('image/jpeg', 0.9);
        this.el.uploadPreview.src = this.imageData;
        this.el.uploadZone.classList.add('has-image');
        this.el.generateAvatarBtn.disabled = false;
        this.closeCamera();
    },
    
    closeCamera() {
        if (this.cameraStream) {
            this.cameraStream.getTracks().forEach(t => t.stop());
            this.cameraStream = null;
        }
        this.el.cameraModal.classList.remove('visible');
    },
    
    // ============================================
    // SETUP OPTIONS
    // ============================================
    
    setGender(gender) {
        this.gender = gender;
        this.el.genderMale.classList.toggle('active', gender === 'male');
        this.el.genderFemale.classList.toggle('active', gender === 'female');
    },
    
    updateHeight() {
        const val = parseFloat(this.el.heightInput.value);
        const unit = this.el.unitSelect.value;
        if (val) {
            this.heightCm = unit === 'cm' ? val : val * 30.48;
        }
    },
    
    // ============================================
    // AVATAR GENERATION
    // ============================================
    
    generateAvatar() {
        this.updateHeight();
        this.showLoading('Generating avatar...');
        
        // Simulate measurements based on height and gender
        const isFemale = this.gender === 'female';
        const heightScale = this.heightCm / 170;
        
        this.measurements = {
            height: this.heightCm,
            shoulders: Math.round((isFemale ? 38 : 44) * heightScale),
            chest: Math.round((isFemale ? 88 : 98) * heightScale),
            waist: Math.round((isFemale ? 68 : 82) * heightScale),
            hips: Math.round((isFemale ? 94 : 96) * heightScale)
        };
        
        // Determine size
        this.updateSizeRecommendation();
        
        setTimeout(() => {
            this.hasAvatar = true;
            this.saveData();
            this.hideLoading();
            this.showView('tryon');
        }, 800);
    },
    
    updateSizeRecommendation() {
        if (!this.measurements) return;
        const chest = this.measurements.chest;
        let size = 'M';
        if (chest < 90) size = 'XS';
        else if (chest < 96) size = 'S';
        else if (chest < 102) size = 'M';
        else if (chest < 108) size = 'L';
        else if (chest < 114) size = 'XL';
        else size = 'XXL';
        this.el.sizeRecommendation.textContent = size;
    },
    
    // ============================================
    // 2D CANVAS AVATAR RENDERER
    // ============================================
    
    drawAvatar() {
        const ctx = this.ctx;
        const w = this.canvas.width;
        const h = this.canvas.height;
        const cx = w / 2;
        const isFemale = this.gender === 'female';
        const rotation = this.avatarRotation * Math.PI / 180;
        
        // Clear canvas
        ctx.fillStyle = '#111113';
        ctx.fillRect(0, 0, w, h);
        
        // Draw platform
        ctx.fillStyle = '#1a1a1d';
        ctx.beginPath();
        ctx.ellipse(cx, h - 20, 60, 12, 0, 0, Math.PI * 2);
        ctx.fill();
        
        // Platform ring
        ctx.strokeStyle = '#00d4aa';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.ellipse(cx, h - 20, 62, 14, 0, 0, Math.PI * 2);
        ctx.stroke();
        
        // Calculate body position based on rotation
        const depthOffset = Math.sin(rotation) * 20;
        const widthScale = Math.cos(rotation);
        
        // Skin color
        const skinColor = isFemale ? '#e8beac' : '#d4a88e';
        ctx.fillStyle = skinColor;
        
        // Body proportions
        const bodyWidth = isFemale ? 32 : 38;
        const shoulderWidth = isFemale ? 36 : 46;
        const hipWidth = isFemale ? 38 : 34;
        const waistWidth = isFemale ? 26 : 30;
        
        // Scale widths based on rotation
        const sw = shoulderWidth * Math.abs(widthScale);
        const hw = hipWidth * Math.abs(widthScale);
        const ww = waistWidth * Math.abs(widthScale);
        const bw = bodyWidth * Math.abs(widthScale);
        
        // Head
        ctx.beginPath();
        ctx.ellipse(cx + depthOffset * 0.3, 55, 22, 26, 0, 0, Math.PI * 2);
        ctx.fill();
        
        // Neck
        ctx.fillRect(cx - 8 + depthOffset * 0.3, 78, 16, 18);
        
        // Shoulders
        ctx.beginPath();
        ctx.moveTo(cx - sw + depthOffset * 0.2, 96);
        ctx.lineTo(cx + sw + depthOffset * 0.2, 96);
        ctx.lineTo(cx + sw * 0.9 + depthOffset * 0.15, 105);
        ctx.lineTo(cx - sw * 0.9 + depthOffset * 0.15, 105);
        ctx.closePath();
        ctx.fill();
        
        // Torso
        ctx.beginPath();
        ctx.moveTo(cx - sw * 0.85 + depthOffset * 0.1, 105);
        ctx.quadraticCurveTo(cx - ww + depthOffset * 0.05, 160, cx - hw + depthOffset * 0.02, 200);
        ctx.lineTo(cx + hw + depthOffset * 0.02, 200);
        ctx.quadraticCurveTo(cx + ww + depthOffset * 0.05, 160, cx + sw * 0.85 + depthOffset * 0.1, 105);
        ctx.closePath();
        ctx.fill();
        
        // Arms
        const armOffset = depthOffset * 0.15;
        // Left arm (behind if rotated right)
        if (rotation <= 0) {
            this.drawArm(ctx, cx - sw - 5 + armOffset, 100, -1, isFemale, widthScale);
        }
        // Right arm (behind if rotated left)
        if (rotation >= 0) {
            this.drawArm(ctx, cx + sw + 5 + armOffset, 100, 1, isFemale, widthScale);
        }
        // Draw other arm on top
        if (rotation > 0) {
            this.drawArm(ctx, cx - sw - 5 + armOffset, 100, -1, isFemale, widthScale);
        }
        if (rotation < 0) {
            this.drawArm(ctx, cx + sw + 5 + armOffset, 100, 1, isFemale, widthScale);
        }
        
        // Legs
        const legSpacing = isFemale ? 12 : 14;
        const legWidth = isFemale ? 14 : 16;
        
        // Left leg
        ctx.beginPath();
        ctx.moveTo(cx - legSpacing - legWidth/2, 200);
        ctx.lineTo(cx - legSpacing - legWidth/2 - 2, h - 35);
        ctx.lineTo(cx - legSpacing + legWidth/2 + 2, h - 35);
        ctx.lineTo(cx - legSpacing + legWidth/2, 200);
        ctx.closePath();
        ctx.fill();
        
        // Right leg
        ctx.beginPath();
        ctx.moveTo(cx + legSpacing - legWidth/2, 200);
        ctx.lineTo(cx + legSpacing - legWidth/2 - 2, h - 35);
        ctx.lineTo(cx + legSpacing + legWidth/2 + 2, h - 35);
        ctx.lineTo(cx + legSpacing + legWidth/2, 200);
        ctx.closePath();
        ctx.fill();
        
        // Feet
        ctx.fillRect(cx - legSpacing - 12, h - 35, 20, 8);
        ctx.fillRect(cx + legSpacing - 8, h - 35, 20, 8);
        
        // Draw garment if present
        if (this.currentGarment) {
            this.drawGarmentOverlay(ctx, cx, isFemale, sw, ww, hw, depthOffset);
        }
    },
    
    drawArm(ctx, x, y, dir, isFemale, widthScale) {
        const armWidth = isFemale ? 8 : 10;
        const armLength = 85;
        
        ctx.beginPath();
        ctx.moveTo(x, y);
        ctx.lineTo(x + dir * 8 * widthScale, y + armLength);
        ctx.lineTo(x + dir * (8 + armWidth) * widthScale, y + armLength);
        ctx.lineTo(x + dir * armWidth * widthScale, y);
        ctx.closePath();
        ctx.fill();
        
        // Hand
        ctx.beginPath();
        ctx.ellipse(x + dir * (8 + armWidth/2) * widthScale, y + armLength + 10, 8, 12, 0, 0, Math.PI * 2);
        ctx.fill();
    },
    
    drawGarmentOverlay(ctx, cx, isFemale, sw, ww, hw, depthOffset) {
        // Simple colored shirt overlay
        ctx.fillStyle = 'rgba(59, 130, 246, 0.7)';
        ctx.beginPath();
        ctx.moveTo(cx - sw * 0.85 + depthOffset * 0.1, 105);
        ctx.quadraticCurveTo(cx - ww + depthOffset * 0.05, 150, cx - hw * 0.8, 180);
        ctx.lineTo(cx + hw * 0.8, 180);
        ctx.quadraticCurveTo(cx + ww + depthOffset * 0.05, 150, cx + sw * 0.85 + depthOffset * 0.1, 105);
        ctx.closePath();
        ctx.fill();
    },
    
    rotateAvatar(degrees) {
        this.avatarRotation = Math.max(-90, Math.min(90, this.avatarRotation + degrees));
        this.drawAvatar();
    },
    
    setAvatarRotation(degrees) {
        this.avatarRotation = degrees;
        this.drawAvatar();
    },
    
    // ============================================
    // GARMENT HANDLING
    // ============================================
    
    showGarment(garmentData) {
        this.currentGarment = garmentData;
        
        this.el.garmentEmpty.classList.add('hidden');
        this.el.garmentInfo.classList.remove('hidden');
        
        this.el.garmentImage.src = garmentData.imageUrl;
        this.el.garmentTitle.textContent = garmentData.title || 'Product';
        this.el.garmentPrice.textContent = garmentData.price || 'Price N/A';
        
        // Random fit for demo
        const fits = ['Perfect', 'Slightly Tight', 'Slightly Loose'];
        this.el.fitValue.textContent = fits[Math.floor(Math.random() * 3)];
        
        this.drawAvatar();
    },
    
    // ============================================
    // WISHLIST
    // ============================================
    
    addToWishlist() {
        if (!this.currentGarment) return;
        if (this.wishlist.some(i => i.id === this.currentGarment.id)) {
            alert('Already in wishlist');
            return;
        }
        this.wishlist.push(this.currentGarment);
        this.saveData();
        this.updateWishlistCount();
        this.el.addWishlistBtn.textContent = '♥';
        setTimeout(() => { this.el.addWishlistBtn.textContent = '♡'; }, 1000);
    },
    
    updateWishlistCount() {
        this.el.wishlistCount.textContent = this.wishlist.length;
    },
    
    renderWishlist() {
        if (this.wishlist.length === 0) {
            this.el.wishlistEmpty.classList.remove('hidden');
            this.el.wishlistItems.innerHTML = '';
            return;
        }
        this.el.wishlistEmpty.classList.add('hidden');
        this.el.wishlistItems.innerHTML = this.wishlist.map(item => `
            <div class="wishlist-item">
                <img src="${item.imageUrl}" alt="${item.title}" style="width:60px;height:75px;object-fit:cover;border-radius:6px;">
                <div style="flex:1;min-width:0;">
                    <div style="font-size:13px;font-weight:500;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">${item.title}</div>
                    <div style="color:#00d4aa;font-weight:700;">${item.price || ''}</div>
                    <div style="font-size:11px;color:#5c5c66;">${item.site || ''}</div>
                </div>
                <button onclick="App.removeFromWishlist('${item.id}')" style="background:none;border:none;color:#ef4444;cursor:pointer;font-size:18px;">✕</button>
            </div>
        `).join('');
    },
    
    removeFromWishlist(id) {
        this.wishlist = this.wishlist.filter(i => i.id !== id);
        this.saveData();
        this.updateWishlistCount();
        this.renderWishlist();
    },
    
    viewProduct() {
        if (this.currentGarment && this.currentGarment.pageUrl) {
            chrome.tabs.create({ url: this.currentGarment.pageUrl });
        }
    },
    
    // ============================================
    // SETTINGS
    // ============================================
    
    updateSettingsDisplay() {
        const m = this.measurements || {};
        document.getElementById('setting-height').textContent = this.heightCm ? `${this.heightCm} cm` : '--';
        document.getElementById('setting-shoulders').textContent = m.shoulders ? `${m.shoulders} cm` : '--';
        document.getElementById('setting-chest').textContent = m.chest ? `${m.chest} cm` : '--';
        document.getElementById('setting-waist').textContent = m.waist ? `${m.waist} cm` : '--';
        document.getElementById('setting-hips').textContent = m.hips ? `${m.hips} cm` : '--';
    },
    
    // ============================================
    // MESSAGE LISTENER
    // ============================================
    
    setupMessageListener() {
        chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
            if (message.type === 'SHOW_GARMENT') {
                this.showGarment(message.data);
                if (this.currentView !== 'tryon' && this.hasAvatar) {
                    this.showView('tryon');
                }
            }
        });
    },
    
    // ============================================
    // LOADING
    // ============================================
    
    showLoading(text) {
        this.el.loadingText.textContent = text;
        this.el.loadingOverlay.classList.add('visible');
    },
    
    hideLoading() {
        this.el.loadingOverlay.classList.remove('visible');
    }
};

// Initialize when DOM is ready
document.addEventListener('DOMContentLoaded', () => App.init());

// Expose for inline handlers
window.App = App;
