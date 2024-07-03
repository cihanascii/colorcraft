// ColorCraft - Advanced Color Palette Generator
class ColorCraft {
    constructor() {
        this.currentPalette = [];
        this.lockedColors = new Set();
        this.mode = 'random';
        this.baseColor = '#6366f1';
        this.colorCount = 5;
        this.savedPalettes = this.loadSavedPalettes();
        this.init();
    }

    init() {
        this.setupEventListeners();
        this.generatePalette();
        this.renderSavedPalettes();
        this.updateContrastChecker();
    }

    // Color Utilities
    hexToHSL(hex) {
        let r = parseInt(hex.slice(1, 3), 16) / 255;
        let g = parseInt(hex.slice(3, 5), 16) / 255;
        let b = parseInt(hex.slice(5, 7), 16) / 255;

        const max = Math.max(r, g, b);
        const min = Math.min(r, g, b);
        let h, s, l = (max + min) / 2;

        if (max === min) {
            h = s = 0;
        } else {
            const d = max - min;
            s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
            switch (max) {
                case r: h = ((g - b) / d + (g < b ? 6 : 0)) / 6; break;
                case g: h = ((b - r) / d + 2) / 6; break;
                case b: h = ((r - g) / d + 4) / 6; break;
            }
        }

        return { h: h * 360, s: s * 100, l: l * 100 };
    }

    hslToHex(h, s, l) {
        h /= 360;
        s /= 100;
        l /= 100;

        let r, g, b;

        if (s === 0) {
            r = g = b = l;
        } else {
            const hue2rgb = (p, q, t) => {
                if (t < 0) t += 1;
                if (t > 1) t -= 1;
                if (t < 1/6) return p + (q - p) * 6 * t;
                if (t < 1/2) return q;
                if (t < 2/3) return p + (q - p) * (2/3 - t) * 6;
                return p;
            };

            const q = l < 0.5 ? l * (1 + s) : l + s - l * s;
            const p = 2 * l - q;
            r = hue2rgb(p, q, h + 1/3);
            g = hue2rgb(p, q, h);
            b = hue2rgb(p, q, h - 1/3);
        }

        const toHex = x => {
            const hex = Math.round(x * 255).toString(16);
            return hex.length === 1 ? '0' + hex : hex;
        };

        return `#${toHex(r)}${toHex(g)}${toHex(b)}`;
    }

    hexToRGB(hex) {
        return {
            r: parseInt(hex.slice(1, 3), 16),
            g: parseInt(hex.slice(3, 5), 16),
            b: parseInt(hex.slice(5, 7), 16)
        };
    }

    getContrastRatio(hex1, hex2) {
        const getLuminance = (hex) => {
            const rgb = this.hexToRGB(hex);
            const [r, g, b] = [rgb.r, rgb.g, rgb.b].map(v => {
                v /= 255;
                return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4);
            });
            return 0.2126 * r + 0.7152 * g + 0.0722 * b;
        };

        const l1 = getLuminance(hex1);
        const l2 = getLuminance(hex2);
        const lighter = Math.max(l1, l2);
        const darker = Math.min(l1, l2);

