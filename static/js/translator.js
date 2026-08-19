/**
 * LINGUATRANSLATE - TRANSLATOR JS MODULE
 * Real-time AJAX Translation, Character Counter, Language Swap, Copy & TTS
 */

document.addEventListener('DOMContentLoaded', () => {
    const sourceLangSelect = document.getElementById('source-lang');
    const targetLangSelect = document.getElementById('target-lang');
    const sourceText = document.getElementById('source-text');
    const targetText = document.getElementById('target-text');
    const targetPlaceholder = document.getElementById('target-placeholder');
    const charCounter = document.getElementById('char-counter');
    const clearSourceBtn = document.getElementById('clear-source-btn');
    const clearTargetBtn = document.getElementById('clear-target-btn');
    const swapBtn = document.getElementById('swap-lang-btn');
    const translateBtn = document.getElementById('translate-btn');
    const copyBtn = document.getElementById('copy-btn');
    const copyText = document.getElementById('copy-text');
    const listenBtn = document.getElementById('listen-btn');
    const listenText = document.getElementById('listen-text');
    const loadingSpinner = document.getElementById('loading-spinner');

    if (!translateBtn || !sourceText) return; // Exit if not on translate page

    // Language Code to BCP 47 Speech Voice Locales mapping
    const LANG_VOICE_MAP = {
        'en': 'en-US', 'hi': 'hi-IN', 'te': 'te-IN', 'ta': 'ta-IN',
        'kn': 'kn-IN', 'ml': 'ml-IN', 'bn': 'bn-IN', 'mr': 'mr-IN',
        'gu': 'gu-IN', 'pa': 'pa-IN', 'ur': 'ur-PK', 'fr': 'fr-FR',
        'de': 'de-DE', 'es': 'es-ES', 'it': 'it-IT', 'pt': 'pt-PT',
        'ja': 'ja-JP', 'ko': 'ko-KR', 'zh': 'zh-CN', 'ar': 'ar-SA',
        'ru': 'ru-RU'
    };

    // ---------------- Character Counter ----------------
    function updateCharCount() {
        const len = sourceText.value.length;
        charCounter.textContent = `${len} / 5000`;
    }

    sourceText.addEventListener('input', updateCharCount);

    // ---------------- Clear Buttons ----------------
    clearSourceBtn.addEventListener('click', () => {
        sourceText.value = '';
        updateCharCount();
        sourceText.focus();
    });

    clearTargetBtn.addEventListener('click', () => {
        targetText.textContent = '';
        targetPlaceholder.classList.remove('hidden');
        copyBtn.disabled = true;
        listenBtn.disabled = true;
    });

    // ---------------- Language Swap ----------------
    swapBtn.addEventListener('click', () => {
        const srcVal = sourceLangSelect.value;
        const tgtVal = targetLangSelect.value;
        
        sourceLangSelect.value = tgtVal;
        targetLangSelect.value = srcVal;

        const currentTargetVal = targetText.textContent.trim();
        if (currentTargetVal) {
            sourceText.value = currentTargetVal;
            updateCharCount();
            performTranslation();
        }
    });

    // ---------------- Real Translation API Call ----------------
    async function performTranslation() {
        const text = sourceText.value.trim();
        const sourceLang = sourceLangSelect.value;
        const targetLang = targetLangSelect.value;

        if (!text) {
            if (window.showToast) window.showToast("Please enter text to translate.", "warning");
            sourceText.focus();
            return;
        }

        // Show loading state
        loadingSpinner.classList.remove('hidden');
        targetPlaceholder.classList.add('hidden');
        translateBtn.disabled = true;
        translateBtn.innerHTML = '<div class="spinner" style="width:18px;height:18px;border-width:2px;"></div> Translating...';

        try {
            const response = await fetch('/translate', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'Accept': 'application/json'
                },
                body: JSON.stringify({
                    text: text,
                    source: sourceLang,
                    target: targetLang
                })
            });

            const data = await response.json();

            if (data.success) {
                targetText.textContent = data.translated_text;
                targetPlaceholder.classList.add('hidden');
                copyBtn.disabled = false;
                listenBtn.disabled = false;
                if (window.showToast) window.showToast("Translation completed successfully.", "success");
            } else {
                if (window.showToast) window.showToast(data.error || "Translation failed. Please try again.", "error");
            }
        } catch (err) {
            console.error("Translation request error:", err);
            if (window.showToast) window.showToast("Network error. Could not connect to translation server.", "error");
        } finally {
            loadingSpinner.classList.add('hidden');
            translateBtn.disabled = false;
            translateBtn.innerHTML = '<i class="fa-solid fa-bolt"></i> Translate Text';
        }
    }

    translateBtn.addEventListener('click', performTranslation);

    // Ctrl+Enter keyboard shortcut for quick translation
    sourceText.addEventListener('keydown', (e) => {
        if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') {
            e.preventDefault();
            performTranslation();
        }
    });

    // ---------------- Copy Translation to Clipboard ----------------
    copyBtn.addEventListener('click', () => {
        const textToCopy = targetText.textContent;
        if (!textToCopy) return;

        navigator.clipboard.writeText(textToCopy).then(() => {
            copyText.textContent = 'Copied!';
            copyBtn.classList.add('active');
            if (window.showToast) window.showToast("Copied to clipboard!", "success");

            setTimeout(() => {
                copyText.textContent = 'Copy';
                copyBtn.classList.remove('active');
            }, 2000);
        }).catch(err => {
            console.error("Clipboard copy failed:", err);
            if (window.showToast) window.showToast("Failed to copy text.", "error");
        });
    });

    // ---------------- Text-To-Speech (Web Speech API) ----------------
    let synth = window.speechSynthesis;
    let isSpeaking = false;

    listenBtn.addEventListener('click', () => {
        const textToSpeak = targetText.textContent.trim();
        if (!textToSpeak) return;

        if (!('speechSynthesis' in window)) {
            if (window.showToast) window.showToast("Text-To-Speech is not supported in your browser.", "warning");
            return;
        }

        if (synth.speaking && isSpeaking) {
            synth.cancel();
            isSpeaking = false;
            listenText.textContent = 'Listen';
            listenBtn.innerHTML = '<i class="fa-solid fa-volume-high"></i> <span>Listen</span>';
            return;
        }

        const utterance = new SpeechSynthesisUtterance(textToSpeak);
        const targetLang = targetLangSelect.value;
        const locale = LANG_VOICE_MAP[targetLang] || 'en-US';
        utterance.lang = locale;

        // Custom rate from user settings if set
        const customRate = localStorage.getItem('lingua_tts_rate') || '1.0';
        utterance.rate = parseFloat(customRate);

        utterance.onstart = () => {
            isSpeaking = true;
            listenBtn.innerHTML = '<i class="fa-solid fa-square"></i> <span>Speaking...</span>';
        };

        utterance.onend = () => {
            isSpeaking = false;
            listenBtn.innerHTML = '<i class="fa-solid fa-volume-high"></i> <span>Listen</span>';
        };

        utterance.onerror = (e) => {
            console.error("Speech synthesis error:", e);
            isSpeaking = false;
            listenBtn.innerHTML = '<i class="fa-solid fa-volume-high"></i> <span>Listen</span>';
        };

        synth.speak(utterance);
    });
});
