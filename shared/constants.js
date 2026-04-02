(function attachConstants(root, factory) {
    const api = factory();

    root.SteamCurrencyConverter = root.SteamCurrencyConverter || {};
    root.SteamCurrencyConverter.constants = api;

    if (typeof module !== 'undefined' && module.exports) {
        module.exports = api;
    }
})(typeof globalThis !== 'undefined' ? globalThis : this, function createConstants() {
    const SOURCE_CURRENCY = 'USD';
    const DEFAULT_TARGET_CURRENCY = 'TRY';
    const DEFAULT_LANGUAGE = 'tr';
    const STORAGE_KEY = 'settings';
    const AVAILABLE_LANGUAGES = ['tr', 'en'];
    const SOURCE_CURRENCY_OPTIONS = ['USD', 'EUR', 'GBP', 'TRY', 'KR'];
    const TARGET_CURRENCY_OPTIONS = ['TRY', 'USD', 'EUR', 'GBP', 'KR', 'CUSTOM'];
    const DATASET_KEYS = Object.freeze({
        originalHtml: 'scOriginalHtml',
        renderedHtml: 'scRenderedHtml'
    });
    const DEFAULT_CUSTOM_TARGET = Object.freeze({
        code: 'CUSTOM',
        label: 'Custom',
        symbol: '¤',
        position: 'prefix',
        decimals: 2
    });

    const DEFAULT_SETTINGS = Object.freeze({
        language: DEFAULT_LANGUAGE,
        sourceCurrency: SOURCE_CURRENCY,
        targetCurrency: DEFAULT_TARGET_CURRENCY,
        customTarget: DEFAULT_CUSTOM_TARGET,
        rates: Object.freeze({
            TRY: 39
        }),
        ui: Object.freeze({
            showSteamFloatingButton: true,
            showSteamDbHeaderButton: true
        })
    });

    return Object.freeze({
        SOURCE_CURRENCY,
        DEFAULT_TARGET_CURRENCY,
        DEFAULT_LANGUAGE,
        STORAGE_KEY,
        AVAILABLE_LANGUAGES,
        SOURCE_CURRENCY_OPTIONS,
        TARGET_CURRENCY_OPTIONS,
        DATASET_KEYS,
        DEFAULT_CUSTOM_TARGET,
        DEFAULT_SETTINGS
    });
});