/* ═══════════════════════════════════════════════════════════════════
   NEXUS — Personal Life Manager v2.5.0
   Complete Application Logic (FIXED)
   ═══════════════════════════════════════════════════════════════════ */

;(function () {
    'use strict';

    /* ═══════════════════════════════════════════════════════════════
       CONFIGURATION & CONSTANTS
       ═══════════════════════════════════════════════════════════════ */
    const CONFIG = {
        APP_NAME: 'NEXUS',
        VERSION: '2.5.0',
        STORAGE_PREFIX: 'nexus_',
        TOAST_DURATION: 4000,
        SEARCH_DEBOUNCE: 250,
        AUTO_LOCK_TIME: 300000,
        PASSWORD_MIN_LENGTH: 4,
        PRELOADER_DURATION: 2800,
        ANIMATION_DURATION: 400,
        MAX_RECENT_ACTIVITY: 20,
        MODULES: ['notes', 'watchlist', 'music', 'birthdays', 'contacts', 'wishlist', 'links', 'passwords'],
        CURRENCY_SYMBOLS: {
            INR: '₹', USD: '$', EUR: '€', GBP: '£', JPY: '¥',
            CAD: 'C$', AUD: 'A$', CHF: 'CHF', CNY: '¥', KRW: '₩',
            SGD: 'S$', AED: 'د.إ', BRL: 'R$', MXN: 'MX$', SEK: 'kr',
            NOK: 'kr', RUB: '₽', ZAR: 'R', TRY: '₺', THB: '฿'
        },
        CATEGORY_ICONS: {
            family: '👨‍👩‍👧‍👦', friends: '👯', work: '💼', clients: '🤝',
            emergency: '🚨', services: '🔧', other: '📌', personal: '🧑',
            ideas: '💡', journal: '📓', study: '📚', tech: '💻',
            fashion: '👗', books: '📖', gaming: '🎮', home: '🏠',
            travel: '✈️', health: '❤️', subscription: '🔄', collectibles: '🏆',
            social: '📱', finance: '💰', shopping: '🛍️', entertainment: '🎭',
            learning: '🎓', tools: '🛠️', custom: '⚡'
        }
    };

    /* ═══════════════════════════════════════════════════════════════
       UTILITY HELPERS
       ═══════════════════════════════════════════════════════════════ */
    const Utils = {
        $(selector) {
            return document.querySelector(selector);
        },
        $$(selector) {
            return document.querySelectorAll(selector);
        },
        generateId() {
            return Date.now().toString(36) + Math.random().toString(36).substr(2, 9);
        },
        escapeHtml(str) {
            if (!str) return '';
            const div = document.createElement('div');
            div.textContent = str;
            return div.innerHTML;
        },
        formatDate(dateStr) {
            if (!dateStr) return '';
            const d = new Date(dateStr);
            if (isNaN(d.getTime())) return dateStr;
            return d.toLocaleDateString('en-US', {
                year: 'numeric', month: 'short', day: 'numeric'
            });
        },
        formatDateRelative(dateStr) {
            if (!dateStr) return '';
            const now = new Date();
            const d = new Date(dateStr);
            const diffMs = now - d;
            const diffMins = Math.floor(diffMs / 60000);
            const diffHours = Math.floor(diffMs / 3600000);
            const diffDays = Math.floor(diffMs / 86400000);
            if (diffMins < 1) return 'Just now';
            if (diffMins < 60) return `${diffMins}m ago`;
            if (diffHours < 24) return `${diffHours}h ago`;
            if (diffDays < 7) return `${diffDays}d ago`;
            return Utils.formatDate(dateStr);
        },
        truncate(str, len = 80) {
            if (!str || str.length <= len) return str || '';
            return str.substring(0, len) + '...';
        },
        debounce(fn, delay) {
            let timer;
            return function (...args) {
                clearTimeout(timer);
                timer = setTimeout(() => fn.apply(this, args), delay);
            };
        },
        capitalize(str) {
            if (!str) return '';
            return str.charAt(0).toUpperCase() + str.slice(1);
        },
        slugify(str) {
            return str.toLowerCase().trim().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '');
        },
        getDaysUntilBirthday(dateStr) {
            if (!dateStr) return Infinity;
            const today = new Date();
            today.setHours(0, 0, 0, 0);
            const bday = new Date(dateStr);
            const next = new Date(today.getFullYear(), bday.getMonth(), bday.getDate());
            if (next < today) next.setFullYear(today.getFullYear() + 1);
            return Math.ceil((next - today) / 86400000);
        },
        getAge(dateStr) {
            if (!dateStr) return null;
            const today = new Date();
            const bday = new Date(dateStr);
            let age = today.getFullYear() - bday.getFullYear();
            const m = today.getMonth() - bday.getMonth();
            if (m < 0 || (m === 0 && today.getDate() < bday.getDate())) age--;
            return age >= 0 ? age : null;
        },
        getCurrencySymbol(code) {
            return CONFIG.CURRENCY_SYMBOLS[code] || code || '$';
        },
        getDomainFromUrl(url) {
            if (!url) return '';
            try {
                return new URL(url).hostname.replace('www.', '');
            } catch { return url; }
        },
        passwordStrength(pw) {
            if (!pw) return { score: 0, label: 'None', class: '' };
            let score = 0;
            if (pw.length >= 8) score++;
            if (pw.length >= 12) score++;
            if (pw.length >= 16) score++;
            if (/[a-z]/.test(pw)) score++;
            if (/[A-Z]/.test(pw)) score++;
            if (/[0-9]/.test(pw)) score++;
            if (/[^a-zA-Z0-9]/.test(pw)) score++;
            if (score <= 2) return { score, label: 'Weak', class: 'weak' };
            if (score <= 4) return { score, label: 'Medium', class: 'medium' };
            if (score <= 5) return { score, label: 'Strong', class: 'strong' };
            return { score, label: 'Very Strong', class: 'strong' };
        },
        generatePassword(opts = {}) {
            const {
                length = 20,
                uppercase = true,
                lowercase = true,
                numbers = true,
                symbols = true,
                noAmbiguous = false,
                noSimilar = false
            } = opts;
            let chars = '';
            let up = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
            let low = 'abcdefghijklmnopqrstuvwxyz';
            let nums = '0123456789';
            let syms = '!@#$%^&*()_+-=[]{}|;:,.<>?';
            if (noAmbiguous) {
                up = up.replace(/[O]/g, '');
                low = low.replace(/[l]/g, '');
                nums = nums.replace(/[01]/g, '');
            }
            if (noSimilar) {
                up = up.replace(/[ILOS]/g, '');
                low = low.replace(/[ilos]/g, '');
                nums = nums.replace(/[015]/g, '');
            }
            if (uppercase) chars += up;
            if (lowercase) chars += low;
            if (numbers) chars += nums;
            if (symbols) chars += syms;
            if (!chars) chars = low + nums;
            let pw = '';
            const arr = new Uint32Array(length);
            crypto.getRandomValues(arr);
            for (let i = 0; i < length; i++) {
                pw += chars[arr[i] % chars.length];
            }
            return pw;
        },
        copyToClipboard(text) {
            if (navigator.clipboard) {
                return navigator.clipboard.writeText(text);
            }
            const ta = document.createElement('textarea');
            ta.value = text;
            ta.style.position = 'fixed';
            ta.style.left = '-9999px';
            document.body.appendChild(ta);
            ta.select();
            document.execCommand('copy');
            document.body.removeChild(ta);
            return Promise.resolve();
        },
        downloadJson(data, filename) {
            const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
            const url = URL.createObjectURL(blob);
            const a = document.createElement('a');
            a.href = url;
            a.download = filename;
            a.click();
            URL.revokeObjectURL(url);
        },
        readFileAsJson(file) {
            return new Promise((resolve, reject) => {
                const reader = new FileReader();
                reader.onload = () => {
                    try { resolve(JSON.parse(reader.result)); }
                    catch (e) { reject(new Error('Invalid JSON file')); }
                };
                reader.onerror = () => reject(reader.error);
                reader.readAsText(file);
            });
        }
    };

    /* ═══════════════════════════════════════════════════════════════
       SIMPLE ENCRYPTION (XOR-based for localStorage)
       ═══════════════════════════════════════════════════════════════ */
    const Crypto = {
        _xor(text, key) {
            let result = '';
            for (let i = 0; i < text.length; i++) {
                result += String.fromCharCode(
                    text.charCodeAt(i) ^ key.charCodeAt(i % key.length)
                );
            }
            return result;
        },
        encrypt(data, key) {
            try {
                const json = JSON.stringify(data);
                const encrypted = this._xor(json, key);
                return btoa(unescape(encodeURIComponent(encrypted)));
            } catch { return null; }
        },
        decrypt(encoded, key) {
            try {
                const encrypted = decodeURIComponent(escape(atob(encoded)));
                const json = this._xor(encrypted, key);
                return JSON.parse(json);
            } catch { return null; }
        },
        hashPassword(pw) {
            let hash = 0;
            for (let i = 0; i < pw.length; i++) {
                const chr = pw.charCodeAt(i);
                hash = ((hash << 5) - hash) + chr;
                hash |= 0;
            }
            return 'nxh_' + Math.abs(hash).toString(36) + '_' + btoa(pw.length.toString());
        }
    };

    /* ═══════════════════════════════════════════════════════════════
       STORAGE MANAGER
       ═══════════════════════════════════════════════════════════════ */
    const Storage = {
        _masterKey: null,
        setMasterKey(key) {
            this._masterKey = key;
        },
        set(key, value) {
            try {
                const fullKey = CONFIG.STORAGE_PREFIX + key;
                if (this._masterKey && key !== 'password_hash' && key !== 'settings') {
                    const enc = Crypto.encrypt(value, this._masterKey);
                    if (enc) localStorage.setItem(fullKey, enc);
                } else {
                    localStorage.setItem(fullKey, JSON.stringify(value));
                }
            } catch (e) {
                console.error('Storage set error:', e);
            }
        },
        get(key, fallback = null) {
            try {
                const fullKey = CONFIG.STORAGE_PREFIX + key;
                const raw = localStorage.getItem(fullKey);
                if (!raw) return fallback;
                if (this._masterKey && key !== 'password_hash' && key !== 'settings') {
                    const dec = Crypto.decrypt(raw, this._masterKey);
                    return dec !== null ? dec : fallback;
                }
                return JSON.parse(raw);
            } catch {
                return fallback;
            }
        },
        remove(key) {
            localStorage.removeItem(CONFIG.STORAGE_PREFIX + key);
        },
        clear() {
            const keys = Object.keys(localStorage).filter(k => k.startsWith(CONFIG.STORAGE_PREFIX));
            keys.forEach(k => localStorage.removeItem(k));
        },
        getAllData() {
            const data = {};
            CONFIG.MODULES.forEach(mod => {
                data[mod] = this.get(mod, []);
            });
            data.customCategories = this.get('customCategories', {});
            data.settings = this.get('settings', {});
            data.recentActivity = this.get('recentActivity', []);
            return data;
        },
        importAllData(data) {
            CONFIG.MODULES.forEach(mod => {
                if (data[mod]) this.set(mod, data[mod]);
            });
            if (data.customCategories) this.set('customCategories', data.customCategories);
            if (data.settings) this.set('settings', data.settings);
            if (data.recentActivity) this.set('recentActivity', data.recentActivity);
        }
    };

    /* ═══════════════════════════════════════════════════════════════
       TOAST NOTIFICATION SYSTEM
       ═══════════════════════════════════════════════════════════════ */
    const Toast = {
        container: null,
        init() {
            this.container = Utils.$('#toast-container');
        },
        show(title, message = '', type = 'info', duration = CONFIG.TOAST_DURATION) {
            if (!this.container) this.init();
            const icons = {
                success: '✅', error: '❌', warning: '⚠️', info: 'ℹ️'
            };
            const toast = document.createElement('div');
            toast.className = `toast ${type}`;
            toast.innerHTML = `
                <div class="toast-accent"></div>
                <div class="toast-icon">${icons[type] || icons.info}</div>
                <div class="toast-body">
                    <div class="toast-title">${Utils.escapeHtml(title)}</div>
                    ${message ? `<div class="toast-message">${Utils.escapeHtml(message)}</div>` : ''}
                </div>
                <button class="toast-close" aria-label="Close notification">
                    <svg width="14" height="14" viewBox="0 0 24 24" fill="none"
                         stroke="currentColor" stroke-width="2">
                        <line x1="18" y1="6" x2="6" y2="18"></line>
                        <line x1="6" y1="6" x2="18" y2="18"></line>
                    </svg>
                </button>
                <div class="toast-progress"></div>
            `;
            toast.querySelector('.toast-close').addEventListener('click', () => this.dismiss(toast));
            this.container.appendChild(toast);
            const timer = setTimeout(() => this.dismiss(toast), duration);
            toast._timer = timer;
            return toast;
        },
        dismiss(toast) {
            if (!toast || !toast.parentNode) return;
            clearTimeout(toast._timer);
            toast.classList.add('removing');
            setTimeout(() => toast.remove(), 350);
        },
        success(title, msg) { return this.show(title, msg, 'success'); },
        error(title, msg) { return this.show(title, msg, 'error'); },
        warning(title, msg) { return this.show(title, msg, 'warning'); },
        info(title, msg) { return this.show(title, msg, 'info'); }
    };

    /* ═══════════════════════════════════════════════════════════════
       CONFIRM DIALOG
       ═══════════════════════════════════════════════════════════════ */
    const Confirm = {
        _resolve: null,
        overlay: null,
        init() {
            this.overlay = Utils.$('#confirm-overlay');
            Utils.$('#confirm-cancel-btn').addEventListener('click', () => this.close(false));
            Utils.$('#confirm-ok-btn').addEventListener('click', () => this.close(true));
        },
        show(title, message, okText = 'Confirm') {
            Utils.$('#confirm-title').textContent = title;
            Utils.$('#confirm-message').textContent = message;
            Utils.$('#confirm-ok-btn').textContent = okText;
            this.overlay.classList.remove('hidden');
            return new Promise(resolve => { this._resolve = resolve; });
        },
        close(result) {
            this.overlay.classList.add('hidden');
            if (this._resolve) this._resolve(result);
            this._resolve = null;
        }
    };

    /* ═══════════════════════════════════════════════════════════════
       MODAL SYSTEM
       ═══════════════════════════════════════════════════════════════ */
    const Modal = {
        overlay: null,
        _onSave: null,
        init() {
            this.overlay = Utils.$('#modal-overlay');
            Utils.$('#modal-close-btn').addEventListener('click', () => this.close());
            Utils.$('#modal-backdrop').addEventListener('click', () => this.close());
        },
        open({ icon = '', title = '', subtitle = '', templateId = '', bodyHtml = '', footerHtml = '', onSave = null, width = null }) {
            Utils.$('#modal-icon').innerHTML = icon;
            Utils.$('#modal-title').textContent = title;
            Utils.$('#modal-subtitle').textContent = subtitle;
            const body = Utils.$('#modal-body');
            const footer = Utils.$('#modal-footer');
            if (templateId) {
                const tpl = Utils.$(`#${templateId}`);
                if (tpl) {
                    body.innerHTML = '';
                    body.appendChild(tpl.content.cloneNode(true));
                }
            } else {
                body.innerHTML = bodyHtml;
            }
            if (footerHtml) {
                footer.innerHTML = footerHtml;
            } else if (onSave) {
                footer.innerHTML = `
                    <button class="btn btn-ghost" id="modal-cancel-btn">Cancel</button>
                    <button class="btn btn-primary" id="modal-save-btn">Save</button>
                `;
                Utils.$('#modal-cancel-btn').addEventListener('click', () => this.close());
                Utils.$('#modal-save-btn').addEventListener('click', () => {
                    if (this._onSave) this._onSave();
                });
            } else {
                footer.innerHTML = '';
            }
            if (width) {
                Utils.$('#modal-dialog').style.maxWidth = width;
            } else {
                Utils.$('#modal-dialog').style.maxWidth = '';
            }
            this._onSave = onSave;
            this.overlay.classList.remove('hidden');
            this._setupCustomCategorySelects();
            const firstInput = body.querySelector('input:not([type="hidden"]):not([type="checkbox"]), textarea, select');
            if (firstInput) setTimeout(() => firstInput.focus(), 100);
        },
        close() {
            this.overlay.classList.add('hidden');
            this._onSave = null;
            Utils.$('#modal-dialog').style.maxWidth = '';
        },
        _setupCustomCategorySelects() {
            const selects = Utils.$('#modal-body').querySelectorAll('select[data-custom-input]');
            selects.forEach(select => {
                select.addEventListener('change', () => {
                    const customId = select.getAttribute('data-custom-input');
                    const group = Utils.$(`#${customId}-group`);
                    if (group) {
                        if (select.value === 'custom') {
                            group.classList.remove('hidden');
                        } else {
                            group.classList.add('hidden');
                        }
                    }
                });
            });
        }
    };

    /* ═══════════════════════════════════════════════════════════════
       NOTIFICATION PANEL
       ═══════════════════════════════════════════════════════════════ */
    const Notifications = {
        panel: null,
        items: [],
        init() {
            this.panel = Utils.$('#notification-panel');
            this.items = Storage.get('notifications', []);
            Utils.$('#notification-btn').addEventListener('click', () => this.toggle());
            Utils.$('#clear-notifications-btn').addEventListener('click', () => this.clearAll());
            this.updateDot();
        },
        add(title, message, type = 'info') {
            const item = {
                id: Utils.generateId(),
                title,
                message,
                type,
                timestamp: new Date().toISOString(),
                read: false
            };
            this.items.unshift(item);
            if (this.items.length > 50) this.items = this.items.slice(0, 50);
            Storage.set('notifications', this.items);
            this.updateDot();
            this.render();
        },
        toggle() {
            this.panel.classList.toggle('hidden');
            if (!this.panel.classList.contains('hidden')) {
                this.render();
                this.markAllRead();
            }
        },
        clearAll() {
            this.items = [];
            Storage.set('notifications', []);
            this.updateDot();
            this.render();
        },
        markAllRead() {
            this.items.forEach(n => n.read = true);
            Storage.set('notifications', this.items);
            this.updateDot();
        },
        updateDot() {
            const dot = Utils.$('#notification-dot');
            const unread = this.items.filter(n => !n.read).length;
            if (unread > 0) {
                dot.classList.add('active');
                dot.style.display = 'block';
            } else {
                dot.classList.remove('active');
                dot.style.display = 'none';
            }
        },
        render() {
            const body = Utils.$('#notification-panel-body');
            if (!this.items.length) {
                body.innerHTML = `
                    <div class="notification-empty">
                        <svg width="32" height="32" viewBox="0 0 24 24" fill="none"
                             stroke="currentColor" stroke-width="1.5" opacity="0.3">
                            <path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9"></path>
                            <path d="M13.73 21a2 2 0 0 1-3.46 0"></path>
                        </svg>
                        <p>No notifications yet</p>
                    </div>`;
                return;
            }
            body.innerHTML = this.items.map(n => `
                <div class="notification-item ${n.read ? '' : 'unread'}">
                    <div class="activity-title">${Utils.escapeHtml(n.title)}</div>
                    <div class="activity-desc">${Utils.escapeHtml(n.message)}</div>
                    <div class="activity-time">${Utils.formatDateRelative(n.timestamp)}</div>
                </div>
            `).join('');
        }
    };

    /* ═══════════════════════════════════════════════════════════════
       CUSTOM CATEGORIES MANAGER
       ═══════════════════════════════════════════════════════════════ */
    const CustomCategories = {
        _data: {},
        init() {
            this._data = Storage.get('customCategories', {});
            CONFIG.MODULES.forEach(mod => {
                if (!this._data[mod]) this._data[mod] = [];
            });
            if (!this._data['watchlist-type']) this._data['watchlist-type'] = [];
            if (!this._data['watchlist-genre']) this._data['watchlist-genre'] = [];
        },
        get(module) {
            return this._data[module] || [];
        },
        add(module, category) {
            if (!category || !category.trim()) return false;
            const slug = Utils.slugify(category.trim());
            const label = Utils.capitalize(category.trim());
            if (!this._data[module]) this._data[module] = [];
            if (this._data[module].find(c => c.slug === slug)) return false;
            this._data[module].push({ slug, label });
            this._save();
            return true;
        },
        remove(module, slug) {
            if (!this._data[module]) return;
            this._data[module] = this._data[module].filter(c => c.slug !== slug);
            this._save();
        },
        _save() {
            Storage.set('customCategories', this._data);
        },
        injectIntoSelect(selectEl, module) {
            if (!selectEl) return;
            const cats = this.get(module);
            const customOption = selectEl.querySelector('option[value="custom"]');
            selectEl.querySelectorAll('option[data-custom]').forEach(o => o.remove());
            cats.forEach(cat => {
                const opt = document.createElement('option');
                opt.value = cat.slug;
                opt.textContent = cat.label;
                opt.setAttribute('data-custom', 'true');
                if (customOption) {
                    selectEl.insertBefore(opt, customOption);
                } else {
                    selectEl.appendChild(opt);
                }
            });
        },
        injectIntoAllSelects(module) {
            const selectors = [
                `#${module}-category-filter`,
                `#${module}-type-filter`,
                `#${module.replace('-type', '').replace('-genre', '')}-category-filter`,
            ];
            selectors.forEach(sel => {
                const el = Utils.$(sel);
                if (el) this.injectIntoSelect(el, module);
            });
        },
        getResolvedCategory(select, customInput) {
            if (!select) return 'other';
            if (select.value === 'custom') {
                const inp = customInput ? Utils.$(`#${customInput}`) : null;
                if (inp && inp.value.trim()) {
                    const slug = Utils.slugify(inp.value.trim());
                    return slug;
                }
                return 'other';
            }
            return select.value;
        }
    };

    /* ═══════════════════════════════════════════════════════════════
       RECENT ACTIVITY TRACKER
       ═══════════════════════════════════════════════════════════════ */
    const Activity = {
        _items: [],
        init() {
            this._items = Storage.get('recentActivity', []);
        },
        add(action, module, title) {
            const icons = {
                create: '➕', update: '✏️', delete: '🗑️', view: '👁️'
            };
            this._items.unshift({
                id: Utils.generateId(),
                icon: icons[action] || '⚡',
                action,
                module,
                title,
                timestamp: new Date().toISOString()
            });
            if (this._items.length > CONFIG.MAX_RECENT_ACTIVITY) {
                this._items = this._items.slice(0, CONFIG.MAX_RECENT_ACTIVITY);
            }
            Storage.set('recentActivity', this._items);
        },
        getAll() {
            return this._items;
        },
        render() {
            const list = Utils.$('#recent-activity-list');
            if (!list) return;
            if (!this._items.length) {
                list.innerHTML = `
                    <div class="activity-item">
                        <div class="activity-icon">⚡</div>
                        <div class="activity-info">
                            <div class="activity-title">System ready</div>
                            <div class="activity-desc">Your modules are prepared and waiting.</div>
                        </div>
                        <div class="activity-time">Now</div>
                    </div>`;
                return;
            }
            list.innerHTML = this._items.slice(0, 8).map(a => `
                <div class="activity-item">
                    <div class="activity-icon">${a.icon}</div>
                    <div class="activity-info">
                        <div class="activity-title">${Utils.escapeHtml(a.title)}</div>
                        <div class="activity-desc">${Utils.capitalize(a.action)} in ${Utils.capitalize(a.module)}</div>
                    </div>
                    <div class="activity-time">${Utils.formatDateRelative(a.timestamp)}</div>
                </div>
            `).join('');
        }
    };

    /* ═══════════════════════════════════════════════════════════════
       BASE MODULE CLASS
       ═══════════════════════════════════════════════════════════════ */
    class BaseModule {
        constructor(name, config = {}) {
            this.name = name;
            this.config = config;
            this.items = [];
            this._filterTimer = null;
        }

        load() {
            this.items = Storage.get(this.name, []);
        }

        save() {
            Storage.set(this.name, this.items);
        }

        findById(id) {
            return this.items.find(i => i.id === id);
        }

        add(item) {
            item.id = Utils.generateId();
            item.createdAt = new Date().toISOString();
            item.updatedAt = item.createdAt;
            this.items.unshift(item);
            this.save();
            Activity.add('create', this.name, item.title || item.name || 'Item');
            Notifications.add(
                `New ${Utils.capitalize(this.name)} Added`,
                item.title || item.name || 'New item created',
                'success'
            );
            return item;
        }

        update(id, data) {
            const idx = this.items.findIndex(i => i.id === id);
            if (idx === -1) return null;
            this.items[idx] = { ...this.items[idx], ...data, updatedAt: new Date().toISOString() };
            this.save();
            Activity.add('update', this.name, data.title || data.name || 'Item');
            return this.items[idx];
        }

        delete(id) {
            const item = this.findById(id);
            if (!item) return;
            this.items = this.items.filter(i => i.id !== id);
            this.save();
            Activity.add('delete', this.name, item.title || item.name || 'Item');
        }

        getCount() {
            return this.items.length;
        }

        filter(query, filters = {}) {
            let result = [...this.items];
            if (query) {
                const q = query.toLowerCase();
                result = result.filter(item => {
                    return Object.values(item).some(val => {
                        if (typeof val === 'string') return val.toLowerCase().includes(q);
                        return false;
                    });
                });
            }
            Object.entries(filters).forEach(([key, value]) => {
                if (value && value !== 'all') {
                    result = result.filter(item => item[key] === value);
                }
            });
            return result;
        }

        sort(items, sortBy) {
            const sorted = [...items];
            switch (sortBy) {
                case 'title':
                case 'name':
                    sorted.sort((a, b) => (a.title || a.name || '').localeCompare(b.title || b.name || ''));
                    break;
                case 'name-asc':
                    sorted.sort((a, b) => (a.name || a.title || '').localeCompare(b.name || b.title || ''));
                    break;
                case 'name-desc':
                    sorted.sort((a, b) => (b.name || b.title || '').localeCompare(a.name || a.title || ''));
                    break;
                case 'recent':
                    sorted.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
                    break;
                case 'rating':
                    sorted.sort((a, b) => (b.rating || 0) - (a.rating || 0));
                    break;
                case 'price-high':
                    sorted.sort((a, b) => (b.price || 0) - (a.price || 0));
                    break;
                case 'price-low':
                    sorted.sort((a, b) => (a.price || 0) - (b.price || 0));
                    break;
                case 'pinned':
                    sorted.sort((a, b) => (b.pinned ? 1 : 0) - (a.pinned ? 1 : 0));
                    break;
                case 'favorite':
                    sorted.sort((a, b) => (b.favorite ? 1 : 0) - (a.favorite ? 1 : 0));
                    break;
                case 'upcoming':
                    sorted.sort((a, b) => Utils.getDaysUntilBirthday(a.date) - Utils.getDaysUntilBirthday(b.date));
                    break;
                default:
                    sorted.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
            }
            return sorted;
        }
    }

    /* ═══════════════════════════════════════════════════════════════
       NOTES MODULE
       ═══════════════════════════════════════════════════════════════ */
    const NotesModule = new BaseModule('notes');

    const NotesUI = {
        render(items) {
            const grid = Utils.$('#notes-grid');
            if (!grid) return;
            if (!items.length) {
                grid.innerHTML = `
                    <div class="empty-state">
                        <div class="empty-state-icon">📝</div>
                        <h3 class="empty-state-title">No notes yet</h3>
                        <p class="empty-state-desc">Start capturing your ideas and thoughts.</p>
                        <button class="btn btn-primary" onclick="window.NexusApp.openNoteForm()">Add First Note</button>
                    </div>`;
                return;
            }
            grid.innerHTML = items.map(note => `
                <div class="card ${note.pinned ? 'featured' : ''}" data-id="${note.id}" data-module="notes">
                    <div class="card-header-row">
                        <div class="card-meta">
                            <span class="card-badge" data-cat="${note.category}">${Utils.capitalize(note.category)}</span>
                            ${note.pinned ? '<span class="card-pinned-icon">📌</span>' : ''}
                            ${note.favorite ? '<span class="card-favorite-icon">❤️</span>' : ''}
                        </div>
                    </div>
                    <div class="card-title">${Utils.escapeHtml(note.title)}</div>
                    <div class="card-description">${Utils.escapeHtml(Utils.truncate(note.content, 120))}</div>
                    ${note.tags ? `<div class="card-tags">${note.tags.split(',').map(t => `<span class="card-tag">${Utils.escapeHtml(t.trim())}</span>`).join('')}</div>` : ''}
                    <div class="card-footer">
                        <span class="card-date">${Utils.formatDateRelative(note.updatedAt)}</span>
                        <div class="card-actions">
                            <button class="card-action-btn" onclick="window.NexusApp.openNoteForm('${note.id}')">Edit</button>
                            <button class="card-action-btn danger" onclick="window.NexusApp.deleteItem('notes','${note.id}')">Delete</button>
                        </div>
                    </div>
                </div>
            `).join('');
        },
        refresh() {
            NotesModule.load();
            const search = Utils.$('#notes-search')?.value || '';
            const category = Utils.$('#notes-category-filter')?.value || 'all';
            const sortBy = Utils.$('#notes-sort-filter')?.value || 'recent';
            let items = NotesModule.filter(search, { category: category !== 'all' ? category : undefined });
            items = NotesModule.sort(items, sortBy);
            this.render(items);
            const countEl = Utils.$('#notes-filter-count');
            if (countEl) countEl.textContent = items.length;
            App.updateBadge('notes', NotesModule.getCount());
        }
    };

    /* ═══════════════════════════════════════════════════════════════
       WATCHLIST MODULE
       ═══════════════════════════════════════════════════════════════ */
    const WatchlistModule = new BaseModule('watchlist');

    const WatchlistUI = {
        render(items) {
            const grid = Utils.$('#watchlist-grid');
            if (!grid) return;
            if (!items.length) {
                grid.innerHTML = `
                    <div class="empty-state">
                        <div class="empty-state-icon">🎬</div>
                        <h3 class="empty-state-title">No titles yet</h3>
                        <p class="empty-state-desc">Start tracking movies and shows you want to watch.</p>
                        <button class="btn btn-primary" onclick="window.NexusApp.openWatchlistForm()">Add First Title</button>
                    </div>`;
                return;
            }
            grid.innerHTML = items.map(item => `
                <div class="card" data-id="${item.id}" data-module="watchlist">
                    <div class="card-header-row">
                        <span class="card-icon">🎬</span>
                        <span class="card-status-badge ${item.status}">${Utils.capitalize(item.status || 'planned')}</span>
                    </div>
                    <div class="card-title">${Utils.escapeHtml(item.title)}</div>
                    <div class="card-meta">
                        <span class="card-badge" data-cat="${item.genre}">${Utils.capitalize(item.genre || 'other')}</span>
                        <span class="card-badge" data-cat="${item.type}">${Utils.capitalize(item.type || 'movie')}</span>
                        ${item.releaseYear ? `<span class="card-tag">${item.releaseYear}</span>` : ''}
                    </div>
                    ${item.rating ? `<div class="card-rating">⭐ ${item.rating}/10</div>` : ''}
                    ${item.review ? `<div class="card-description">${Utils.escapeHtml(Utils.truncate(item.review, 100))}</div>` : ''}
                    ${item.tags ? `<div class="card-tags">${item.tags.split(',').map(t => `<span class="card-tag">${Utils.escapeHtml(t.trim())}</span>`).join('')}</div>` : ''}
                    <div class="card-footer">
                        <span class="card-date">${item.watchedDate ? Utils.formatDate(item.watchedDate) : Utils.formatDateRelative(item.createdAt)}</span>
                        <div class="card-actions">
                            <button class="card-action-btn" onclick="window.NexusApp.openWatchlistForm('${item.id}')">Edit</button>
                            <button class="card-action-btn danger" onclick="window.NexusApp.deleteItem('watchlist','${item.id}')">Delete</button>
                        </div>
                    </div>
                </div>
            `).join('');
        },
        refresh() {
            WatchlistModule.load();
            const search = Utils.$('#watchlist-search')?.value || '';
            const type = Utils.$('#watchlist-type-filter')?.value || 'all';
            const status = Utils.$('#watchlist-status-filter')?.value || 'all';
            const genre = Utils.$('#watchlist-category-filter')?.value || 'all';
            const sortBy = Utils.$('#watchlist-sort-filter')?.value || 'recent';
            let items = WatchlistModule.filter(search, {
                type: type !== 'all' ? type : undefined,
                status: status !== 'all' ? status : undefined,
                genre: genre !== 'all' ? genre : undefined
            });
            items = WatchlistModule.sort(items, sortBy);
            this.render(items);
            const countEl = Utils.$('#watchlist-filter-count');
            if (countEl) countEl.textContent = items.length;
            this.updateStats();
            App.updateBadge('watchlist', WatchlistModule.getCount());
        },
        updateStats() {
            const all = WatchlistModule.items;
            const total = Utils.$('#watchlist-total-count');
            const completed = Utils.$('#watchlist-completed-count');
            const recent = Utils.$('#watchlist-recent-count');
            const avgRating = Utils.$('#watchlist-average-rating');
            if (total) total.textContent = all.length;
            if (completed) completed.textContent = all.filter(i => i.status === 'completed').length;
            const now = new Date();
            const thisMonth = all.filter(i => {
                if (!i.watchedDate) return false;
                const d = new Date(i.watchedDate);
                return d.getMonth() === now.getMonth() && d.getFullYear() === now.getFullYear();
            });
            if (recent) recent.textContent = thisMonth.length;
            const rated = all.filter(i => i.rating);
            const avg = rated.length ? (rated.reduce((s, i) => s + parseFloat(i.rating), 0) / rated.length).toFixed(1) : '0.0';
            if (avgRating) avgRating.textContent = avg;
        }
    };

    /* ═══════════════════════════════════════════════════════════════
       MUSIC MODULE
       ═══════════════════════════════════════════════════════════════ */
    const MusicModule = new BaseModule('music');

    const MusicUI = {
        render(items) {
            const grid = Utils.$('#music-grid');
            if (!grid) return;
            if (!items.length) {
                grid.innerHTML = `
                    <div class="empty-state">
                        <div class="empty-state-icon">🎵</div>
                        <h3 class="empty-state-title">No music yet</h3>
                        <p class="empty-state-desc">Start building your music library.</p>
                        <button class="btn btn-primary" onclick="window.NexusApp.openMusicForm()">Add Music</button>
                    </div>`;
                return;
            }
            grid.innerHTML = items.map(item => `
                <div class="card" data-id="${item.id}" data-module="music">
                    <div class="card-header-row">
                        <span class="card-icon">🎵</span>
                        <span class="card-badge" data-cat="${item.type}">${Utils.capitalize(item.type || 'song')}</span>
                    </div>
                    <div class="card-title">${Utils.escapeHtml(item.title)}</div>
                    ${item.artist ? `<div class="card-description">by ${Utils.escapeHtml(item.artist)}</div>` : ''}
                    ${item.genre ? `<div class="card-meta"><span class="card-tag">${Utils.escapeHtml(item.genre)}</span></div>` : ''}
                    ${item.rating ? `<div class="card-rating">⭐ ${item.rating}/10</div>` : ''}
                    <div class="card-music-links">
                        ${item.link ? `<a class="card-music-link" href="${Utils.escapeHtml(item.link)}" target="_blank" rel="noopener">🔗 Listen</a>` : ''}
                        ${item.linkAlt ? `<a class="card-music-link" href="${Utils.escapeHtml(item.linkAlt)}" target="_blank" rel="noopener">🔗 Alt Link</a>` : ''}
                    </div>
                    ${item.notes ? `<div class="card-description">${Utils.escapeHtml(Utils.truncate(item.notes, 80))}</div>` : ''}
                    <div class="card-footer">
                        <span class="card-date">${Utils.formatDateRelative(item.createdAt)}</span>
                        <div class="card-actions">
                            <button class="card-action-btn" onclick="window.NexusApp.openMusicForm('${item.id}')">Edit</button>
                            <button class="card-action-btn danger" onclick="window.NexusApp.deleteItem('music','${item.id}')">Delete</button>
                        </div>
                    </div>
                </div>
            `).join('');
        },
        refresh() {
            MusicModule.load();
            const search = Utils.$('#music-search')?.value || '';
            const type = Utils.$('#music-type-filter')?.value || 'all';
            const sortBy = Utils.$('#music-sort-filter')?.value || 'recent';
            let items = MusicModule.filter(search, { type: type !== 'all' ? type : undefined });
            items = MusicModule.sort(items, sortBy);
            this.render(items);
            const countEl = Utils.$('#music-filter-count');
            if (countEl) countEl.textContent = items.length;
            App.updateBadge('music', MusicModule.getCount());
        }
    };

    /* ═══════════════════════════════════════════════════════════════
       BIRTHDAYS MODULE
       ═══════════════════════════════════════════════════════════════ */
    const BirthdaysModule = new BaseModule('birthdays');

    const BirthdaysUI = {
        render(items) {
            const grid = Utils.$('#birthdays-grid');
            if (!grid) return;
            if (!items.length) {
                grid.innerHTML = `
                    <div class="empty-state">
                        <div class="empty-state-icon">🎂</div>
                        <h3 class="empty-state-title">No birthdays yet</h3>
                        <p class="empty-state-desc">Add birthdays to never miss a special day.</p>
                        <button class="btn btn-primary" onclick="window.NexusApp.openBirthdayForm()">Add Birthday</button>
                    </div>`;
                return;
            }
            grid.innerHTML = items.map(item => {
                const days = Utils.getDaysUntilBirthday(item.date);
                const age = Utils.getAge(item.date);
                return `
                    <div class="card ${days <= 7 ? 'card-glow-gold' : ''}" data-id="${item.id}" data-module="birthdays">
                        <div class="card-header-row">
                            <span class="card-icon">🎂</span>
                            <span class="card-badge" data-cat="${item.category}">${Utils.capitalize(item.category || 'other')}</span>
                        </div>
                        <div class="card-title">${Utils.escapeHtml(item.name)}</div>
                        <div class="card-description">${Utils.formatDate(item.date)}${age !== null ? ` · Age ${age}` : ''}</div>
                        <div class="card-countdown">
                            <span class="countdown-number">${days === 0 ? '🎉' : days}</span>
                            <span class="countdown-label">${days === 0 ? 'Today!' : days === 1 ? 'day left' : 'days left'}</span>
                        </div>
                        ${item.giftIdeas ? `<div class="card-description">🎁 ${Utils.escapeHtml(Utils.truncate(item.giftIdeas, 60))}</div>` : ''}
                        <div class="card-footer">
                            <span class="card-date">${Utils.formatDateRelative(item.createdAt)}</span>
                            <div class="card-actions">
                                <button class="card-action-btn" onclick="window.NexusApp.openBirthdayForm('${item.id}')">Edit</button>
                                <button class="card-action-btn danger" onclick="window.NexusApp.deleteItem('birthdays','${item.id}')">Delete</button>
                            </div>
                        </div>
                    </div>`;
            }).join('');
        },
        refresh() {
            BirthdaysModule.load();
            const search = Utils.$('#birthdays-search')?.value || '';
            const sortBy = Utils.$('#birthdays-sort-filter')?.value || 'upcoming';
            let items = BirthdaysModule.filter(search);
            items = BirthdaysModule.sort(items, sortBy);
            this.render(items);
            const countEl = Utils.$('#birthdays-filter-count');
            if (countEl) countEl.textContent = items.length;
            App.updateBadge('birthdays', BirthdaysModule.getCount());
        }
    };

    /* ═══════════════════════════════════════════════════════════════
       CONTACTS MODULE
       ═══════════════════════════════════════════════════════════════ */
    const ContactsModule = new BaseModule('contacts');

    const ContactsUI = {
        render(items) {
            const grid = Utils.$('#contacts-grid');
            if (!grid) return;
            if (!items.length) {
                grid.innerHTML = `
                    <div class="empty-state">
                        <div class="empty-state-icon">👥</div>
                        <h3 class="empty-state-title">No contacts yet</h3>
                        <p class="empty-state-desc">Start building your contact network.</p>
                        <button class="btn btn-primary" onclick="window.NexusApp.openContactForm()">Add Contact</button>
                    </div>`;
                return;
            }
            grid.innerHTML = items.map(item => `
                <div class="card" data-id="${item.id}" data-module="contacts">
                    <div class="card-header-row">
                        <span class="card-icon">👤</span>
                        <div style="display:flex;gap:4px;align-items:center;">
                            ${item.favorite ? '<span class="card-favorite-icon">⭐</span>' : ''}
                            ${item.emergency ? '<span style="font-size:0.8rem;">🚨</span>' : ''}
                        </div>
                    </div>
                    <div class="card-title">${Utils.escapeHtml(item.name)}</div>
                    ${item.nickname ? `<div class="card-description">aka ${Utils.escapeHtml(item.nickname)}</div>` : ''}
                    <div class="card-meta">
                        <span class="card-badge" data-cat="${item.category}">${Utils.capitalize(item.category || 'other')}</span>
                        ${item.company ? `<span class="card-tag">${Utils.escapeHtml(item.company)}</span>` : ''}
                    </div>
                    ${item.phone ? `<div class="card-description">📞 ${Utils.escapeHtml(item.phone)}</div>` : ''}
                    ${item.email ? `<div class="card-description">✉️ ${Utils.escapeHtml(item.email)}</div>` : ''}
                    <div class="card-footer">
                        <span class="card-date">${Utils.formatDateRelative(item.createdAt)}</span>
                        <div class="card-actions">
                            <button class="card-action-btn" onclick="window.NexusApp.openContactForm('${item.id}')">Edit</button>
                            <button class="card-action-btn danger" onclick="window.NexusApp.deleteItem('contacts','${item.id}')">Delete</button>
                        </div>
                    </div>
                </div>
            `).join('');
        },
        refresh() {
            ContactsModule.load();
            const search = Utils.$('#contacts-search')?.value || '';
            const category = Utils.$('#contacts-category-filter')?.value || 'all';
            const sortBy = Utils.$('#contacts-sort-filter')?.value || 'recent';
            let items = ContactsModule.filter(search, { category: category !== 'all' ? category : undefined });
            items = ContactsModule.sort(items, sortBy);
            this.render(items);
            const countEl = Utils.$('#contacts-filter-count');
            if (countEl) countEl.textContent = items.length;
            this.updateStats();
            App.updateBadge('contacts', ContactsModule.getCount());
        },
        updateStats() {
            const all = ContactsModule.items;
            const el = (id, val) => { const e = Utils.$(`#${id}`); if (e) e.textContent = val; };
            el('contacts-total-count', all.length);
            el('contacts-favorites-count', all.filter(c => c.favorite).length);
            const now = new Date();
            el('contacts-birthday-count', all.filter(c => {
                if (!c.birthday) return false;
                const d = new Date(c.birthday);
                return d.getMonth() === now.getMonth();
            }).length);
            const cats = new Set(all.map(c => c.category).filter(Boolean));
            el('contacts-category-count', cats.size);
        }
    };

    /* ═══════════════════════════════════════════════════════════════
       WISHLIST MODULE
       ═══════════════════════════════════════════════════════════════ */
    const WishlistModule = new BaseModule('wishlist');

    const WishlistUI = {
        render(items) {
            const grid = Utils.$('#wishlist-grid');
            if (!grid) return;
            if (!items.length) {
                grid.innerHTML = `
                    <div class="empty-state">
                        <div class="empty-state-icon">💚</div>
                        <h3 class="empty-state-title">No wishlist items</h3>
                        <p class="empty-state-desc">Add items you want to buy or save for later.</p>
                        <button class="btn btn-primary" onclick="window.NexusApp.openWishlistForm()">Add First Item</button>
                    </div>`;
                return;
            }
            grid.innerHTML = items.map(item => {
                const sym = Utils.getCurrencySymbol(item.currency);
                const progress = item.price && item.budget ? Math.min(100, Math.round((item.budget / item.price) * 100)) : 0;
                return `
                    <div class="card" data-id="${item.id}" data-module="wishlist">
                        <div class="card-header-row">
                            <span class="card-icon">💚</span>
                            <span class="card-status-badge ${item.status}">${Utils.capitalize(item.status || 'want')}</span>
                        </div>
                        <div class="card-title">${Utils.escapeHtml(item.title)}</div>
                        <div class="card-meta">
                            <span class="card-badge" data-cat="${item.category}">${Utils.capitalize(item.category || 'other')}</span>
                            <span class="card-badge" data-cat="${item.priority}">${Utils.capitalize(item.priority || 'medium')}</span>
                            ${item.mustHave ? '<span class="card-tag">🔥 Must Have</span>' : ''}
                            ${item.giftIdea ? '<span class="card-tag">🎁 Gift</span>' : ''}
                        </div>
                        ${item.price ? `
                            <div class="card-price">
                                <span class="wishlist-currency-symbol">${sym}</span>${parseFloat(item.price).toLocaleString()}
                                <span class="card-price-currency">${item.currency || 'USD'}</span>
                            </div>
                        ` : ''}
                        ${item.price && item.budget ? `
                            <div class="wishlist-savings-progress">
                                <div class="wishlist-savings-info">
                                    <span>Saved: ${sym}${parseFloat(item.budget).toLocaleString()}</span>
                                    <span>${progress}%</span>
                                </div>
                                <div class="card-progress-bar">
                                    <div class="card-progress-fill" style="width:${progress}%;background:${progress >= 100 ? 'var(--success)' : 'var(--accent)'}"></div>
                                </div>
                            </div>
                        ` : ''}
                        ${item.notes ? `<div class="card-description">${Utils.escapeHtml(Utils.truncate(item.notes, 80))}</div>` : ''}
                        ${item.link ? `<a class="card-link" href="${Utils.escapeHtml(item.link)}" target="_blank" rel="noopener">🔗 ${Utils.getDomainFromUrl(item.link)}</a>` : ''}
                        ${item.tags ? `<div class="card-tags">${item.tags.split(',').map(t => `<span class="card-tag">${Utils.escapeHtml(t.trim())}</span>`).join('')}</div>` : ''}
                        <div class="card-footer">
                            <span class="card-date">${item.deadline ? `Due: ${Utils.formatDate(item.deadline)}` : Utils.formatDateRelative(item.createdAt)}</span>
                            <div class="card-actions">
                                <button class="card-action-btn" onclick="window.NexusApp.openWishlistForm('${item.id}')">Edit</button>
                                <button class="card-action-btn danger" onclick="window.NexusApp.deleteItem('wishlist','${item.id}')">Delete</button>
                            </div>
                        </div>
                    </div>`;
            }).join('');
        },
        refresh() {
            WishlistModule.load();
            const search = Utils.$('#wishlist-search')?.value || '';
            const category = Utils.$('#wishlist-category-filter')?.value || 'all';
            const priority = Utils.$('#wishlist-priority-filter')?.value || 'all';
            const status = Utils.$('#wishlist-status-filter')?.value || 'all';
            const sortBy = Utils.$('#wishlist-sort-filter')?.value || 'recent';
            let items = WishlistModule.filter(search, {
                category: category !== 'all' ? category : undefined,
                priority: priority !== 'all' ? priority : undefined,
                status: status !== 'all' ? status : undefined
            });
            items = WishlistModule.sort(items, sortBy);
            this.render(items);
            const countEl = Utils.$('#wishlist-filter-count');
            if (countEl) countEl.textContent = items.length;
            this.updateStats();
            App.updateBadge('wishlist', WishlistModule.getCount());
        },
        updateStats() {
            const all = WishlistModule.items;
            const el = (id, val) => { const e = Utils.$(`#${id}`); if (e) e.textContent = val; };
            el('wishlist-total-count', all.length);
            el('wishlist-high-priority-count', all.filter(i => i.priority === 'high' || i.priority === 'dream').length);
            const totalCost = all.reduce((s, i) => s + (parseFloat(i.price) || 0), 0);
            el('wishlist-total-budget', totalCost.toLocaleString());
            el('wishlist-purchased-count', all.filter(i => i.status === 'purchased').length);
        }
    };

    /* ═══════════════════════════════════════════════════════════════
       LINKS MODULE
       ═══════════════════════════════════════════════════════════════ */
    const LinksModule = new BaseModule('links');

    const LinksUI = {
        render(items) {
            const grid = Utils.$('#links-grid');
            if (!grid) return;
            if (!items.length) {
                grid.innerHTML = `
                    <div class="empty-state">
                        <div class="empty-state-icon">🔗</div>
                        <h3 class="empty-state-title">No links saved</h3>
                        <p class="empty-state-desc">Start bookmarking important websites.</p>
                        <button class="btn btn-primary" onclick="window.NexusApp.openLinkForm()">Add Link</button>
                    </div>`;
                return;
            }
            grid.innerHTML = items.map(item => `
                <div class="card" data-id="${item.id}" data-module="links">
                    <div class="card-header-row">
                        <span class="card-icon">🔗</span>
                        <span class="card-badge" data-cat="${item.category}">${Utils.capitalize(item.category || 'other')}</span>
                    </div>
                    <div class="card-title">${Utils.escapeHtml(item.title)}</div>
                    <a class="card-link" href="${Utils.escapeHtml(item.url)}" target="_blank" rel="noopener">${Utils.getDomainFromUrl(item.url)}</a>
                    ${item.notes ? `<div class="card-description">${Utils.escapeHtml(Utils.truncate(item.notes, 80))}</div>` : ''}
                    ${item.tags ? `<div class="card-tags">${item.tags.split(',').map(t => `<span class="card-tag">${Utils.escapeHtml(t.trim())}</span>`).join('')}</div>` : ''}
                    <div class="card-footer">
                        <span class="card-date">${Utils.formatDateRelative(item.createdAt)}</span>
                        <div class="card-actions">
                            <button class="card-action-btn" onclick="window.open('${Utils.escapeHtml(item.url)}','_blank')">Open</button>
                            <button class="card-action-btn" onclick="window.NexusApp.openLinkForm('${item.id}')">Edit</button>
                            <button class="card-action-btn danger" onclick="window.NexusApp.deleteItem('links','${item.id}')">Delete</button>
                        </div>
                    </div>
                </div>
            `).join('');
        },
        refresh() {
            LinksModule.load();
            const search = Utils.$('#links-search')?.value || '';
            const category = Utils.$('#links-category-filter')?.value || 'all';
            const sortBy = Utils.$('#links-sort-filter')?.value || 'recent';
            let items = LinksModule.filter(search, { category: category !== 'all' ? category : undefined });
            items = LinksModule.sort(items, sortBy);
            this.render(items);
            const countEl = Utils.$('#links-filter-count');
            if (countEl) countEl.textContent = items.length;
            App.updateBadge('links', LinksModule.getCount());
        }
    };

    /* ═══════════════════════════════════════════════════════════════
       PASSWORDS MODULE
       ═══════════════════════════════════════════════════════════════ */
    const PasswordsModule = new BaseModule('passwords');

    const PasswordsUI = {
        render(items) {
            const grid = Utils.$('#passwords-grid');
            if (!grid) return;
            if (!items.length) {
                grid.innerHTML = `
                    <div class="empty-state">
                        <div class="empty-state-icon">🔐</div>
                        <h3 class="empty-state-title">No credentials saved</h3>
                        <p class="empty-state-desc">Securely store your passwords.</p>
                        <button class="btn btn-primary" onclick="window.NexusApp.openPasswordForm()">Add Credential</button>
                    </div>`;
                return;
            }
            grid.innerHTML = items.map(item => {
                const strength = Utils.passwordStrength(item.password);
                return `
                    <div class="card" data-id="${item.id}" data-module="passwords">
                        <div class="card-header-row">
                            <span class="card-icon">🔐</span>
                            <span class="card-badge" data-cat="${item.category}">${Utils.capitalize(item.category || 'other')}</span>
                        </div>
                        <div class="card-title">${Utils.escapeHtml(item.title)}</div>
                        ${item.username ? `<div class="card-description">👤 ${Utils.escapeHtml(item.username)}</div>` : ''}
                        <div class="card-password-masked">••••••••••</div>
                        <div class="card-password-strength">
                            <div class="strength-indicator">
                                ${[1, 2, 3, 4, 5].map(i => `<div class="strength-bar ${i <= strength.score ? (strength.class === 'weak' ? 'weak' : strength.class === 'medium' ? 'medium' : 'filled') : ''}"></div>`).join('')}
                            </div>
                            <span class="card-tag">${strength.label}</span>
                        </div>
                        <div class="card-footer">
                            <span class="card-date">${Utils.formatDateRelative(item.createdAt)}</span>
                            <div class="card-actions">
                                <button class="card-action-btn" onclick="window.NexusApp.copyPassword('${item.id}')">Copy</button>
                                <button class="card-action-btn" onclick="window.NexusApp.openPasswordForm('${item.id}')">Edit</button>
                                <button class="card-action-btn danger" onclick="window.NexusApp.deleteItem('passwords','${item.id}')">Delete</button>
                            </div>
                        </div>
                    </div>`;
            }).join('');
        },
        refresh() {
            PasswordsModule.load();
            const search = Utils.$('#passwords-search')?.value || '';
            const category = Utils.$('#passwords-category-filter')?.value || 'all';
            const sortBy = Utils.$('#passwords-sort-filter')?.value || 'recent';
            let items = PasswordsModule.filter(search, { category: category !== 'all' ? category : undefined });
            items = PasswordsModule.sort(items, sortBy);
            this.render(items);
            const countEl = Utils.$('#passwords-filter-count');
            if (countEl) countEl.textContent = items.length;
            App.updateBadge('passwords', PasswordsModule.getCount());
        }
    };

    /* ═══════════════════════════════════════════════════════════════
       MODULE MAP
       ═══════════════════════════════════════════════════════════════ */
    const ModuleMap = {
        notes: { module: NotesModule, ui: NotesUI },
        watchlist: { module: WatchlistModule, ui: WatchlistUI },
        music: { module: MusicModule, ui: MusicUI },
        birthdays: { module: BirthdaysModule, ui: BirthdaysUI },
        contacts: { module: ContactsModule, ui: ContactsUI },
        wishlist: { module: WishlistModule, ui: WishlistUI },
        links: { module: LinksModule, ui: LinksUI },
        passwords: { module: PasswordsModule, ui: PasswordsUI }
    };

    /* ═══════════════════════════════════════════════════════════════
       GLOBAL SEARCH
       ═══════════════════════════════════════════════════════════════ */
    const GlobalSearch = {
        overlay: null,
        input: null,
        activeFilter: 'all',
        init() {
            this.overlay = Utils.$('#search-overlay');
            this.input = Utils.$('#global-search-input');
            Utils.$('#topbar-search-btn')?.addEventListener('click', () => this.open());
            Utils.$('#sidebar-search-trigger')?.addEventListener('click', () => this.open());
            Utils.$('#search-close-btn')?.addEventListener('click', () => this.close());
            Utils.$('#search-backdrop')?.addEventListener('click', () => this.close());
            if (this.input) {
                this.input.addEventListener('input', Utils.debounce(() => this.search(), CONFIG.SEARCH_DEBOUNCE));
            }
            Utils.$$('.search-filter-chips .chip').forEach(chip => {
                chip.addEventListener('click', () => {
                    Utils.$$('.search-filter-chips .chip').forEach(c => c.classList.remove('active'));
                    chip.classList.add('active');
                    this.activeFilter = chip.dataset.searchFilter || chip.textContent.toLowerCase();
                    this.search();
                });
            });
        },
        open() {
            if (this.overlay) this.overlay.classList.remove('hidden');
            if (this.input) setTimeout(() => this.input.focus(), 100);
        },
        close() {
            if (this.overlay) this.overlay.classList.add('hidden');
            if (this.input) this.input.value = '';
            const sr = Utils.$('#search-results');
            if (sr) {
                sr.innerHTML = `
                    <div class="search-placeholder">
                        <svg width="40" height="40" viewBox="0 0 24 24" fill="none"
                             stroke="currentColor" stroke-width="1.5" opacity="0.3">
                            <circle cx="11" cy="11" r="8"></circle>
                            <line x1="21" y1="21" x2="16.65" y2="16.65"></line>
                        </svg>
                        <p>Type to search across all modules</p>
                    </div>`;
            }
        },
        search() {
            const query = this.input ? this.input.value.trim().toLowerCase() : '';
            if (!query) {
                this.close();
                this.open();
                return;
            }
            let results = [];
            const moduleIcons = {
                notes: '📝', watchlist: '🎬', music: '🎵', birthdays: '🎂',
                contacts: '👤', wishlist: '💚', links: '🔗', passwords: '🔐'
            };
            Object.entries(ModuleMap).forEach(([name, { module }]) => {
                if (this.activeFilter !== 'all' && this.activeFilter !== name) return;
                module.load();
                module.items.forEach(item => {
                    const searchStr = Object.values(item)
                        .filter(v => typeof v === 'string')
                        .join(' ')
                        .toLowerCase();
                    if (searchStr.includes(query)) {
                        results.push({
                            ...item,
                            _module: name,
                            _icon: moduleIcons[name] || '📌',
                            _title: item.title || item.name || 'Untitled'
                        });
                    }
                });
            });
            this.renderResults(results);
        },
        renderResults(results) {
            const container = Utils.$('#search-results');
            const countEl = Utils.$('#search-result-count');
            if (countEl) countEl.textContent = `${results.length} result${results.length !== 1 ? 's' : ''}`;
            if (!results.length) {
                if (container) container.innerHTML = `
                    <div class="search-placeholder">
                        <p>No results found</p>
                    </div>`;
                return;
            }
            if (container) {
                container.innerHTML = results.slice(0, 30).map(r => `
                    <div class="search-result-item" data-module="${r._module}" data-id="${r.id}">
                        <span class="search-result-icon">${r._icon}</span>
                        <div class="search-result-info">
                            <div class="search-result-title">${Utils.escapeHtml(r._title)}</div>
                            <div class="search-result-module">${Utils.capitalize(r._module)}</div>
                        </div>
                    </div>
                `).join('');
                container.querySelectorAll('.search-result-item').forEach(el => {
                    el.addEventListener('click', () => {
                        const mod = el.dataset.module;
                        this.close();
                        App.navigateTo(mod);
                    });
                });
            }
        }
    };

    /* ═══════════════════════════════════════════════════════════════
       DASHBOARD RENDERER
       ═══════════════════════════════════════════════════════════════ */
    const Dashboard = {
        render(container) {
            // Build upcoming birthdays
            BirthdaysModule.load();
            const upcoming = [...BirthdaysModule.items]
                .sort((a, b) => Utils.getDaysUntilBirthday(a.date) - Utils.getDaysUntilBirthday(b.date))
                .slice(0, 5);

            const upcomingHtml = upcoming.length ? upcoming.map(b => {
                const days = Utils.getDaysUntilBirthday(b.date);
                return `
                    <div class="activity-item">
                        <div class="activity-icon">🎂</div>
                        <div class="activity-info">
                            <div class="activity-title">${Utils.escapeHtml(b.name)}</div>
                            <div class="activity-desc">${Utils.formatDate(b.date)}</div>
                        </div>
                        <div class="activity-time">${days === 0 ? '🎉 Today!' : days + 'd'}</div>
                    </div>`;
            }).join('') : '<div class="activity-item"><div class="activity-info"><div class="activity-desc">No birthdays saved yet</div></div></div>';

            // Build recent watchlist
            WatchlistModule.load();
            const recentWatch = [...WatchlistModule.items]
                .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt))
                .slice(0, 3);

            const recentWatchHtml = recentWatch.length ? recentWatch.map(w => `
                <div class="activity-item">
                    <div class="activity-icon">🎬</div>
                    <div class="activity-info">
                        <div class="activity-title">${Utils.escapeHtml(w.title)}</div>
                        <div class="activity-desc">${Utils.capitalize(w.status || 'planned')} · ${Utils.capitalize(w.type || 'movie')}</div>
                    </div>
                    <div class="activity-time">${Utils.formatDateRelative(w.createdAt)}</div>
                </div>
            `).join('') : '';

            container.innerHTML = `
                <div class="dashboard-section">
                    <!-- Dashboard Header -->
                    <div class="section-header" style="margin-bottom: 24px;">
                        <div>
                            <h1 class="section-title" style="font-size: 1.8rem; margin: 0;">Welcome to NEXUS</h1>
                            <p class="section-subtitle" style="margin-top: 4px; opacity: 0.7;">Your personal life manager — everything in one place.</p>
                        </div>
                        <div style="display: flex; gap: 8px;">
                            <button class="btn btn-primary" id="dashboard-new-entry-btn">
                                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><line x1="12" y1="5" x2="12" y2="19"></line><line x1="5" y1="12" x2="19" y2="12"></line></svg>
                                New Entry
                            </button>
                            <button class="btn btn-ghost" id="dashboard-refresh-btn">
                                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="23 4 23 10 17 10"></polyline><path d="M20.49 15a9 9 0 1 1-2.12-9.36L23 10"></path></svg>
                                Refresh
                            </button>
                        </div>
                    </div>

                    <!-- Stats Grid -->
                    <div class="stats-grid" style="display: grid; grid-template-columns: repeat(auto-fit, minmax(200px, 1fr)); gap: 16px; margin-bottom: 32px;">
                        <div class="stat-card" style="background: var(--surface); border: 1px solid var(--border); border-radius: 12px; padding: 20px; cursor: pointer;" onclick="window.NexusApp.navigateTo('notes')">
                            <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 8px;">
                                <span style="font-size: 1.5rem;">📝</span>
                                <span class="card-badge">Notes</span>
                            </div>
                            <div style="font-size: 2rem; font-weight: 700; color: var(--text-primary);" id="stat-notes">0</div>
                            <div style="font-size: 0.85rem; opacity: 0.6;">Total notes</div>
                        </div>
                        <div class="stat-card" style="background: var(--surface); border: 1px solid var(--border); border-radius: 12px; padding: 20px; cursor: pointer;" onclick="window.NexusApp.navigateTo('watchlist')">
                            <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 8px;">
                                <span style="font-size: 1.5rem;">🎬</span>
                                <span class="card-badge">Watchlist</span>
                            </div>
                            <div style="font-size: 2rem; font-weight: 700; color: var(--text-primary);" id="stat-watchlist">0</div>
                            <div style="font-size: 0.85rem; opacity: 0.6;">Titles tracked</div>
                        </div>
                        <div class="stat-card" style="background: var(--surface); border: 1px solid var(--border); border-radius: 12px; padding: 20px; cursor: pointer;" onclick="window.NexusApp.navigateTo('contacts')">
                            <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 8px;">
                                <span style="font-size: 1.5rem;">👥</span>
                                <span class="card-badge">Contacts</span>
                            </div>
                            <div style="font-size: 2rem; font-weight: 700; color: var(--text-primary);" id="stat-contacts">0</div>
                            <div style="font-size: 0.85rem; opacity: 0.6;">People saved</div>
                        </div>
                        <div class="stat-card" style="background: var(--surface); border: 1px solid var(--border); border-radius: 12px; padding: 20px; cursor: pointer;" onclick="window.NexusApp.navigateTo('wishlist')">
                            <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 8px;">
                                <span style="font-size: 1.5rem;">💚</span>
                                <span class="card-badge">Wishlist</span>
                            </div>
                            <div style="font-size: 2rem; font-weight: 700; color: var(--text-primary);" id="stat-wishlist">0</div>
                            <div style="font-size: 0.85rem; opacity: 0.6;">Items wanted</div>
                        </div>
                        <div class="stat-card" style="background: var(--surface); border: 1px solid var(--border); border-radius: 12px; padding: 20px; cursor: pointer;" onclick="window.NexusApp.navigateTo('music')">
                            <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 8px;">
                                <span style="font-size: 1.5rem;">🎵</span>
                                <span class="card-badge">Music</span>
                            </div>
                            <div style="font-size: 2rem; font-weight: 700; color: var(--text-primary);" id="stat-music">0</div>
                            <div style="font-size: 0.85rem; opacity: 0.6;">Tracks saved</div>
                        </div>
                        <div class="stat-card" style="background: var(--surface); border: 1px solid var(--border); border-radius: 12px; padding: 20px; cursor: pointer;" onclick="window.NexusApp.navigateTo('birthdays')">
                            <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 8px;">
                                <span style="font-size: 1.5rem;">🎂</span>
                                <span class="card-badge">Birthdays</span>
                            </div>
                            <div style="font-size: 2rem; font-weight: 700; color: var(--text-primary);" id="stat-birthdays">0</div>
                            <div style="font-size: 0.85rem; opacity: 0.6;">Dates tracked</div>
                        </div>
                        <div class="stat-card" style="background: var(--surface); border: 1px solid var(--border); border-radius: 12px; padding: 20px; cursor: pointer;" onclick="window.NexusApp.navigateTo('links')">
                            <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 8px;">
                                <span style="font-size: 1.5rem;">🔗</span>
                                <span class="card-badge">Links</span>
                            </div>
                            <div style="font-size: 2rem; font-weight: 700; color: var(--text-primary);" id="stat-links">0</div>
                            <div style="font-size: 0.85rem; opacity: 0.6;">Bookmarks</div>
                        </div>
                        <div class="stat-card" style="background: var(--surface); border: 1px solid var(--border); border-radius: 12px; padding: 20px; cursor: pointer;" onclick="window.NexusApp.navigateTo('passwords')">
                            <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 8px;">
                                <span style="font-size: 1.5rem;">🔐</span>
                                <span class="card-badge">Passwords</span>
                            </div>
                            <div style="font-size: 2rem; font-weight: 700; color: var(--text-primary);" id="stat-passwords">0</div>
                            <div style="font-size: 0.85rem; opacity: 0.6;">Credentials</div>
                        </div>
                    </div>

                    <!-- Two-column layout -->
                    <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 24px;">
                        <!-- Recent Activity -->
                        <div style="background: var(--surface); border: 1px solid var(--border); border-radius: 12px; padding: 20px;">
                            <h3 style="margin: 0 0 16px 0; font-size: 1.1rem; color: var(--text-primary);">⚡ Recent Activity</h3>
                            <div id="recent-activity-list" style="display: flex; flex-direction: column; gap: 8px;"></div>
                        </div>

                        <!-- Upcoming Birthdays -->
                        <div style="background: var(--surface); border: 1px solid var(--border); border-radius: 12px; padding: 20px;">
                            <h3 style="margin: 0 0 16px 0; font-size: 1.1rem; color: var(--text-primary);">🎂 Upcoming Birthdays</h3>
                            <div style="display: flex; flex-direction: column; gap: 8px;">
                                ${upcomingHtml}
                            </div>
                        </div>
                    </div>

                    ${recentWatchHtml ? `
                    <!-- Recent Watchlist -->
                    <div style="background: var(--surface); border: 1px solid var(--border); border-radius: 12px; padding: 20px; margin-top: 24px;">
                        <h3 style="margin: 0 0 16px 0; font-size: 1.1rem; color: var(--text-primary);">🎬 Recent Watchlist</h3>
                        <div style="display: flex; flex-direction: column; gap: 8px;">
                            ${recentWatchHtml}
                        </div>
                    </div>
                    ` : ''}

                    <!-- Quick Actions -->
                    <div style="background: var(--surface); border: 1px solid var(--border); border-radius: 12px; padding: 20px; margin-top: 24px;">
                        <h3 style="margin: 0 0 16px 0; font-size: 1.1rem; color: var(--text-primary);">🚀 Quick Actions</h3>
                        <div style="display: flex; flex-wrap: wrap; gap: 8px;">
                            <button class="btn btn-ghost" onclick="window.NexusApp.openNoteForm()">📝 New Note</button>
                            <button class="btn btn-ghost" onclick="window.NexusApp.openWatchlistForm()">🎬 Add Title</button>
                            <button class="btn btn-ghost" onclick="window.NexusApp.openMusicForm()">🎵 Add Music</button>
                            <button class="btn btn-ghost" onclick="window.NexusApp.openBirthdayForm()">🎂 Add Birthday</button>
                            <button class="btn btn-ghost" onclick="window.NexusApp.openContactForm()">👤 Add Contact</button>
                            <button class="btn btn-ghost" onclick="window.NexusApp.openWishlistForm()">💚 Add Wish</button>
                            <button class="btn btn-ghost" onclick="window.NexusApp.openLinkForm()">🔗 Save Link</button>
                            <button class="btn btn-ghost" onclick="window.NexusApp.openPasswordForm()">🔐 Add Password</button>
                        </div>
                    </div>
                </div>
            `;

            // Wire up header buttons
            Utils.$('#dashboard-new-entry-btn')?.addEventListener('click', () => App.openQuickAdd());
            Utils.$('#dashboard-refresh-btn')?.addEventListener('click', () => App.refreshDashboard());
        }
    };

    /* ═══════════════════════════════════════════════════════════════
       MAIN APPLICATION CONTROLLER
       ═══════════════════════════════════════════════════════════════ */
    const App = {
        currentSection: 'dashboard',
        isLocked: true,
        settings: {},
        _autoLockTimer: null,

        /* ——— INITIALIZATION ——— */
        init() {
            this.settings = Storage.get('settings', {
                theme: 'dark',
                animations: true,
                autoLock: false,
                securityHints: true
            });
            Toast.init();
            Confirm.init();
            Modal.init();
            Notifications.init();
            CustomCategories.init();
            Activity.init();
            this.applyTheme(this.settings.theme || 'dark');
            this.startPreloader();
        },

        /* ——— PRELOADER ——— */
        startPreloader() {
            const preloader = Utils.$('#preloader');
            if (!preloader) {
                this.showLockScreen();
                return;
            }
            setTimeout(() => {
                preloader.classList.add('fade-out');
                setTimeout(() => {
                    preloader.classList.add('hidden');
                    this.showLockScreen();
                }, 600);
            }, CONFIG.PRELOADER_DURATION);
        },

        /* ——— LOCK SCREEN ——— */
        showLockScreen() {
            const lockScreen = Utils.$('#lock-screen');
            if (!lockScreen) {
                // No lock screen in HTML, go directly to app
                this.unlock();
                return;
            }
            lockScreen.classList.remove('hidden');
            const hasPassword = Storage.get('password_hash', null);
            if (hasPassword) {
                Utils.$('#lock-subtitle').textContent = 'Enter your master password to unlock';
                Utils.$('#lock-btn-text').textContent = 'Unlock';
                const cg = Utils.$('#lock-confirm-group');
                if (cg) cg.classList.add('hidden');
            } else {
                Utils.$('#lock-subtitle').textContent = 'Create a master password to get started';
                Utils.$('#lock-btn-text').textContent = 'Create & Enter';
                const cg = Utils.$('#lock-confirm-group');
                if (cg) cg.classList.remove('hidden');
            }
            Utils.$('#lock-submit-btn')?.addEventListener('click', () => this.handleLockSubmit());
            Utils.$('#lock-password')?.addEventListener('keydown', (e) => {
                if (e.key === 'Enter') this.handleLockSubmit();
            });
            Utils.$('#lock-confirm')?.addEventListener('keydown', (e) => {
                if (e.key === 'Enter') this.handleLockSubmit();
            });
            Utils.$('#lock-eye-btn')?.addEventListener('click', () => {
                const inp = Utils.$('#lock-password');
                if (inp) inp.type = inp.type === 'password' ? 'text' : 'password';
            });
        },

        handleLockSubmit() {
            const pw = Utils.$('#lock-password')?.value || '';
            const errorEl = Utils.$('#lock-error');
            const hasPassword = Storage.get('password_hash', null);

            if (!hasPassword) {
                const confirm = Utils.$('#lock-confirm')?.value || '';
                if (pw.length < CONFIG.PASSWORD_MIN_LENGTH) {
                    if (errorEl) errorEl.textContent = `Password must be at least ${CONFIG.PASSWORD_MIN_LENGTH} characters`;
                    return;
                }
                if (pw !== confirm) {
                    if (errorEl) errorEl.textContent = 'Passwords do not match';
                    return;
                }
                const hash = Crypto.hashPassword(pw);
                Storage.set('password_hash', hash);
                Storage.setMasterKey(pw);
                Toast.success('Welcome to NEXUS', 'Your vault is ready!');
                this.unlock();
            } else {
                const storedHash = Storage.get('password_hash');
                const inputHash = Crypto.hashPassword(pw);
                if (inputHash === storedHash) {
                    Storage.setMasterKey(pw);
                    this.unlock();
                } else {
                    if (errorEl) errorEl.textContent = 'Incorrect password';
                    const pwInput = Utils.$('#lock-password');
                    if (pwInput) pwInput.value = '';
                    const lockBox = Utils.$('.lock-box');
                    if (lockBox) {
                        lockBox.style.animation = 'shake 0.5s ease';
                        setTimeout(() => lockBox.style.animation = '', 500);
                    }
                }
            }
        },

        unlock() {
            this.isLocked = false;
            const ls = Utils.$('#lock-screen');
            if (ls) ls.classList.add('hidden');
            const shell = Utils.$('#app-shell');
            if (shell) shell.classList.remove('hidden');
            this.initApp();
        },

        lock() {
            this.isLocked = true;
            const shell = Utils.$('#app-shell');
            if (shell) shell.classList.add('hidden');
            const pwInput = Utils.$('#lock-password');
            if (pwInput) pwInput.value = '';
            const errorEl = Utils.$('#lock-error');
            if (errorEl) errorEl.textContent = '';
            const ls = Utils.$('#lock-screen');
            if (ls) {
                ls.classList.remove('hidden');
                Utils.$('#lock-subtitle').textContent = 'Enter your master password to unlock';
                Utils.$('#lock-btn-text').textContent = 'Unlock';
                const cg = Utils.$('#lock-confirm-group');
                if (cg) cg.classList.add('hidden');
            }
        },

        /* ——— APP INITIALIZATION ——— */
        initApp() {
            this.setupSidebar();
            this.setupTopbar();
            this.setupKeyboardShortcuts();
            this.setupScrollTop();
            this.setupAutoLock();
            GlobalSearch.init();
            this.loadAllModules();
            this.navigateTo('dashboard');
            this.updateAllBadges();
        },

        /* ——— SIDEBAR ——— */
        setupSidebar() {
            Utils.$('#sidebar-toggle')?.addEventListener('click', () => {
                Utils.$('#sidebar')?.classList.toggle('collapsed');
            });
            Utils.$('#mobile-menu-btn')?.addEventListener('click', () => {
                Utils.$('#sidebar')?.classList.toggle('mobile-open');
                Utils.$('#mobile-overlay')?.classList.toggle('hidden');
            });
            Utils.$('#mobile-overlay')?.addEventListener('click', () => {
                Utils.$('#sidebar')?.classList.remove('mobile-open');
                Utils.$('#mobile-overlay')?.classList.add('hidden');
            });
            Utils.$$('.nav-item[data-section]').forEach(item => {
                item.addEventListener('click', () => {
                    const section = item.dataset.section;
                    this.navigateTo(section);
                    Utils.$('#sidebar')?.classList.remove('mobile-open');
                    Utils.$('#mobile-overlay')?.classList.add('hidden');
                });
            });
        },

        /* ——— TOPBAR ——— */
        setupTopbar() {
            Utils.$('#topbar-theme-btn')?.addEventListener('click', () => {
                const newTheme = this.settings.theme === 'dark' ? 'light' : 'dark';
                this.applyTheme(newTheme);
                this.settings.theme = newTheme;
                Storage.set('settings', this.settings);
            });
            Utils.$('#quick-add-btn')?.addEventListener('click', () => this.openQuickAdd());
        },

        /* ——— NAVIGATION ——— */
        navigateTo(section) {
            this.currentSection = section;
            Utils.$$('.nav-item').forEach(n => n.classList.remove('active'));
            const activeNav = Utils.$(`.nav-item[data-section="${section}"]`);
            if (activeNav) activeNav.classList.add('active');
            const breadcrumb = Utils.$('#breadcrumb-current');
            if (breadcrumb) breadcrumb.textContent = Utils.capitalize(section);
            const container = Utils.$('#content-container');
            if (!container) return;

            if (section === 'dashboard') {
                // Try template first, then generate dynamically
                const template = Utils.$('#dashboard-section-template');
                if (template) {
                    container.innerHTML = '';
                    container.appendChild(template.content.cloneNode(true));
                } else {
                    // Generate dashboard dynamically
                    Dashboard.render(container);
                }
                this.refreshDashboard();
                return;
            }

            if (section === 'settings') {
                this.renderSection('settings');
                this.setupSettings();
                return;
            }

            this.renderSection(section);
            this.setupModuleFilters(section);
            this.refreshModule(section);
        },

        renderSection(section) {
            const container = Utils.$('#content-container');
            if (!container) return;
            const template = Utils.$(`#${section}-section-template`);
            if (!template) {
                container.innerHTML = `<div class="empty-state"><h3>Module not found</h3></div>`;
                return;
            }
            container.innerHTML = '';
            container.appendChild(template.content.cloneNode(true));
            this.injectCustomCategories(section);
            this.setupSectionButtons(section);
        },

        injectCustomCategories(section) {
            const mappings = {
                notes: ['notes'],
                watchlist: ['watchlist-type', 'watchlist-genre'],
                music: ['music'],
                birthdays: ['birthdays'],
                contacts: ['contacts'],
                wishlist: ['wishlist'],
                links: ['links'],
                passwords: ['passwords']
            };
            const modules = mappings[section] || [];
            modules.forEach(mod => CustomCategories.injectIntoAllSelects(mod));
            this.setupCustomFilterButtons(section);
        },

        setupCustomFilterButtons(section) {
            const selects = Utils.$('#content-container')?.querySelectorAll('select[data-custom-input]') || [];
            selects.forEach(select => {
                select.addEventListener('change', () => {
                    const customInputId = select.getAttribute('data-custom-input');
                    const groupId = `${customInputId}-group`;
                    const group = Utils.$(`#${groupId}`);
                    if (group) {
                        if (select.value === 'custom') {
                            group.classList.remove('hidden');
                        } else {
                            group.classList.add('hidden');
                            this.refreshModule(section);
                        }
                    }
                });
            });
            Utils.$$('.custom-category-add-btn').forEach(btn => {
                btn.addEventListener('click', () => {
                    const mod = btn.dataset.module;
                    const targetSelectId = btn.dataset.targetSelect;
                    const groupId = btn.closest('.custom-filter-group')?.id;
                    const input = btn.previousElementSibling || btn.closest('.custom-filter-group')?.querySelector('input');
                    if (input && input.value.trim()) {
                        const added = CustomCategories.add(mod, input.value.trim());
                        if (added) {
                            Toast.success('Category Added', `"${input.value.trim()}" added to ${mod}`);
                            const select = Utils.$(`#${targetSelectId}`);
                            if (select) {
                                CustomCategories.injectIntoSelect(select, mod);
                                select.value = Utils.slugify(input.value.trim());
                            }
                            input.value = '';
                            if (groupId) Utils.$(`#${groupId}`)?.classList.add('hidden');
                            this.refreshModule(section);
                        } else {
                            Toast.warning('Already Exists', 'This category already exists');
                        }
                    }
                });
            });
            Utils.$$('.custom-category-cancel-btn').forEach(btn => {
                btn.addEventListener('click', () => {
                    const groupId = btn.dataset.group;
                    if (groupId) Utils.$(`#${groupId}`)?.classList.add('hidden');
                    const select = Utils.$(`#${groupId?.replace('-group', '')}`)?.closest('.filters-bar')?.querySelector('select');
                    if (select) select.value = 'all';
                });
            });
        },

        setupSectionButtons(section) {
            const btnMap = {
                notes: { '#add-note-btn': () => this.openNoteForm() },
                watchlist: {
                    '#add-watch-item-btn': () => this.openWatchlistForm(),
                    '#watchlist-pick-random-btn': () => this.randomPick('watchlist')
                },
                music: {
                    '#add-music-btn': () => this.openMusicForm(),
                    '#music-random-pick-btn': () => this.randomPick('music')
                },
                birthdays: { '#add-birthday-btn': () => this.openBirthdayForm() },
                contacts: { '#add-contact-btn': () => this.openContactForm() },
                wishlist: {
                    '#add-wishlist-btn': () => this.openWishlistForm(),
                    '#wishlist-random-pick-btn': () => this.randomPick('wishlist')
                },
                links: { '#add-link-btn': () => this.openLinkForm() },
                passwords: {
                    '#add-password-btn': () => this.openPasswordForm(),
                    '#generate-password-btn': () => this.openPasswordGenerator()
                }
            };
            const map = btnMap[section] || {};
            Object.entries(map).forEach(([sel, handler]) => {
                const el = Utils.$(sel);
                if (el) el.addEventListener('click', handler);
            });
        },

        setupModuleFilters(section) {
            const container = Utils.$('#content-container');
            if (!container) return;
            const inputs = container.querySelectorAll('.filter-input, .filter-select');
            inputs.forEach(input => {
                const event = input.tagName === 'SELECT' ? 'change' : 'input';
                input.addEventListener(event, Utils.debounce(() => {
                    if (input.value !== 'custom') {
                        this.refreshModule(section);
                    }
                }, CONFIG.SEARCH_DEBOUNCE));
            });
            container.querySelectorAll('.chip-row .chip').forEach(chip => {
                chip.addEventListener('click', () => {
                    chip.closest('.chip-row').querySelectorAll('.chip').forEach(c => c.classList.remove('active'));
                    chip.classList.add('active');
                    this.refreshModule(section);
                });
            });
        },

        /* ——— REFRESH ——— */
        refreshModule(section) {
            const entry = ModuleMap[section];
            if (entry) {
                entry.module.load();
                entry.ui.refresh();
            }
        },

        refreshDashboard() {
            Object.values(ModuleMap).forEach(({ module }) => module.load());
            const el = (id, val) => { const e = Utils.$(`#${id}`); if (e) e.textContent = val; };
            el('stat-notes', NotesModule.getCount());
            el('stat-watchlist', WatchlistModule.getCount());
            el('stat-music', MusicModule.getCount());
            el('stat-birthdays', BirthdaysModule.getCount());
            el('stat-contacts', ContactsModule.getCount());
            el('stat-wishlist', WishlistModule.getCount());
            el('stat-links', LinksModule.getCount());
            el('stat-passwords', PasswordsModule.getCount());
            Activity.render();
        },

        loadAllModules() {
            Object.values(ModuleMap).forEach(({ module }) => module.load());
        },

        /* ——— BADGES ——— */
        updateBadge(module, count) {
            const badge = Utils.$(`#badge-${module}`);
            if (badge) badge.textContent = count > 0 ? count : '';
        },

        updateAllBadges() {
            Object.entries(ModuleMap).forEach(([name, { module }]) => {
                this.updateBadge(name, module.getCount());
            });
        },

        /* ——— THEME ——— */
        applyTheme(theme) {
            document.documentElement.setAttribute('data-theme', theme);
            this.settings.theme = theme;
            const toggle = Utils.$('#settings-theme-toggle');
            if (toggle) toggle.checked = theme === 'dark';
        },

        /* ——— RANDOM PICK ——— */
        randomPick(moduleName) {
            const entry = ModuleMap[moduleName];
            if (!entry || !entry.module.items.length) {
                Toast.info('No Items', `Add some ${moduleName} items first!`);
                return;
            }
            const items = entry.module.items;
            const pick = items[Math.floor(Math.random() * items.length)];
            const overlay = Utils.$('#picker-overlay');

            if (overlay) {
                const title = Utils.$('#picker-title');
                const subtitle = Utils.$('#picker-subtitle');
                if (title) title.textContent = pick.title || pick.name || 'Random Pick';
                if (subtitle) subtitle.textContent = `From ${Utils.capitalize(moduleName)} · ${Utils.capitalize(pick.category || pick.genre || pick.type || '')}`;
                overlay.classList.remove('hidden');
                overlay.addEventListener('click', function handler(e) {
                    if (e.target === overlay || e.target.classList.contains('picker-close')) {
                        overlay.classList.add('hidden');
                        overlay.removeEventListener('click', handler);
                    }
                });
            } else {
                Modal.open({
                    icon: '🎲',
                    title: 'Random Pick!',
                    subtitle: `From ${Utils.capitalize(moduleName)}`,
                    bodyHtml: `
                        <div style="text-align:center;padding:32px 16px;">
                            <div style="font-size:3rem;margin-bottom:16px;">🎲</div>
                            <h2 style="font-size:1.5rem;margin:0 0 8px 0;color:var(--text-primary);">${Utils.escapeHtml(pick.title || pick.name)}</h2>
                            <p style="opacity:0.7;margin:0;">${Utils.capitalize(pick.category || pick.genre || pick.type || 'item')}</p>
                            ${pick.rating ? `<p style="margin-top:8px;">⭐ ${pick.rating}/10</p>` : ''}
                        </div>
                    `,
                    footerHtml: `
                        <button class="btn btn-ghost" onclick="window.NexusApp.closeModal()">Close</button>
                        <button class="btn btn-primary" onclick="window.NexusApp.randomPick('${moduleName}')">Pick Again</button>
                    `
                });
            }
        },

        /* ——— PASSWORD GENERATOR ——— */
        openPasswordGenerator() {
            Modal.open({
                icon: '🔑',
                title: 'Password Generator',
                subtitle: 'Generate a secure random password',
                bodyHtml: `
                    <div class="form-grid" style="gap:16px;">
                        <div class="form-group">
                            <label class="form-label">Generated Password</label>
                            <div style="display:flex;gap:8px;">
                                <input type="text" class="form-input" id="gen-pw-output" readonly
                                    style="font-family:monospace;font-size:1rem;letter-spacing:1px;">
                                <button class="btn btn-ghost" id="gen-pw-copy-btn" title="Copy">📋</button>
                            </div>
                        </div>
                        <div class="form-group">
                            <label class="form-label">Length: <span id="gen-pw-length-val">20</span></label>
                            <input type="range" id="gen-pw-length" min="8" max="64" value="20" style="width:100%;">
                        </div>
                        <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;">
                            <label style="display:flex;align-items:center;gap:8px;cursor:pointer;">
                                <input type="checkbox" id="gen-pw-upper" checked> Uppercase (A-Z)
                            </label>
                            <label style="display:flex;align-items:center;gap:8px;cursor:pointer;">
                                <input type="checkbox" id="gen-pw-lower" checked> Lowercase (a-z)
                            </label>
                            <label style="display:flex;align-items:center;gap:8px;cursor:pointer;">
                                <input type="checkbox" id="gen-pw-numbers" checked> Numbers (0-9)
                            </label>
                            <label style="display:flex;align-items:center;gap:8px;cursor:pointer;">
                                <input type="checkbox" id="gen-pw-symbols" checked> Symbols (!@#$)
                            </label>
                        </div>
                        <button class="btn btn-primary" id="gen-pw-generate-btn" style="width:100%;">🔄 Generate New</button>
                        <div id="gen-pw-strength-display" style="text-align:center;padding:8px;border-radius:8px;background:var(--surface-hover);"></div>
                    </div>
                `,
                footerHtml: `
                    <button class="btn btn-ghost" onclick="window.NexusApp.closeModal()">Close</button>
                    <button class="btn btn-primary" id="gen-pw-use-btn">Use This Password</button>
                `
            });

            const generate = () => {
                const length = parseInt(Utils.$('#gen-pw-length')?.value || 20);
                const pw = Utils.generatePassword({
                    length,
                    uppercase: Utils.$('#gen-pw-upper')?.checked ?? true,
                    lowercase: Utils.$('#gen-pw-lower')?.checked ?? true,
                    numbers: Utils.$('#gen-pw-numbers')?.checked ?? true,
                    symbols: Utils.$('#gen-pw-symbols')?.checked ?? true
                });
                const output = Utils.$('#gen-pw-output');
                if (output) output.value = pw;
                const strength = Utils.passwordStrength(pw);
                const display = Utils.$('#gen-pw-strength-display');
                if (display) display.textContent = `Strength: ${strength.label} (Score: ${strength.score}/7)`;
            };

            setTimeout(() => {
                generate();
                Utils.$('#gen-pw-generate-btn')?.addEventListener('click', generate);
                Utils.$('#gen-pw-length')?.addEventListener('input', (e) => {
                    const val = Utils.$('#gen-pw-length-val');
                    if (val) val.textContent = e.target.value;
                    generate();
                });
                ['#gen-pw-upper', '#gen-pw-lower', '#gen-pw-numbers', '#gen-pw-symbols'].forEach(sel => {
                    Utils.$(sel)?.addEventListener('change', generate);
                });
                Utils.$('#gen-pw-copy-btn')?.addEventListener('click', () => {
                    const pw = Utils.$('#gen-pw-output')?.value;
                    if (pw) {
                        Utils.copyToClipboard(pw).then(() => Toast.success('Copied', 'Password copied!'));
                    }
                });
                Utils.$('#gen-pw-use-btn')?.addEventListener('click', () => {
                    const pw = Utils.$('#gen-pw-output')?.value;
                    if (pw) {
                        Utils.copyToClipboard(pw).then(() => {
                            Toast.success('Copied', 'Password copied to clipboard. Open Add Credential to use it.');
                            Modal.close();
                        });
                    }
                });
            }, 100);
        },

        /* ——— SETTINGS ——— */
        setupSettings() {
            // Theme toggle
            const themeToggle = Utils.$('#settings-theme-toggle');
            if (themeToggle) {
                themeToggle.checked = this.settings.theme === 'dark';
                themeToggle.addEventListener('change', () => {
                    const newTheme = themeToggle.checked ? 'dark' : 'light';
                    this.applyTheme(newTheme);
                    this.settings.theme = newTheme;
                    Storage.set('settings', this.settings);
                    Toast.success('Theme Changed', `Switched to ${newTheme} mode`);
                });
            }

            // Auto-lock toggle
            const autoLockToggle = Utils.$('#settings-autolock-toggle');
            if (autoLockToggle) {
                autoLockToggle.checked = this.settings.autoLock || false;
                autoLockToggle.addEventListener('change', () => {
                    this.settings.autoLock = autoLockToggle.checked;
                    Storage.set('settings', this.settings);
                    this.setupAutoLock();
                    Toast.success('Auto Lock', autoLockToggle.checked ? 'Enabled' : 'Disabled');
                });
            }

            // Animations toggle
            const animToggle = Utils.$('#settings-animations-toggle');
            if (animToggle) {
                animToggle.checked = this.settings.animations !== false;
                animToggle.addEventListener('change', () => {
                    this.settings.animations = animToggle.checked;
                    Storage.set('settings', this.settings);
                });
            }

            // Lock button
            Utils.$('#settings-lock-btn')?.addEventListener('click', () => this.lock());

            // Export button
            Utils.$('#export-all-data-btn')?.addEventListener('click', () => this.exportAllData());

            // Import button
            Utils.$('#import-all-data-btn')?.addEventListener('click', () => this.openImportExport());

            // Reset button
            Utils.$('#reset-all-data-btn')?.addEventListener('click', () => this.resetAllData());

            // Change password
            Utils.$('#settings-change-pw-btn')?.addEventListener('click', () => this.changePassword());

            // Show version
            const versionEl = Utils.$('#settings-version');
            if (versionEl) versionEl.textContent = `v${CONFIG.VERSION}`;

            // ——— CUSTOM CATEGORIES in Settings ———
            // This renders the saved categories as tags and wires the Add/Delete buttons
            const renderSettingsCategories = (mod) => {
                const list = Utils.$(`#settings-custom-cats-${mod}`);
                if (!list) return;
                const cats = CustomCategories.get(mod);
                if (!cats.length) {
                    list.innerHTML = '<span class="custom-cat-empty">No custom categories yet.</span>';
                    return;
                }
                list.innerHTML = cats.map(cat => `
                    <span class="custom-cat-tag">
                        ${Utils.escapeHtml(cat.label)}
                        <button class="custom-cat-remove-btn"
                                data-mod="${mod}" data-slug="${cat.slug}"
                                title="Remove">×</button>
                    </span>
                `).join('');

                // Wire the × delete buttons inside each tag
                list.querySelectorAll('.custom-cat-remove-btn').forEach(btn => {
                    btn.addEventListener('click', () => {
                        CustomCategories.remove(btn.dataset.mod, btn.dataset.slug);
                        renderSettingsCategories(btn.dataset.mod);
                        Toast.success('Removed', `Category removed from ${btn.dataset.mod}`);
                    });
                });
            };

            // Run render for every module on page load so existing categories appear
            const allMods = ['notes', 'watchlist', 'music', 'birthdays', 'contacts', 'wishlist', 'links', 'passwords'];
            allMods.forEach(mod => renderSettingsCategories(mod));

            // Wire the Add buttons (each has data-settings-add-cat="modulename")
            Utils.$$('[data-settings-add-cat]').forEach(btn => {
                btn.addEventListener('click', () => {
                    const mod = btn.getAttribute('data-settings-add-cat');
                    const input = Utils.$(`#settings-add-cat-${mod}`);
                    if (!input || !input.value.trim()) return;
                    const added = CustomCategories.add(mod, input.value.trim());
                    if (added) {
                        Toast.success('Category Added', `"${input.value.trim()}" added to ${mod}`);
                        input.value = '';
                        renderSettingsCategories(mod);
                    } else {
                        Toast.warning('Already Exists', 'This category already exists');
                    }
                });
            });

            // Show storage usage
            this.updateStorageUsage();
        },                               // ← this still closes setupSettings()
    

        updateStorageUsage() {
            const el = Utils.$('#settings-storage-usage');
            if (!el) return;
            let total = 0;
            for (let key in localStorage) {
                if (key.startsWith(CONFIG.STORAGE_PREFIX)) {
                    total += localStorage.getItem(key).length * 2; // rough bytes
                }
            }
            const kb = (total / 1024).toFixed(1);
            el.textContent = `${kb} KB used`;
        },

        async changePassword() {
            Modal.open({
                icon: '🔑',
                title: 'Change Master Password',
                subtitle: 'Update your vault password',
                bodyHtml: `
                    <div class="form-grid" style="gap:16px;">
                        <div class="form-group">
                            <label class="form-label">Current Password</label>
                            <input type="password" class="form-input" id="change-pw-current" placeholder="Enter current password">
                        </div>
                        <div class="form-group">
                            <label class="form-label">New Password</label>
                            <input type="password" class="form-input" id="change-pw-new" placeholder="Enter new password">
                        </div>
                        <div class="form-group">
                            <label class="form-label">Confirm New Password</label>
                            <input type="password" class="form-input" id="change-pw-confirm" placeholder="Confirm new password">
                        </div>
                        <div id="change-pw-error" style="color:var(--error);font-size:0.85rem;"></div>
                    </div>
                `,
                onSave: () => {
                    const current = Utils.$('#change-pw-current')?.value || '';
                    const newPw = Utils.$('#change-pw-new')?.value || '';
                    const confirm = Utils.$('#change-pw-confirm')?.value || '';
                    const errorEl = Utils.$('#change-pw-error');
                    const storedHash = Storage.get('password_hash');
                    const currentHash = Crypto.hashPassword(current);

                    if (currentHash !== storedHash) {
                        if (errorEl) errorEl.textContent = 'Current password is incorrect';
                        return;
                    }
                    if (newPw.length < CONFIG.PASSWORD_MIN_LENGTH) {
                        if (errorEl) errorEl.textContent = `New password must be at least ${CONFIG.PASSWORD_MIN_LENGTH} characters`;
                        return;
                    }
                    if (newPw !== confirm) {
                        if (errorEl) errorEl.textContent = 'New passwords do not match';
                        return;
                    }

                    // Re-encrypt all data with new key
                    const allData = Storage.getAllData();
                    const newHash = Crypto.hashPassword(newPw);
                    Storage.set('password_hash', newHash);
                    Storage.setMasterKey(newPw);
                    Storage.importAllData(allData);

                    Toast.success('Password Changed', 'Master password updated successfully');
                    Modal.close();
                }
            });
        },

        /* ——— EXPORT / IMPORT ——— */
        exportAllData() {
            const data = Storage.getAllData();
            data._exportDate = new Date().toISOString();
            data._version = CONFIG.VERSION;
            const filename = `nexus-backup-${new Date().toISOString().slice(0, 10)}.json`;
            Utils.downloadJson(data, filename);
            Toast.success('Exported', 'Backup file downloaded');
        },

        openImportExport() {
            Modal.open({
                icon: '📦',
                title: 'Import / Export Data',
                subtitle: 'Backup or restore your NEXUS data',
                bodyHtml: `
                    <div class="form-grid" style="gap:20px;">
                        <div style="background:var(--surface-hover);border-radius:12px;padding:20px;">
                            <h4 style="margin:0 0 8px 0;">📤 Export Data</h4>
                            <p style="opacity:0.7;margin:0 0 12px 0;font-size:0.9rem;">Download all your data as a JSON backup file.</p>
                            <button class="btn btn-primary" id="do-export-btn">Download Backup</button>
                        </div>
                        <div style="background:var(--surface-hover);border-radius:12px;padding:20px;">
                            <h4 style="margin:0 0 8px 0;">📥 Import Data</h4>
                            <p style="opacity:0.7;margin:0 0 12px 0;font-size:0.9rem;">Restore data from a JSON backup file.</p>
                            <input type="file" class="form-input" id="import-file-input" accept=".json" style="margin-bottom:12px;">
                            <div id="import-preview" class="hidden" style="background:var(--surface);padding:12px;border-radius:8px;margin-bottom:12px;">
                                <div id="import-preview-text" style="font-size:0.85rem;opacity:0.8;"></div>
                            </div>
                            <button class="btn btn-primary" id="do-import-btn" disabled>Import Data</button>
                        </div>
                    </div>
                `,
                footerHtml: '<button class="btn btn-ghost" onclick="window.NexusApp.closeModal()">Close</button>'
            });

            setTimeout(() => {
                Utils.$('#do-export-btn')?.addEventListener('click', () => this.exportAllData());
                const fileInput = Utils.$('#import-file-input');
                const importBtn = Utils.$('#do-import-btn');
                let pendingData = null;

                fileInput?.addEventListener('change', async (e) => {
                    const file = e.target.files[0];
                    if (!file) return;
                    try {
                        pendingData = await Utils.readFileAsJson(file);
                        const preview = Utils.$('#import-preview');
                        const previewText = Utils.$('#import-preview-text');
                        if (preview && previewText) {
                            const counts = CONFIG.MODULES.map(m => `${m}: ${(pendingData[m] || []).length}`).join(', ');
                            previewText.textContent = `Found: ${counts}`;
                            preview.classList.remove('hidden');
                        }
                        if (importBtn) importBtn.disabled = false;
                    } catch (err) {
                        Toast.error('Error', err.message);
                    }
                });

                importBtn?.addEventListener('click', async () => {
                    if (!pendingData) return;
                    const confirmed = await Confirm.show('Import Data', 'This will merge imported data with existing data. Continue?', 'Import');
                    if (!confirmed) return;
                    Storage.importAllData(pendingData);
                    this.loadAllModules();
                    this.updateAllBadges();
                    Toast.success('Imported', 'Data imported successfully');
                    Modal.close();
                    if (this.currentSection !== 'settings') {
                        this.navigateTo(this.currentSection);
                    }
                });
            }, 100);
        },

        /* ——— FORM OPENERS ——— */
        openNoteForm(editId = null) {
            const item = editId ? NotesModule.findById(editId) : null;
            Modal.open({
                icon: '📝',
                title: item ? 'Edit Note' : 'New Note',
                subtitle: item ? 'Update your note' : 'Capture a new idea',
                templateId: 'note-form-template',
                onSave: () => {
                    const category = this._resolveFormCategory('note-category', 'note-custom-category', 'notes');
                    const data = {
                        title: Utils.$('#note-title')?.value.trim() || '',
                        category,
                        tags: Utils.$('#note-tags')?.value.trim() || '',
                        content: Utils.$('#note-content')?.value.trim() || '',
                        pinned: Utils.$('#note-pinned')?.checked || false,
                        favorite: Utils.$('#note-favorite')?.checked || false
                    };
                    if (!data.title) { Toast.warning('Required', 'Title is required'); return; }
                    if (editId) {
                        NotesModule.update(editId, data);
                        Toast.success('Updated', 'Note updated successfully');
                    } else {
                        NotesModule.add(data);
                        Toast.success('Created', 'Note created successfully');
                    }
                    Modal.close();
                    if (this.currentSection === 'notes') NotesUI.refresh();
                    this.updateAllBadges();
                    this.refreshDashboard();
                }
            });
            if (item) {
                setTimeout(() => {
                    const s = (id, val) => { const e = Utils.$(`#${id}`); if (e) e.value = val; };
                    const c = (id, val) => { const e = Utils.$(`#${id}`); if (e) e.checked = val; };
                    s('note-title', item.title || '');
                    s('note-category', item.category || 'personal');
                    s('note-tags', item.tags || '');
                    s('note-content', item.content || '');
                    c('note-pinned', item.pinned || false);
                    c('note-favorite', item.favorite || false);
                }, 50);
            }
        },

        openWatchlistForm(editId = null) {
            const item = editId ? WatchlistModule.findById(editId) : null;
            Modal.open({
                icon: '🎬',
                title: item ? 'Edit Title' : 'Add Title',
                subtitle: item ? 'Update watchlist entry' : 'Track a new movie or show',
                templateId: 'watchlist-form-template',
                onSave: () => {
                    const type = this._resolveFormCategory('watch-type', 'watch-custom-type', 'watchlist-type');
                    const genre = this._resolveFormCategory('watch-genre', 'watch-custom-genre', 'watchlist-genre');
                    const data = {
                        title: Utils.$('#watch-title')?.value.trim() || '',
                        type,
                        genre,
                        releaseYear: Utils.$('#watch-release-year')?.value || '',
                        runtime: Utils.$('#watch-runtime')?.value || '',
                        status: Utils.$('#watch-status')?.value || 'planned',
                        platform: Utils.$('#watch-platform')?.value.trim() || '',
                        watchedDate: Utils.$('#watch-watched-date')?.value || '',
                        rewatchCount: Utils.$('#watch-rewatch-count')?.value || '',
                        rating: Utils.$('#watch-rating')?.value || '',
                        review: Utils.$('#watch-review')?.value.trim() || '',
                        tags: Utils.$('#watch-tags')?.value.trim() || '',
                        favorite: Utils.$('#watch-favorite')?.checked || false,
                        recommend: Utils.$('#watch-recommend')?.checked || false
                    };
                    if (!data.title) { Toast.warning('Required', 'Title is required'); return; }
                    if (editId) {
                        WatchlistModule.update(editId, data);
                        Toast.success('Updated', 'Watchlist entry updated');
                    } else {
                        WatchlistModule.add(data);
                        Toast.success('Added', 'Title added to watchlist');
                    }
                    Modal.close();
                    if (this.currentSection === 'watchlist') WatchlistUI.refresh();
                    this.updateAllBadges();
                    this.refreshDashboard();
                }
            });
            if (item) {
                setTimeout(() => {
                    const s = (id, val) => { const e = Utils.$(`#${id}`); if (e) e.value = val; };
                    const c = (id, val) => { const e = Utils.$(`#${id}`); if (e) e.checked = val; };
                    s('watch-title', item.title || '');
                    s('watch-type', item.type || 'movie');
                    s('watch-genre', item.genre || 'action');
                    s('watch-release-year', item.releaseYear || '');
                    s('watch-runtime', item.runtime || '');
                    s('watch-status', item.status || 'planned');
                    s('watch-platform', item.platform || '');
                    s('watch-watched-date', item.watchedDate || '');
                    s('watch-rewatch-count', item.rewatchCount || '');
                    s('watch-rating', item.rating || '');
                    s('watch-review', item.review || '');
                    s('watch-tags', item.tags || '');
                    c('watch-favorite', item.favorite || false);
                    c('watch-recommend', item.recommend || false);
                }, 50);
            }
        },

        openMusicForm(editId = null) {
            const item = editId ? MusicModule.findById(editId) : null;
            Modal.open({
                icon: '🎵',
                title: item ? 'Edit Music' : 'Add Music',
                subtitle: item ? 'Update music entry' : 'Save an album, song, or artist',
                templateId: 'music-form-template',
                onSave: () => {
                    const type = this._resolveFormCategory('music-type', 'music-custom-type', 'music');
                    const data = {
                        title: Utils.$('#music-title')?.value.trim() || '',
                        artist: Utils.$('#music-artist')?.value.trim() || '',
                        type,
                        genre: Utils.$('#music-genre')?.value.trim() || '',
                        rating: Utils.$('#music-rating')?.value || '',
                        link: Utils.$('#music-link')?.value.trim() || '',
                        linkAlt: Utils.$('#music-link-alt')?.value.trim() || '',
                        notes: Utils.$('#music-notes')?.value.trim() || ''
                    };
                    if (!data.title) { Toast.warning('Required', 'Title is required'); return; }
                    if (editId) {
                        MusicModule.update(editId, data);
                        Toast.success('Updated', 'Music entry updated');
                    } else {
                        MusicModule.add(data);
                        Toast.success('Added', 'Music added to library');
                    }
                    Modal.close();
                    if (this.currentSection === 'music') MusicUI.refresh();
                    this.updateAllBadges();
                }
            });
            if (item) {
                setTimeout(() => {
                    const s = (id, val) => { const e = Utils.$(`#${id}`); if (e) e.value = val; };
                    s('music-title', item.title || '');
                    s('music-artist', item.artist || '');
                    s('music-type', item.type || 'song');
                    s('music-genre', item.genre || '');
                    s('music-rating', item.rating || '');
                    s('music-link', item.link || '');
                    s('music-link-alt', item.linkAlt || '');
                    s('music-notes', item.notes || '');
                }, 50);
            }
        },

        openBirthdayForm(editId = null) {
            const item = editId ? BirthdaysModule.findById(editId) : null;
            Modal.open({
                icon: '🎂',
                title: item ? 'Edit Birthday' : 'Add Birthday',
                subtitle: item ? 'Update birthday entry' : 'Never miss a special day',
                templateId: 'birthday-form-template',
                onSave: () => {
                    const category = this._resolveFormCategory('birthday-category', 'birthday-custom-category', 'birthdays');
                    const data = {
                        name: Utils.$('#birthday-name')?.value.trim() || '',
                        date: Utils.$('#birthday-date')?.value || '',
                        category,
                        giftIdeas: Utils.$('#birthday-gift-ideas')?.value.trim() || ''
                    };
                    if (!data.name || !data.date) { Toast.warning('Required', 'Name and date are required'); return; }
                    data.title = data.name;
                    if (editId) {
                        BirthdaysModule.update(editId, data);
                        Toast.success('Updated', 'Birthday updated');
                    } else {
                        BirthdaysModule.add(data);
                        Toast.success('Added', 'Birthday added');
                    }
                    Modal.close();
                    if (this.currentSection === 'birthdays') BirthdaysUI.refresh();
                    this.updateAllBadges();
                }
            });
            if (item) {
                setTimeout(() => {
                    const s = (id, val) => { const e = Utils.$(`#${id}`); if (e) e.value = val; };
                    s('birthday-name', item.name || '');
                    s('birthday-date', item.date || '');
                    s('birthday-category', item.category || 'family');
                    s('birthday-gift-ideas', item.giftIdeas || '');
                }, 50);
            }
        },

        openContactForm(editId = null) {
            const item = editId ? ContactsModule.findById(editId) : null;
            Modal.open({
                icon: '👤',
                title: item ? 'Edit Contact' : 'Add Contact',
                subtitle: item ? 'Update contact details' : 'Save a new contact',
                templateId: 'contact-form-template',
                width: '700px',
                onSave: () => {
                    const category = this._resolveFormCategory('contact-category', 'contact-custom-category', 'contacts');
                    const data = {
                        name: Utils.$('#contact-name')?.value.trim() || '',
                        nickname: Utils.$('#contact-nickname')?.value.trim() || '',
                        category,
                        birthday: Utils.$('#contact-birthday')?.value || '',
                        phone: Utils.$('#contact-phone')?.value.trim() || '',
                        email: Utils.$('#contact-email')?.value.trim() || '',
                        address: Utils.$('#contact-address')?.value.trim() || '',
                        company: Utils.$('#contact-company')?.value.trim() || '',
                        jobTitle: Utils.$('#contact-job-title')?.value.trim() || '',
                        whatsapp: Utils.$('#contact-whatsapp')?.value.trim() || '',
                        telegram: Utils.$('#contact-telegram')?.value.trim() || '',
                        instagram: Utils.$('#contact-instagram')?.value.trim() || '',
                        linkedin: Utils.$('#contact-linkedin')?.value.trim() || '',
                        tags: Utils.$('#contact-tags')?.value.trim() || '',
                        notes: Utils.$('#contact-notes')?.value.trim() || '',
                        favorite: Utils.$('#contact-favorite')?.checked || false,
                        emergency: Utils.$('#contact-emergency')?.checked || false
                    };
                    if (!data.name) { Toast.warning('Required', 'Name is required'); return; }
                    data.title = data.name;
                    if (editId) {
                        ContactsModule.update(editId, data);
                        Toast.success('Updated', 'Contact updated');
                    } else {
                        ContactsModule.add(data);
                        Toast.success('Added', 'Contact saved');
                    }
                    Modal.close();
                    if (this.currentSection === 'contacts') ContactsUI.refresh();
                    this.updateAllBadges();
                    this.refreshDashboard();
                }
            });
            if (item) {
                setTimeout(() => {
                    const s = (id, val) => { const e = Utils.$(`#${id}`); if (e) e.value = val; };
                    const c = (id, val) => { const e = Utils.$(`#${id}`); if (e) e.checked = val; };
                    s('contact-name', item.name || '');
                    s('contact-nickname', item.nickname || '');
                    s('contact-category', item.category || 'friends');
                    s('contact-birthday', item.birthday || '');
                    s('contact-phone', item.phone || '');
                    s('contact-email', item.email || '');
                    s('contact-address', item.address || '');
                    s('contact-company', item.company || '');
                    s('contact-job-title', item.jobTitle || '');
                    s('contact-whatsapp', item.whatsapp || '');
                    s('contact-telegram', item.telegram || '');
                    s('contact-instagram', item.instagram || '');
                    s('contact-linkedin', item.linkedin || '');
                    s('contact-tags', item.tags || '');
                    s('contact-notes', item.notes || '');
                    c('contact-favorite', item.favorite || false);
                    c('contact-emergency', item.emergency || false);
                }, 50);
            }
        },

        openWishlistForm(editId = null) {
            const item = editId ? WishlistModule.findById(editId) : null;
            Modal.open({
                icon: '💚',
                title: item ? 'Edit Wishlist Item' : 'Add Wishlist Item',
                subtitle: item ? 'Update item details' : 'Track a new want',
                templateId: 'wishlist-form-template',
                width: '700px',
                onSave: () => {
                    const category = this._resolveFormCategory('wishlist-category', 'wishlist-custom-category', 'wishlist');
                    const data = {
                        title: Utils.$('#wishlist-title')?.value.trim() || '',
                        category,
                        priority: Utils.$('#wishlist-priority')?.value || 'medium',
                        currency: Utils.$('#wishlist-currency')?.value || 'USD',
                        price: Utils.$('#wishlist-price')?.value || '',
                        budget: Utils.$('#wishlist-budget')?.value || '',
                        discountPrice: Utils.$('#wishlist-discount-price')?.value || '',
                        status: Utils.$('#wishlist-status')?.value || 'want',
                        deadline: Utils.$('#wishlist-deadline')?.value || '',
                        store: Utils.$('#wishlist-store')?.value.trim() || '',
                        link: Utils.$('#wishlist-link')?.value.trim() || '',
                        linkAlt: Utils.$('#wishlist-link-alt')?.value?.trim() || '',
                        tags: Utils.$('#wishlist-tags')?.value.trim() || '',
                        notes: Utils.$('#wishlist-notes')?.value.trim() || '',
                        mustHave: Utils.$('#wishlist-must-have')?.checked || false,
                        giftIdea: Utils.$('#wishlist-gift-idea')?.checked || false
                    };
                    if (!data.title) { Toast.warning('Required', 'Item name is required'); return; }
                    if (editId) {
                        WishlistModule.update(editId, data);
                        Toast.success('Updated', 'Wishlist item updated');
                    } else {
                        WishlistModule.add(data);
                        Toast.success('Added', 'Item added to wishlist');
                    }
                    Modal.close();
                    if (this.currentSection === 'wishlist') WishlistUI.refresh();
                    this.updateAllBadges();
                    this.refreshDashboard();
                }
            });
            if (item) {
                setTimeout(() => {
                    const s = (id, val) => { const e = Utils.$(`#${id}`); if (e) e.value = val; };
                    const c = (id, val) => { const e = Utils.$(`#${id}`); if (e) e.checked = val; };
                    s('wishlist-title', item.title || '');
                    s('wishlist-category', item.category || 'tech');
                    s('wishlist-priority', item.priority || 'medium');
                    s('wishlist-currency', item.currency || 'USD');
                    s('wishlist-price', item.price || '');
                    s('wishlist-budget', item.budget || '');
                    s('wishlist-discount-price', item.discountPrice || '');
                    s('wishlist-status', item.status || 'want');
                    s('wishlist-deadline', item.deadline || '');
                    s('wishlist-store', item.store || '');
                    s('wishlist-link', item.link || '');
                    s('wishlist-link-alt', item.linkAlt || '');
                    s('wishlist-tags', item.tags || '');
                    s('wishlist-notes', item.notes || '');
                    c('wishlist-must-have', item.mustHave || false);
                    c('wishlist-gift-idea', item.giftIdea || false);
                }, 50);
            }
        },

        openLinkForm(editId = null) {
            const item = editId ? LinksModule.findById(editId) : null;
            Modal.open({
                icon: '🔗',
                title: item ? 'Edit Link' : 'Save Link',
                subtitle: item ? 'Update bookmark' : 'Bookmark a new resource',
                templateId: 'link-form-template',
                onSave: () => {
                    const category = this._resolveFormCategory('link-category', 'link-custom-category', 'links');
                    const data = {
                        title: Utils.$('#link-title')?.value.trim() || '',
                        url: Utils.$('#link-url')?.value.trim() || '',
                        category,
                        tags: Utils.$('#link-tags')?.value.trim() || '',
                        notes: Utils.$('#link-notes')?.value.trim() || ''
                    };
                    if (!data.title || !data.url) { Toast.warning('Required', 'Title and URL are required'); return; }
                    if (editId) {
                        LinksModule.update(editId, data);
                        Toast.success('Updated', 'Link updated');
                    } else {
                        LinksModule.add(data);
                        Toast.success('Saved', 'Link bookmarked');
                    }
                    Modal.close();
                    if (this.currentSection === 'links') LinksUI.refresh();
                    this.updateAllBadges();
                }
            });
            if (item) {
                setTimeout(() => {
                    const s = (id, val) => { const e = Utils.$(`#${id}`); if (e) e.value = val; };
                    s('link-title', item.title || '');
                    s('link-url', item.url || '');
                    s('link-category', item.category || 'other');
                    s('link-tags', item.tags || '');
                    s('link-notes', item.notes || '');
                }, 50);
            }
        },

        openPasswordForm(editId = null) {
            const item = editId ? PasswordsModule.findById(editId) : null;
            Modal.open({
                icon: '🔐',
                title: item ? 'Edit Credential' : 'Add Credential',
                subtitle: item ? 'Update login details' : 'Securely store a new password',
                templateId: 'password-form-template',
                onSave: () => {
                    const category = this._resolveFormCategory('password-category', 'password-custom-category', 'passwords');
                    const data = {
                        title: Utils.$('#password-title')?.value.trim() || '',
                        username: Utils.$('#password-username')?.value.trim() || '',
                        category,
                        password: Utils.$('#password-value')?.value || '',
                        url: Utils.$('#password-url')?.value.trim() || '',
                        notes: Utils.$('#password-notes')?.value.trim() || ''
                    };
                    if (!data.title || !data.password) { Toast.warning('Required', 'Platform and password are required'); return; }
                    if (editId) {
                        PasswordsModule.update(editId, data);
                        Toast.success('Updated', 'Credential updated');
                    } else {
                        PasswordsModule.add(data);
                        Toast.success('Saved', 'Credential stored securely');
                    }
                    Modal.close();
                    if (this.currentSection === 'passwords') PasswordsUI.refresh();
                    this.updateAllBadges();
                }
            });
            if (item) {
                setTimeout(() => {
                    const s = (id, val) => { const e = Utils.$(`#${id}`); if (e) e.value = val; };
                    s('password-title', item.title || '');
                    s('password-username', item.username || '');
                    s('password-category', item.category || 'other');
                    s('password-value', item.password || '');
                    s('password-url', item.url || '');
                    s('password-notes', item.notes || '');
                }, 50);
            }
        },

        /* ——— CATEGORY RESOLUTION ——— */
        _resolveFormCategory(selectId, customInputId, moduleKey) {
            const select = Utils.$(`#${selectId}`);
            if (!select) return 'other';
            if (select.value === 'custom') {
                const customInput = Utils.$(`#${customInputId}`);
                if (customInput && customInput.value.trim()) {
                    const val = customInput.value.trim();
                    CustomCategories.add(moduleKey, val);
                    return Utils.slugify(val);
                }
                return 'other';
            }
            return select.value;
        },

        /* ——— DELETE ——— */
        async deleteItem(moduleName, id) {
            const confirmed = await Confirm.show(
                'Delete Item',
                'This action cannot be undone. Are you sure?',
                'Delete'
            );
            if (!confirmed) return;
            const entry = ModuleMap[moduleName];
            if (entry) {
                entry.module.delete(id);
                Toast.success('Deleted', 'Item removed successfully');
                if (this.currentSection === moduleName) entry.ui.refresh();
                this.updateAllBadges();
                this.refreshDashboard();
            }
        },

        /* ——— COPY PASSWORD ——— */
        copyPassword(id) {
            const item = PasswordsModule.findById(id);
            if (item && item.password) {
                Utils.copyToClipboard(item.password).then(() => {
                    Toast.success('Copied', 'Password copied to clipboard');
                });
            }
        },

        /* ——— QUICK ADD ——— */
        openQuickAdd() {
            const quickAddTemplate = Utils.$('#quick-add-template');
            if (quickAddTemplate) {
                Modal.open({
                    icon: '⚡',
                    title: 'Quick Add',
                    subtitle: 'Choose what to create',
                    templateId: 'quick-add-template'
                });
            } else {
                // Generate quick add UI dynamically
                Modal.open({
                    icon: '⚡',
                    title: 'Quick Add',
                    subtitle: 'Choose what to create',
                    bodyHtml: `
                        <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(140px,1fr));gap:12px;padding:8px 0;">
                            <div class="quick-add-card" data-quick-type="note" style="background:var(--surface-hover);border:1px solid var(--border);border-radius:12px;padding:20px;text-align:center;cursor:pointer;transition:all 0.2s;">
                                <div style="font-size:2rem;margin-bottom:8px;">📝</div>
                                <div style="font-weight:600;color:var(--text-primary);">Note</div>
                            </div>
                            <div class="quick-add-card" data-quick-type="watchlist" style="background:var(--surface-hover);border:1px solid var(--border);border-radius:12px;padding:20px;text-align:center;cursor:pointer;transition:all 0.2s;">
                                <div style="font-size:2rem;margin-bottom:8px;">🎬</div>
                                <div style="font-weight:600;color:var(--text-primary);">Watchlist</div>
                            </div>
                            <div class="quick-add-card" data-quick-type="music" style="background:var(--surface-hover);border:1px solid var(--border);border-radius:12px;padding:20px;text-align:center;cursor:pointer;transition:all 0.2s;">
                                <div style="font-size:2rem;margin-bottom:8px;">🎵</div>
                                <div style="font-weight:600;color:var(--text-primary);">Music</div>
                            </div>
                            <div class="quick-add-card" data-quick-type="birthday" style="background:var(--surface-hover);border:1px solid var(--border);border-radius:12px;padding:20px;text-align:center;cursor:pointer;transition:all 0.2s;">
                                <div style="font-size:2rem;margin-bottom:8px;">🎂</div>
                                <div style="font-weight:600;color:var(--text-primary);">Birthday</div>
                            </div>
                            <div class="quick-add-card" data-quick-type="contact" style="background:var(--surface-hover);border:1px solid var(--border);border-radius:12px;padding:20px;text-align:center;cursor:pointer;transition:all 0.2s;">
                                <div style="font-size:2rem;margin-bottom:8px;">👤</div>
                                <div style="font-weight:600;color:var(--text-primary);">Contact</div>
                            </div>
                            <div class="quick-add-card" data-quick-type="wishlist" style="background:var(--surface-hover);border:1px solid var(--border);border-radius:12px;padding:20px;text-align:center;cursor:pointer;transition:all 0.2s;">
                                <div style="font-size:2rem;margin-bottom:8px;">💚</div>
                                <div style="font-weight:600;color:var(--text-primary);">Wishlist</div>
                            </div>
                            <div class="quick-add-card" data-quick-type="link" style="background:var(--surface-hover);border:1px solid var(--border);border-radius:12px;padding:20px;text-align:center;cursor:pointer;transition:all 0.2s;">
                                <div style="font-size:2rem;margin-bottom:8px;">🔗</div>
                                <div style="font-weight:600;color:var(--text-primary);">Link</div>
                            </div>
                            <div class="quick-add-card" data-quick-type="password" style="background:var(--surface-hover);border:1px solid var(--border);border-radius:12px;padding:20px;text-align:center;cursor:pointer;transition:all 0.2s;">
                                <div style="font-size:2rem;margin-bottom:8px;">🔐</div>
                                <div style="font-weight:600;color:var(--text-primary);">Password</div>
                            </div>
                        </div>
                    `,
                    footerHtml: '<button class="btn btn-ghost" onclick="window.NexusApp.closeModal()">Cancel</button>'
                });
            }

            setTimeout(() => {
                Utils.$$('.quick-add-card').forEach(card => {
                    card.addEventListener('click', () => {
                        Modal.close();
                        const type = card.dataset.quickType;
                        const formMap = {
                            note: () => this.openNoteForm(),
                            watchlist: () => this.openWatchlistForm(),
                            music: () => this.openMusicForm(),
                            birthday: () => this.openBirthdayForm(),
                            contact: () => this.openContactForm(),
                            wishlist: () => this.openWishlistForm(),
                            link: () => this.openLinkForm(),
                            password: () => this.openPasswordForm()
                        };
                        setTimeout(() => formMap[type]?.(), 200);
                    });
                });
            }, 100);
        },

        /* ——— RESET ——— */
        async resetAllData() {
            const confirmed = await Confirm.show(
                'Reset Everything',
                'This will permanently delete ALL your data including password. This cannot be undone!',
                'Reset'
            );
            if (!confirmed) return;
            Storage.clear();
            Toast.success('Reset Complete', 'All data has been cleared');
            setTimeout(() => location.reload(), 1000);
        },

        /* ——— AUTO LOCK ——— */
        setupAutoLock() {
            clearTimeout(this._autoLockTimer);
            if (!this.settings.autoLock) return;
            const resetTimer = () => {
                clearTimeout(this._autoLockTimer);
                this._autoLockTimer = setTimeout(() => {
                    if (!this.isLocked) {
                        this.lock();
                        Toast.info('Auto Locked', 'NEXUS locked due to inactivity');
                    }
                }, CONFIG.AUTO_LOCK_TIME);
            };
            ['mousemove', 'keydown', 'click', 'scroll', 'touchstart'].forEach(evt => {
                document.addEventListener(evt, resetTimer, { passive: true });
            });
            resetTimer();
        },

        /* ——— KEYBOARD SHORTCUTS ——— */
        setupKeyboardShortcuts() {
            document.addEventListener('keydown', (e) => {
                if (this.isLocked) return;
                const isCmd = e.metaKey || e.ctrlKey;
                if (isCmd && e.key === 'k') {
                    e.preventDefault();
                    GlobalSearch.open();
                }
                if (isCmd && e.key === 'n') {
                    e.preventDefault();
                    this.openQuickAdd();
                }
                if (isCmd && e.key === 'b') {
                    e.preventDefault();
                    Utils.$('#sidebar')?.classList.toggle('collapsed');
                }
                if (isCmd && e.key === 'd') {
                    e.preventDefault();
                    const newTheme = this.settings.theme === 'dark' ? 'light' : 'dark';
                    this.applyTheme(newTheme);
                    this.settings.theme = newTheme;
                    Storage.set('settings', this.settings);
                }
                if (isCmd && e.key === 'l') {
                    e.preventDefault();
                    this.lock();
                }
                if (e.key === 'Escape') {
                    const searchOverlay = Utils.$('#search-overlay');
                    const modalOverlay = Utils.$('#modal-overlay');
                    const notifPanel = Utils.$('#notification-panel');
                    const pickerOverlay = Utils.$('#picker-overlay');

                    if (searchOverlay && !searchOverlay.classList.contains('hidden')) GlobalSearch.close();
                    else if (modalOverlay && !modalOverlay.classList.contains('hidden')) Modal.close();
                    else if (notifPanel && !notifPanel.classList.contains('hidden')) notifPanel.classList.add('hidden');
                    else if (pickerOverlay && !pickerOverlay.classList.contains('hidden')) pickerOverlay.classList.add('hidden');
                }
            });
        },

        /* ——— SCROLL TO TOP ——— */
        setupScrollTop() {
            const btn = Utils.$('#scroll-top-btn');
            const wrapper = Utils.$('#content-wrapper');
            if (wrapper && btn) {
                wrapper.addEventListener('scroll', () => {
                    if (wrapper.scrollTop > 300) {
                        btn.classList.remove('hidden');
                    } else {
                        btn.classList.add('hidden');
                    }
                });
                btn.addEventListener('click', () => {
                    wrapper.scrollTo({ top: 0, behavior: 'smooth' });
                });
            }
        },

        /* ——— HELPER ——— */
        closeModal() {
            Modal.close();
        }
    };

    /* ═══════════════════════════════════════════════════════════════
       PUBLIC API — Exposed for onclick handlers in HTML
       ═══════════════════════════════════════════════════════════════ */
    window.NexusApp = {
        openNoteForm: (id) => App.openNoteForm(id),
        openWatchlistForm: (id) => App.openWatchlistForm(id),
        openMusicForm: (id) => App.openMusicForm(id),
        openBirthdayForm: (id) => App.openBirthdayForm(id),
        openContactForm: (id) => App.openContactForm(id),
        openWishlistForm: (id) => App.openWishlistForm(id),
        openLinkForm: (id) => App.openLinkForm(id),
        openPasswordForm: (id) => App.openPasswordForm(id),
        deleteItem: (mod, id) => App.deleteItem(mod, id),
        copyPassword: (id) => App.copyPassword(id),
        closeModal: () => Modal.close(),
        navigateTo: (section) => App.navigateTo(section),
        randomPick: (mod) => App.randomPick(mod),
        openQuickAdd: () => App.openQuickAdd(),
        openImportExport: () => App.openImportExport(),
        exportAllData: () => App.exportAllData(),
        resetAllData: () => App.resetAllData()
    };

    /* ═══════════════════════════════════════════════════════════════
       BOOT
       ═══════════════════════════════════════════════════════════════ */
    document.addEventListener('DOMContentLoaded', () => {
        App.init();
    });

})();