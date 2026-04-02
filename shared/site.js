(function attachSite(root, factory) {
    const api = factory(root);

    root.SteamCurrencyConverter = root.SteamCurrencyConverter || {};
    root.SteamCurrencyConverter.site = api;

    if (typeof module !== 'undefined' && module.exports) {
        module.exports = api;
    }
})(typeof globalThis !== 'undefined' ? globalThis : this, function createSite(root) {
    function detectSite(hostname) {
        const safeHostname = String(hostname || (root.location && root.location.hostname) || '').toLowerCase();

        if (safeHostname === 'store.steampowered.com') {
            return 'steam';
        }

        if (safeHostname === 'steamdb.info') {
            return 'steamdb';
        }

        return 'unknown';
    }

    function openOptionsPage() {
        if (root.chrome && root.chrome.runtime && typeof root.chrome.runtime.openOptionsPage === 'function') {
            root.chrome.runtime.openOptionsPage();
            return;
        }

        if (root.chrome && root.chrome.runtime && typeof root.chrome.runtime.sendMessage === 'function') {
            root.chrome.runtime.sendMessage({ type: 'steam-currency-converter:open-options' });
            return;
        }

        const url = root.chrome && root.chrome.runtime && root.chrome.runtime.getURL
            ? root.chrome.runtime.getURL('options.html')
            : 'options.html';

        root.open(url, '_blank', 'noopener');
    }

    return Object.freeze({
        detectSite,
        openOptionsPage
    });
});