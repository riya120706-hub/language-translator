/**
 * LINGUATRANSLATE - MAIN JS MODULE
 * Global utilities, theme switcher, toast notifications, mobile sidebar toggles
 */

document.addEventListener('DOMContentLoaded', () => {
    // ---------------- Theme Toggle Logic ----------------
    const themeButtons = document.querySelectorAll('.theme-toggle-btn');
    
    function setTheme(theme) {
        document.documentElement.setAttribute('data-theme', theme);
        localStorage.setItem('lingua_theme', theme);

        // Update settings page toggle checkbox if present
        const settingsToggle = document.getElementById('settings-theme-toggle');
        if (settingsToggle) {
            settingsToggle.checked = (theme === 'dark');
        }
    }

    themeButtons.forEach(btn => {
        btn.addEventListener('click', () => {
            const currentTheme = document.documentElement.getAttribute('data-theme') || 'light';
            const newTheme = currentTheme === 'light' ? 'dark' : 'light';
            setTheme(newTheme);
        });
    });

    // ---------------- Mobile Sidebar Toggle ----------------
    const hamburgerBtn = document.getElementById('hamburger-btn');
    const mobileCloseBtn = document.getElementById('mobile-close-btn');
    const sidebar = document.getElementById('sidebar');
    const sidebarOverlay = document.getElementById('sidebar-overlay');

    if (hamburgerBtn && sidebar && sidebarOverlay) {
        hamburgerBtn.addEventListener('click', () => {
            sidebar.classList.add('active');
            sidebarOverlay.classList.add('active');
        });

        const closeSidebar = () => {
            sidebar.classList.remove('active');
            sidebarOverlay.classList.remove('active');
        };

        if (mobileCloseBtn) mobileCloseBtn.addEventListener('click', closeSidebar);
        sidebarOverlay.addEventListener('click', closeSidebar);
    }

    // ---------------- Toast Notification Manager ----------------
    window.showToast = function(message, category = 'info') {
        let container = document.getElementById('toast-container');
        if (!container) {
            container = document.createElement('div');
            container.id = 'toast-container';
            container.className = 'toast-container';
            document.body.appendChild(container);
        }

        const toast = document.createElement('div');
        toast.className = `toast toast-${category}`;

        let iconClass = 'fa-circle-info';
        if (category === 'success') iconClass = 'fa-circle-check';
        else if (category === 'error') iconClass = 'fa-circle-xmark';
        else if (category === 'warning') iconClass = 'fa-triangle-exclamation';

        toast.innerHTML = `
            <div class="toast-icon"><i class="fa-solid ${iconClass}"></i></div>
            <div class="toast-message">${message}</div>
            <button class="toast-close" onclick="this.parentElement.remove()">&times;</button>
        `;

        container.appendChild(toast);

        // Auto remove toast after 4.5 seconds
        setTimeout(() => {
            toast.style.animation = 'toastIn 0.3s ease reverse forwards';
            setTimeout(() => toast.remove(), 300);
        }, 4500);
    };

    // Auto dismiss flashed toasts on load
    const initialToasts = document.querySelectorAll('.toast');
    initialToasts.forEach(toast => {
        setTimeout(() => {
            toast.style.animation = 'toastIn 0.3s ease reverse forwards';
            setTimeout(() => toast.remove(), 300);
        }, 4500);
    });
});
