(function () {
    const storageKey = 'theme';

    function isDark() {
        return localStorage.getItem(storageKey) !== 'light';
    }

    function apply() {
        const dark = isDark();
        document.documentElement.classList.toggle('dark', dark);
        document.querySelectorAll('[data-theme-icon]').forEach(icon => {
            icon.className = dark
                ? 'fa-solid fa-moon text-amber-400'
                : 'fa-solid fa-sun text-amber-500';
        });
        document.querySelectorAll('[data-theme-toggle]').forEach(button => {
            button.setAttribute('aria-label', dark ? 'Switch to light mode' : 'Switch to dark mode');
        });
        return dark;
    }

    window.toggleOmenTheme = function () {
        localStorage.setItem(storageKey, isDark() ? 'light' : 'dark');
        apply();
    };

    window.OmenLogTheme = { apply };
    apply();
})();
