(function attachCurrency(root, factory) {
    const api = factory(root);

    root.SteamCurrencyConverter = root.SteamCurrencyConverter || {};
    root.SteamCurrencyConverter.currency = api;

    if (typeof module !== 'undefined' && module.exports) {
        module.exports = api;
    }
})(typeof globalThis !== 'undefined' ? globalThis : this, function createCurrency(root) {
    const constants = root.SteamCurrencyConverter && root.SteamCurrencyConverter.constants;

    const CURRENCIES = Object.freeze({
        USD: Object.freeze({
            code: 'USD',
            symbol: '$',
            names: Object.freeze({
                tr: 'Amerikan dolari',
                en: 'US Dollar'
            }),
            locales: Object.freeze({
                tr: 'tr-TR',
                en: 'en-US'
            }),
            parseMarkers: Object.freeze(['$', 'USD']),
            parsePosition: 'prefix',
            formatMode: 'intl',
            intlCurrency: 'USD',
            decimals: 2
        }),
        TRY: Object.freeze({
            code: 'TRY',
            symbol: '₺',
            names: Object.freeze({
                tr: 'Turk lirasi',
                en: 'Turkish Lira'
            }),
            locales: Object.freeze({
                tr: 'tr-TR',
                en: 'en-US'
            }),
            parseMarkers: Object.freeze(['₺', 'TRY', 'TL']),
            parsePosition: 'prefix',
            formatMode: 'intl',
            intlCurrency: 'TRY',
            decimals: 2
        }),
        EUR: Object.freeze({
            code: 'EUR',
            symbol: '€',
            names: Object.freeze({
                tr: 'Euro',
                en: 'Euro'
            }),
            locales: Object.freeze({
                tr: 'tr-TR',
                en: 'de-DE'
            }),
            parseMarkers: Object.freeze(['€', 'EUR']),
            parsePosition: 'prefix',
            formatMode: 'intl',
            intlCurrency: 'EUR',
            decimals: 2
        }),
        GBP: Object.freeze({
            code: 'GBP',
            symbol: '£',
            names: Object.freeze({
                tr: 'Ingiliz sterlini',
                en: 'British Pound'
            }),
            locales: Object.freeze({
                tr: 'tr-TR',
                en: 'en-GB'
            }),
            parseMarkers: Object.freeze(['£', 'GBP']),
            parsePosition: 'prefix',
            formatMode: 'intl',
            intlCurrency: 'GBP',
            decimals: 2
        }),
        KR: Object.freeze({
            code: 'KR',
            symbol: 'kr',
            names: Object.freeze({
                tr: 'Krone',
                en: 'Krone'
            }),
            locales: Object.freeze({
                tr: 'tr-TR',
                en: 'nb-NO'
            }),
            parseMarkers: Object.freeze(['kr', 'KR']),
            parsePosition: 'suffix',
            formatMode: 'manual',
            symbolPosition: 'suffix',
            decimals: 2
        })
    });

    const SUPPORTED_PAIR_KEYS = Object.freeze({
        'USD:TRY': true
    });

    function getPairKey(sourceCurrency, targetCurrency) {
        return `${String(sourceCurrency || '').toUpperCase()}:${String(targetCurrency || '').toUpperCase()}`;
    }

    function isCustomTargetCode(currencyCode) {
        return String(currencyCode || '').toUpperCase() === 'CUSTOM';
    }

    function isBuiltInCurrency(currencyCode) {
        return Boolean(CURRENCIES[String(currencyCode || '').toUpperCase()]);
    }

    function isKnownCurrency(currencyCode) {
        return isBuiltInCurrency(currencyCode);
    }

    function getCurrencyMeta(currencyCode) {
        return CURRENCIES[String(currencyCode || '').toUpperCase()] || null;
    }

    function getCurrencyLabel(currencyCode, language, customTarget) {
        if (isCustomTargetCode(currencyCode)) {
            const safeCustomTarget = customTarget || constants.DEFAULT_CUSTOM_TARGET;
            return `${safeCustomTarget.label} (${safeCustomTarget.symbol})`;
        }

        const meta = getCurrencyMeta(currencyCode);
        const safeLanguage = language === 'en' ? 'en' : constants.DEFAULT_LANGUAGE;

        if (!meta) {
            return String(currencyCode || '').toUpperCase();
        }

        return `${meta.names[safeLanguage]} (${meta.code})`;
    }

    function isSupportedPair(sourceCurrency, targetCurrency) {
        return isValidSourceCurrency(sourceCurrency) && isValidTargetCurrency(targetCurrency);
    }

    function isValidSourceCurrency(currencyCode) {
        return constants.SOURCE_CURRENCY_OPTIONS.includes(String(currencyCode || '').toUpperCase());
    }

    function isValidTargetCurrency(currencyCode) {
        return constants.TARGET_CURRENCY_OPTIONS.includes(String(currencyCode || '').toUpperCase());
    }

    function getAvailableSourceCurrencies() {
        return constants.SOURCE_CURRENCY_OPTIONS.slice();
    }

    function getAvailableTargetCurrencies() {
        return constants.TARGET_CURRENCY_OPTIONS.slice();
    }

    return Object.freeze({
        CURRENCIES,
        getPairKey,
        isCustomTargetCode,
        isBuiltInCurrency,
        isKnownCurrency,
        getCurrencyMeta,
        getCurrencyLabel,
        isSupportedPair,
        isValidSourceCurrency,
        isValidTargetCurrency,
        getAvailableSourceCurrencies,
        getAvailableTargetCurrencies
    });
});