        return (lighter + 0.05) / (darker + 0.05);
    }

    isLightColor(hex) {
        const rgb = this.hexToRGB(hex);
        const brightness = (rgb.r * 299 + rgb.g * 587 + rgb.b * 114) / 1000;
        return brightness > 128;
    }

    getColorName(hex) {
        const hsl = this.hexToHSL(hex);
        const h = hsl.h;
        const s = hsl.s;
        const l = hsl.l;

        if (l < 15) return 'Black';
        if (l > 85 && s < 10) return 'White';
        if (s < 10) return 'Gray';

        const hues = [
            { name: 'Red', min: 0, max: 15 },
            { name: 'Orange', min: 15, max: 45 },
            { name: 'Yellow', min: 45, max: 65 },
            { name: 'Lime', min: 65, max: 80 },
            { name: 'Green', min: 80, max: 150 },
            { name: 'Teal', min: 150, max: 180 },
            { name: 'Cyan', min: 180, max: 200 },
            { name: 'Blue', min: 200, max: 250 },
            { name: 'Indigo', min: 250, max: 280 },
            { name: 'Purple', min: 280, max: 310 },
            { name: 'Pink', min: 310, max: 345 },
            { name: 'Red', min: 345, max: 360 }
        ];

        const hueName = hues.find(range => h >= range.min && h < range.max)?.name || 'Color';

        if (l < 30) return `Dark ${hueName}`;
        if (l > 70) return `Light ${hueName}`;
        return hueName;
    }

    // Palette Generation
    generateRandomColor() {
        const h = Math.floor(Math.random() * 360);
        const s = Math.floor(Math.random() * 40) + 50;
        const l = Math.floor(Math.random() * 40) + 30;
        return this.hslToHex(h, s, l);
    }

    generatePalette() {
        const newPalette = [];
        const baseHSL = this.hexToHSL(this.baseColor);

        for (let i = 0; i < this.colorCount; i++) {
            if (this.lockedColors.has(i) && this.currentPalette[i]) {
                newPalette.push(this.currentPalette[i]);
                continue;
            }

            let color;
            switch (this.mode) {
                case 'monochromatic':
                    color = this.hslToHex(
                        baseHSL.h,
                        baseHSL.s + (Math.random() * 20 - 10),
                        20 + (i * (60 / this.colorCount))
                    );
                    break;

                case 'analogous':
                    const analogousOffset = 30;
                    const analogousHue = baseHSL.h + ((i - Math.floor(this.colorCount / 2)) * analogousOffset);
                    color = this.hslToHex(
                        (analogousHue + 360) % 360,
                        50 + Math.random() * 30,
                        40 + Math.random() * 30
                    );
                    break;

                case 'complementary':
                    const compHue = i % 2 === 0 ? baseHSL.h : (baseHSL.h + 180) % 360;
                    color = this.hslToHex(
                        compHue + (Math.random() * 20 - 10),
                        50 + Math.random() * 30,
                        30 + (i * (40 / this.colorCount))
                    );
                    break;

                case 'triadic':
                    const triadicHue = (baseHSL.h + (i * 120)) % 360;
                    color = this.hslToHex(
                        triadicHue + (Math.random() * 20 - 10),
                        50 + Math.random() * 30,
                        40 + Math.random() * 30
                    );
                    break;

                case 'split':
                    const splitOffsets = [0, 150, 210];
                    const splitHue = (baseHSL.h + splitOffsets[i % 3]) % 360;
                    color = this.hslToHex(
                        splitHue + (Math.random() * 20 - 10),
                        50 + Math.random() * 30,
                        30 + (i * (40 / this.colorCount))
                    );
                    break;

                default: // random
                    color = this.generateRandomColor();
            }

            newPalette.push(color);
        }

        this.currentPalette = newPalette;
        this.renderPalette();
    }

    renderPalette() {
        const container = document.getElementById('palette');
        container.innerHTML = this.currentPalette.map((color, index) => {
            const isLight = this.isLightColor(color);
            const textColor = isLight ? '#000' : '#fff';
            const isLocked = this.lockedColors.has(index);

            return `
                <div class="color-swatch" style="background: ${color}; color: ${textColor}" data-index="${index}" data-color="${color}">
                    <button class="lock-btn ${isLocked ? 'locked' : ''}" data-index="${index}" title="${isLocked ? 'Unlock' : 'Lock'}">
                        <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2">
                            ${isLocked
                                ? '<rect x="3" y="11" width="18" height="11" rx="2" ry="2"></rect><path d="M7 11V7a5 5 0 0 1 10 0v4"></path>'
                                : '<rect x="3" y="11" width="18" height="11" rx="2" ry="2"></rect><path d="M7 11V7a5 5 0 0 1 9.9-1"></path>'
                            }
                        </svg>
                    </button>
                    <div class="color-info">
                        <span class="color-hex">${color.toUpperCase()}</span>
                        <span class="color-name">${this.getColorName(color)}</span>
                    </div>
                </div>
            `;
        }).join('');

        // Event listeners
        container.querySelectorAll('.color-swatch').forEach(swatch => {
            swatch.addEventListener('click', (e) => {
                if (!e.target.closest('.lock-btn')) {
                    this.copyColor(swatch.dataset.color);
                }
            });
        });

        container.querySelectorAll('.lock-btn').forEach(btn => {
            btn.addEventListener('click', (e) => {
                e.stopPropagation();
                const index = parseInt(btn.dataset.index);
                if (this.lockedColors.has(index)) {
                    this.lockedColors.delete(index);
                } else {
                    this.lockedColors.add(index);
                }
                this.renderPalette();
            });
        });
    }

    copyColor(color) {
        navigator.clipboard.writeText(color).then(() => {
            this.showToast(`Copied ${color.toUpperCase()}`);
        });
    }

    // Image Color Extraction
    extractColors(imageData) {
        const colorMap = new Map();
        const data = imageData.data;
        const step = 4; // Sample every 4th pixel for performance

        for (let i = 0; i < data.length; i += 4 * step) {
            const r = Math.round(data[i] / 32) * 32;
            const g = Math.round(data[i + 1] / 32) * 32;
            const b = Math.round(data[i + 2] / 32) * 32;

            const key = `${r},${g},${b}`;
            colorMap.set(key, (colorMap.get(key) || 0) + 1);
        }

        // Sort by frequency and get top colors
        const sortedColors = Array.from(colorMap.entries())
            .sort((a, b) => b[1] - a[1])
            .slice(0, 8);

        const totalPixels = sortedColors.reduce((sum, [, count]) => sum + count, 0);

        return sortedColors.map(([color, count]) => {
            const [r, g, b] = color.split(',').map(Number);
            const hex = `#${r.toString(16).padStart(2, '0')}${g.toString(16).padStart(2, '0')}${b.toString(16).padStart(2, '0')}`;
            return {
                hex,
                percentage: Math.round((count / totalPixels) * 100)
            };
        });
    }

    // Contrast Checker
    updateContrastChecker() {
        const fgColor = document.getElementById('fg-color').value;
        const bgColor = document.getElementById('bg-color').value;

        // Update preview
        const preview = document.getElementById('contrast-preview');
        preview.style.backgroundColor = bgColor;
        preview.style.color = fgColor;

        // Calculate contrast ratio
        const ratio = this.getContrastRatio(fgColor, bgColor);
        document.getElementById('contrast-ratio').textContent = ratio.toFixed(2) + ':1';

        // WCAG results
        const results = {
            'wcag-aa-normal': ratio >= 4.5,
            'wcag-aa-large': ratio >= 3,
            'wcag-aaa-normal': ratio >= 7,
            'wcag-aaa-large': ratio >= 4.5
        };

        Object.entries(results).forEach(([id, passes]) => {
            const el = document.getElementById(id);
            const status = el.querySelector('.wcag-status');
            status.textContent = passes ? 'Pass' : 'Fail';
            status.className = `wcag-status ${passes ? 'pass' : 'fail'}`;
        });
    }

    // Saved Palettes
    loadSavedPalettes() {
        const saved = localStorage.getItem('colorcraft_palettes');
        return saved ? JSON.parse(saved) : [];
    }

    savePalette() {
        this.savedPalettes.unshift({
            id: Date.now(),
            colors: [...this.currentPalette],
            date: new Date().toISOString()
        });
        localStorage.setItem('colorcraft_palettes', JSON.stringify(this.savedPalettes));
        this.renderSavedPalettes();
        this.showToast('Palette saved!');
    }

    deletePalette(id) {
        this.savedPalettes = this.savedPalettes.filter(p => p.id !== id);
        localStorage.setItem('colorcraft_palettes', JSON.stringify(this.savedPalettes));
        this.renderSavedPalettes();
    }

    loadPalette(id) {
        const palette = this.savedPalettes.find(p => p.id === id);
        if (palette) {
            this.currentPalette = [...palette.colors];
            this.colorCount = palette.colors.length;
            document.getElementById('color-count').value = this.colorCount;
            document.getElementById('color-count-value').textContent = this.colorCount;
            this.lockedColors.clear();
            this.renderPalette();

            // Switch to generator tab
            this.switchTab('generator');
            this.showToast('Palette loaded!');
        }
    }

    renderSavedPalettes() {
        const container = document.getElementById('saved-palettes');

        if (this.savedPalettes.length === 0) {
            container.innerHTML = '<p class="empty-state">No saved palettes yet. Generate and save some!</p>';
            return;
        }

        container.innerHTML = this.savedPalettes.map(palette => `
            <div class="saved-palette-card">
                <div class="saved-palette-colors">
                    ${palette.colors.map(color => `<div style="background: ${color}"></div>`).join('')}
                </div>
                <div class="saved-palette-info">
                    <span class="saved-palette-date">${new Date(palette.date).toLocaleDateString()}</span>
                    <div class="saved-palette-actions">
                        <button class="load-btn" data-id="${palette.id}" title="Load Palette">
                            <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2">
                                <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"></path>
                                <polyline points="7 10 12 15 17 10"></polyline>
                                <line x1="12" y1="15" x2="12" y2="3"></line>
                            </svg>
                        </button>
                        <button class="delete" data-id="${palette.id}" title="Delete">
                            <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2">
                                <polyline points="3 6 5 6 21 6"></polyline>
                                <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"></path>
                            </svg>
                        </button>
                    </div>
                </div>
            </div>
        `).join('');

        // Event listeners
        container.querySelectorAll('.load-btn').forEach(btn => {
            btn.addEventListener('click', () => this.loadPalette(parseInt(btn.dataset.id)));
        });

        container.querySelectorAll('.delete').forEach(btn => {
            btn.addEventListener('click', () => this.deletePalette(parseInt(btn.dataset.id)));
        });
    }

    // Export Functions
    exportCSS() {
        const css = `:root {\n${this.currentPalette.map((color, i) =>
            `  --color-${i + 1}: ${color};`
        ).join('\n')}\n}`;

        navigator.clipboard.writeText(css).then(() => {
            this.showToast('CSS copied to clipboard!');
        });
    }

    exportJSON() {
        const json = JSON.stringify({
            palette: this.currentPalette,
            mode: this.mode,
            baseColor: this.baseColor
        }, null, 2);

        navigator.clipboard.writeText(json).then(() => {
            this.showToast('JSON copied to clipboard!');
        });
    }

    // UI Helpers
    switchTab(tabName) {
        document.querySelectorAll('.nav-tab').forEach(tab => {
            tab.classList.toggle('active', tab.dataset.tab === tabName);
        });

        document.querySelectorAll('.tab-content').forEach(content => {
            content.classList.toggle('active', content.id === `tab-${tabName}`);
        });
    }

    showToast(message) {
        const toast = document.getElementById('toast');
        toast.textContent = message;
        toast.classList.add('active');
        setTimeout(() => toast.classList.remove('active'), 2000);
    }

    // Event Listeners
    setupEventListeners() {
        // Tab navigation
        document.querySelectorAll('.nav-tab').forEach(tab => {
            tab.addEventListener('click', () => this.switchTab(tab.dataset.tab));
        });

        // Generate button
        document.getElementById('random-btn').addEventListener('click', () => {
            this.generatePalette();
        });

        // Spacebar to generate
        document.addEventListener('keydown', (e) => {
            if (e.code === 'Space' && e.target.tagName !== 'INPUT' && e.target.tagName !== 'TEXTAREA') {
                e.preventDefault();
                this.generatePalette();
            }
        });

        // Mode buttons
        document.querySelectorAll('.mode-btn').forEach(btn => {
            btn.addEventListener('click', () => {
                document.querySelectorAll('.mode-btn').forEach(b => b.classList.remove('active'));
                btn.classList.add('active');
                this.mode = btn.dataset.mode;
                this.generatePalette();
            });
        });

        // Base color
        document.getElementById('base-color').addEventListener('input', (e) => {
            this.baseColor = e.target.value;
            document.getElementById('base-color-text').value = e.target.value;
            if (this.mode !== 'random') this.generatePalette();
        });

        document.getElementById('base-color-text').addEventListener('input', (e) => {
            if (/^#[0-9A-Fa-f]{6}$/.test(e.target.value)) {
                this.baseColor = e.target.value;
                document.getElementById('base-color').value = e.target.value;
                if (this.mode !== 'random') this.generatePalette();
            }
        });

        // Color count
        document.getElementById('color-count').addEventListener('input', (e) => {
            this.colorCount = parseInt(e.target.value);
            document.getElementById('color-count-value').textContent = this.colorCount;
            this.lockedColors.clear();
            this.generatePalette();
        });

        // Save palette
        document.getElementById('save-palette-btn').addEventListener('click', () => this.savePalette());

        // Export buttons
        document.getElementById('export-css-btn').addEventListener('click', () => this.exportCSS());
        document.getElementById('export-json-btn').addEventListener('click', () => this.exportJSON());

        // Image upload
        const uploadArea = document.getElementById('upload-area');
        const imageInput = document.getElementById('image-input');

        uploadArea.addEventListener('click', () => imageInput.click());

        uploadArea.addEventListener('dragover', (e) => {
            e.preventDefault();
            uploadArea.style.borderColor = 'var(--accent-primary)';
        });

        uploadArea.addEventListener('dragleave', () => {
            uploadArea.style.borderColor = 'var(--border-color)';
        });

        uploadArea.addEventListener('drop', (e) => {
            e.preventDefault();
            uploadArea.style.borderColor = 'var(--border-color)';
            const file = e.dataTransfer.files[0];
            if (file && file.type.startsWith('image/')) {
                this.processImage(file);
            }
        });

        imageInput.addEventListener('change', (e) => {
            const file = e.target.files[0];
            if (file) this.processImage(file);
        });

        // Use extracted palette
        document.getElementById('use-extracted-btn').addEventListener('click', () => {
            const extractedColors = document.querySelectorAll('.extracted-color');
            this.currentPalette = Array.from(extractedColors).map(el => el.dataset.color).slice(0, 5);
            this.colorCount = this.currentPalette.length;
            document.getElementById('color-count').value = this.colorCount;
            document.getElementById('color-count-value').textContent = this.colorCount;
            this.lockedColors.clear();
            this.renderPalette();
            this.switchTab('generator');
            this.showToast('Palette applied!');
        });

        // Contrast checker
        ['fg-color', 'bg-color'].forEach(id => {
            const colorInput = document.getElementById(id);
            const textInput = document.getElementById(`${id}-text`);

            colorInput.addEventListener('input', (e) => {
                textInput.value = e.target.value;
                this.updateContrastChecker();
            });

            textInput.addEventListener('input', (e) => {
                if (/^#[0-9A-Fa-f]{6}$/.test(e.target.value)) {
                    colorInput.value = e.target.value;
                    this.updateContrastChecker();
                }
            });
        });

        document.getElementById('swap-colors-btn').addEventListener('click', () => {
            const fgColor = document.getElementById('fg-color');
            const bgColor = document.getElementById('bg-color');
            const fgText = document.getElementById('fg-color-text');
            const bgText = document.getElementById('bg-color-text');

            [fgColor.value, bgColor.value] = [bgColor.value, fgColor.value];
            [fgText.value, bgText.value] = [bgText.value, fgText.value];
            this.updateContrastChecker();
        });

        // Clear saved palettes
        document.getElementById('clear-saved-btn').addEventListener('click', () => {
            if (confirm('Delete all saved palettes?')) {
                this.savedPalettes = [];
                localStorage.removeItem('colorcraft_palettes');
                this.renderSavedPalettes();
            }
        });
    }

    processImage(file) {
        const reader = new FileReader();
        reader.onload = (e) => {
            const img = new Image();
            img.onload = () => {
                const canvas = document.getElementById('image-canvas');
                const ctx = canvas.getContext('2d');

                // Scale down for performance
                const maxSize = 200;
                const scale = Math.min(maxSize / img.width, maxSize / img.height);
                canvas.width = img.width * scale;
                canvas.height = img.height * scale;

                ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
                const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);

                const colors = this.extractColors(imageData);
                this.renderExtractedColors(colors);

                document.getElementById('preview-image').src = e.target.result;
                document.getElementById('image-preview-section').style.display = 'grid';
            };
            img.src = e.target.result;
        };
        reader.readAsDataURL(file);
    }

    renderExtractedColors(colors) {
        const container = document.getElementById('extracted-palette');
        container.innerHTML = colors.map(({ hex, percentage }) => `
            <div class="extracted-color" data-color="${hex}">
                <div class="extracted-color-preview" style="background: ${hex}"></div>
                <div class="extracted-color-info">
                    <span class="extracted-color-hex">${hex.toUpperCase()}</span>
                    <span class="extracted-color-percent">${percentage}%</span>
                </div>
            </div>
        `).join('');

        container.querySelectorAll('.extracted-color').forEach(el => {
            el.addEventListener('click', () => this.copyColor(el.dataset.color));
        });
    }
}

// Initialize
document.addEventListener('DOMContentLoaded', () => {
    new ColorCraft();
});
