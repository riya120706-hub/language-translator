/**
 * LINGUATRANSLATE - AUTH JS MODULE
 * Password visibility toggle & interactive form UX
 */

document.addEventListener('DOMContentLoaded', () => {
    // Password toggle buttons
    const toggleBtns = document.querySelectorAll('.toggle-password');

    toggleBtns.forEach(btn => {
        btn.addEventListener('click', () => {
            const targetId = btn.getAttribute('data-target');
            const input = document.getElementById(targetId);
            const icon = btn.querySelector('i');

            if (input && icon) {
                if (input.type === 'password') {
                    input.type = 'text';
                    icon.classList.remove('fa-eye');
                    icon.classList.add('fa-eye-slash');
                } else {
                    input.type = 'password';
                    icon.classList.remove('fa-eye-slash');
                    icon.classList.add('fa-eye');
                }
            }
        });
    });

    // Registration Password Matching Validation
    const registerForm = document.getElementById('register-form');
    if (registerForm) {
        registerForm.addEventListener('submit', (e) => {
            const pwd = document.getElementById('password').value;
            const confirmPwd = document.getElementById('confirm_password').value;

            if (pwd !== confirmPwd) {
                e.preventDefault();
                if (window.showToast) {
                    window.showToast("Passwords do not match. Please verify both password fields.", "error");
                }
            }
        });
    }
});
