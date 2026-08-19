/**
 * LINGUATRANSLATE - HISTORY JS MODULE
 * Fetches, filters, searches, plays audio for, and deletes translation history records
 */

document.addEventListener('DOMContentLoaded', () => {
    const historyContainer = document.getElementById('history-list-container');
    const searchInput = document.getElementById('history-search');
    const langFilter = document.getElementById('history-filter-lang');
    const sortSelect = document.getElementById('history-sort');
    const clearAllBtn = document.getElementById('clear-all-btn');
    const confirmModal = document.getElementById('confirm-modal');
    const modalCancelBtn = document.getElementById('modal-cancel-btn');
    const modalConfirmBtn = document.getElementById('modal-confirm-btn');

    if (!historyContainer) return; // Exit if not on history page

    let historyData = [];

    // Language Code to BCP 47 Speech Voice Locales mapping
    const LANG_VOICE_MAP = {
        'en': 'en-US', 'hi': 'hi-IN', 'te': 'te-IN', 'ta': 'ta-IN',
        'kn': 'kn-IN', 'ml': 'ml-IN', 'bn': 'bn-IN', 'mr': 'mr-IN',
        'gu': 'gu-IN', 'pa': 'pa-IN', 'ur': 'ur-PK', 'fr': 'fr-FR',
        'de': 'de-DE', 'es': 'es-ES', 'it': 'it-IT', 'pt': 'pt-PT',
        'ja': 'ja-JP', 'ko': 'ko-KR', 'zh': 'zh-CN', 'ar': 'ar-SA',
        'ru': 'ru-RU'
    };

    // ---------------- Fetch History Data ----------------
    async function loadHistory() {
        try {
            const response = await fetch('/api/history');
            const result = await response.json();

            if (result.success) {
                historyData = result.data || [];
                renderHistory();
            } else {
                historyContainer.innerHTML = `<div class="empty-state"><h4>Failed to load history</h4></div>`;
            }
        } catch (err) {
            console.error("Error fetching history:", err);
            historyContainer.innerHTML = `<div class="empty-state"><h4>Error loading history</h4></div>`;
        }
    }

    // ---------------- Render & Filter Logic ----------------
    function renderHistory() {
        const searchTerm = searchInput ? searchInput.value.toLowerCase().trim() : '';
        const selectedLang = langFilter ? langFilter.value : 'all';
        const sortOrder = sortSelect ? sortSelect.value : 'newest';

        // Filter
        let filtered = historyData.filter(item => {
            const matchesSearch = item.original_text.toLowerCase().includes(searchTerm) || 
                                  item.translated_text.toLowerCase().includes(searchTerm);
            const matchesLang = (selectedLang === 'all') || (item.target_language === selectedLang);
            return matchesSearch && matchesLang;
        });

        // Sort
        filtered.sort((a, b) => {
            const dateA = new Date(a.created_at);
            const dateB = new Date(b.created_at);
            return sortOrder === 'oldest' ? dateA - dateB : dateB - dateA;
        });

        // Enable / Disable Clear All Button
        if (clearAllBtn) {
            clearAllBtn.disabled = (historyData.length === 0);
        }

        if (filtered.length === 0) {
            historyContainer.innerHTML = `
                <div class="empty-state">
                    <div class="empty-icon"><i class="fa-solid fa-clock-rotate-left"></i></div>
                    <h4>No translations found</h4>
                    <p>${historyData.length === 0 ? "No translations yet. Start translating to build your history." : "No records match your search or filter criteria."}</p>
                </div>
            `;
            return;
        }

        historyContainer.innerHTML = filtered.map(item => `
            <div class="history-card-item" id="history-item-${item.id}">
                <div class="history-card-header">
                    <div class="lang-badge-group">
                        <span class="lang-badge source">${item.source_language.toUpperCase()}</span>
                        <i class="fa-solid fa-right-long arrow-icon"></i>
                        <span class="lang-badge target">${item.target_language.toUpperCase()}</span>
                    </div>
                    <div class="flex-between gap-12" style="gap:16px;">
                        <span class="recent-time"><i class="fa-regular fa-clock"></i> ${item.created_at_formatted}</span>
                        <button class="btn-icon text-danger delete-item-btn" data-id="${item.id}" title="Delete Translation">
                            <i class="fa-solid fa-trash-can"></i>
                        </button>
                    </div>
                </div>

                <div class="recent-item-body">
                    <div class="text-box original">
                        <span class="box-label">Original</span>
                        <p>${escapeHtml(item.original_text)}</p>
                    </div>
                    <div class="text-box translated">
                        <span class="box-label">Translated</span>
                        <p>${escapeHtml(item.translated_text)}</p>
                    </div>
                </div>

                <div class="history-card-actions margin-top-sm">
                    <button class="btn-action copy-history-btn" data-text="${escapeAttribute(item.translated_text)}">
                        <i class="fa-regular fa-copy"></i> Copy
                    </button>
                    <button class="btn-action listen-history-btn" data-text="${escapeAttribute(item.translated_text)}" data-lang="${item.target_language}">
                        <i class="fa-solid fa-volume-high"></i> Listen
                    </button>
                </div>
            </div>
        `).join('');

        attachItemEventListeners();
    }

    // Escape HTML to prevent XSS
    function escapeHtml(text) {
        const div = document.createElement('div');
        div.textContent = text;
        return div.innerHTML;
    }

    function escapeAttribute(text) {
        return text.replace(/"/g, '&quot;');
    }

    // ---------------- Item Actions (Copy, TTS, Delete) ----------------
    function attachItemEventListeners() {
        // Delete Single Item
        document.querySelectorAll('.delete-item-btn').forEach(btn => {
            btn.addEventListener('click', async (e) => {
                const itemId = btn.getAttribute('data-id');
                try {
                    const res = await fetch(`/api/history/${itemId}`, { method: 'DELETE' });
                    const data = await res.json();
                    if (data.success) {
                        historyData = historyData.filter(item => item.id !== parseInt(itemId));
                        renderHistory();
                        if (window.showToast) window.showToast("Translation deleted.", "info");
                    } else {
                        if (window.showToast) window.showToast(data.error || "Failed to delete item.", "error");
                    }
                } catch (err) {
                    console.error("Delete error:", err);
                }
            });
        });

        // Copy Item Text
        document.querySelectorAll('.copy-history-btn').forEach(btn => {
            btn.addEventListener('click', () => {
                const text = btn.getAttribute('data-text');
                navigator.clipboard.writeText(text).then(() => {
                    const origHtml = btn.innerHTML;
                    btn.innerHTML = '<i class="fa-solid fa-check"></i> Copied!';
                    setTimeout(() => btn.innerHTML = origHtml, 2000);
                    if (window.showToast) window.showToast("Copied to clipboard!", "success");
                });
            });
        });

        // Listen Item Speech
        document.querySelectorAll('.listen-history-btn').forEach(btn => {
            btn.addEventListener('click', () => {
                const text = btn.getAttribute('data-text');
                const lang = btn.getAttribute('data-lang');
                if (!('speechSynthesis' in window)) return;

                window.speechSynthesis.cancel();
                const utterance = new SpeechSynthesisUtterance(text);
                utterance.lang = LANG_VOICE_MAP[lang] || 'en-US';
                const customRate = localStorage.getItem('lingua_tts_rate') || '1.0';
                utterance.rate = parseFloat(customRate);
                window.speechSynthesis.speak(utterance);
            });
        });
    }

    // Filter event listeners
    if (searchInput) searchInput.addEventListener('input', renderHistory);
    if (langFilter) langFilter.addEventListener('change', renderHistory);
    if (sortSelect) sortSelect.addEventListener('change', renderHistory);

    // ---------------- Clear All Modal Logic ----------------
    if (clearAllBtn && confirmModal && modalCancelBtn && modalConfirmBtn) {
        clearAllBtn.addEventListener('click', () => confirmModal.classList.remove('hidden'));
        modalCancelBtn.addEventListener('click', () => confirmModal.classList.add('hidden'));

        modalConfirmBtn.addEventListener('click', async () => {
            try {
                const res = await fetch('/api/history/clear', { method: 'POST' });
                const data = await res.json();
                if (data.success) {
                    historyData = [];
                    renderHistory();
                    confirmModal.classList.add('hidden');
                    if (window.showToast) window.showToast("All translation history cleared.", "success");
                } else {
                    if (window.showToast) window.showToast(data.error || "Failed to clear history.", "error");
                }
            } catch (err) {
                console.error("Clear history error:", err);
            }
        });
    }

    // Initial load
    loadHistory();
});
