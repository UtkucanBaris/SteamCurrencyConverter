(function attachFormat(root, factory) {
    const api = factory(root);

    root.SteamCurrencyConverter = root.SteamCurrencyConverter || {};
    root.SteamCurrencyConverter.format = api;

    if (typeof module !== 'undefined' && module.exports) {
        module.exports = api;
    }
})(typeof globalThis !== 'undefined' ? globalThis : this, function createFormat(root) {
    const currency = root.SteamCurrencyConverter && root.SteamCurrencyConverter.currency;

    function escapeRegExp(value) {
        return String(value).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    }

    function containsInjectedPriceMarkup(value) {
        if (typeof value !== 'string') {
            return false;
        }

        return /sc-(?:converted|original)-price/.test(value);
    }

    function hasInvalidMinusPlacement(value) {
        const minusMatches = String(value).match(/-/g) || [];

        return minusMatches.length > 1 || (minusMatches.length === 1 && !String(value).startsWith('-'));
    }

    function isDigitsOnly(value) {
        return /^\d+$/.test(value);
    }

    function hasValidThousandsGrouping(value, separator) {
        const parts = String(value).split(separator);

        if (parts.length === 0 || parts.some((part) => !part)) {
            return false;
        }

        if (!/^\d{1,3}$/.test(parts[0])) {
            return false;
        }

        return parts.slice(1).every((part) => /^\d{3}$/.test(part));
    }

    function toCanonicalNumericString(value, options) {
        const formatOptions = options || {};
        const trimmed = String(value || '')
            .trim()
            .replace(/\s+/g, '')
            .replace(/[^0-9,.-]/g, '');

        if (!trimmed || !/[0-9]/.test(trimmed) || hasInvalidMinusPlacement(trimmed) || /[.,]{2,}/.test(trimmed)) {
            return '';
        }

        const lastCommaIndex = trimmed.lastIndexOf(',');
        const lastDotIndex = trimmed.lastIndexOf('.');
        const absoluteValue = trimmed.startsWith('-') ? trimmed.slice(1) : trimmed;

        if (lastCommaIndex > -1 && lastDotIndex > -1) {
            const decimalSeparator = lastCommaIndex > lastDotIndex ? ',' : '.';
            const thousandsSeparator = decimalSeparator === ',' ? '.' : ',';
            const decimalIndex = absoluteValue.lastIndexOf(decimalSeparator);
            const integerPart = absoluteValue.slice(0, decimalIndex);
            const fractionalPart = absoluteValue.slice(decimalIndex + 1);

            if (
                !fractionalPart
                || !isDigitsOnly(fractionalPart)
                || integerPart.includes(decimalSeparator)
                || !hasValidThousandsGrouping(integerPart, thousandsSeparator)
            ) {
                return '';
            }

            return `${trimmed.startsWith('-') ? '-' : ''}${integerPart.replaceAll(thousandsSeparator, '')}.${fractionalPart}`;
        }

        const separators = [',', '.'].filter((separator) => absoluteValue.includes(separator));

        if (separators.length === 0) {
            return isDigitsOnly(absoluteValue) ? trimmed : '';
        }

        const separator = separators[0];
        const parts = absoluteValue.split(separator);

        if (parts.some((part) => !part || !isDigitsOnly(part))) {
            return '';
        }

        if (parts.length === 1) {
            return trimmed;
        }

        if (parts.length === 2) {
            const integerPart = parts[0];
            const fractionalPart = parts[1];

            if (fractionalPart.length <= 2 || formatOptions.singleSeparatorMode === 'decimal') {
                return `${trimmed.startsWith('-') ? '-' : ''}${integerPart}.${fractionalPart}`;
            }

            return `${trimmed.startsWith('-') ? '-' : ''}${integerPart}${fractionalPart}`;
        }

        if (!hasValidThousandsGrouping(absoluteValue, separator)) {
            return '';
        }

        return `${trimmed.startsWith('-') ? '-' : ''}${absoluteValue.replaceAll(separator, '')}`;
    }

    function normalizeNumber(value, options) {
        if (typeof value === 'number') {
            return Number.isFinite(value) ? value : null;
        }

        if (typeof value !== 'string') {
            return null;
        }

        const normalized = toCanonicalNumericString(value, options);

        if (!normalized) {
            return null;
        }

        const parsed = Number.parseFloat(normalized);
        return Number.isFinite(parsed) ? parsed : null;
    }

    function normalizeRateInput(value) {
        return normalizeNumber(value, {
            singleSeparatorMode: 'decimal'
        });
    }

    function buildMatchExpressions(sourceCurrency) {
        const meta = currency && currency.getCurrencyMeta(sourceCurrency);

        if (!meta || !Array.isArray(meta.parseMarkers)) {
            return [];
        }

        const markerPattern = meta.parseMarkers.map((marker) => escapeRegExp(marker)).join('|');
        const numberPattern = '([0-9][0-9\\s.,]*[0-9]|[0-9])';

        if (meta.parsePosition === 'suffix') {
            return [new RegExp(`${numberPattern}\\s*(?:${markerPattern})`, 'i')];
        }

        if (meta.parsePosition === 'prefix') {
            return [new RegExp(`(?:${markerPattern})\\s*${numberPattern}`, 'i')];
        }

        return [
            new RegExp(`(?:${markerPattern})\\s*${numberPattern}`, 'i'),
            new RegExp(`${numberPattern}\\s*(?:${markerPattern})`, 'i')
        ];
    }

    function getPriceTokenRegex(sourceCurrency) {
        const meta = currency && currency.getCurrencyMeta(sourceCurrency);

        if (!meta || !Array.isArray(meta.parseMarkers)) {
            return null;
        }

        const markerPattern = meta.parseMarkers.map((marker) => escapeRegExp(marker)).join('|');
        const numberPattern = '(?:[0-9][0-9\\s.,]*[0-9]|[0-9])';

        if (meta.parsePosition === 'suffix') {
            return new RegExp(`${numberPattern}\\s*(?:${markerPattern})`, 'gi');
        }

        if (meta.parsePosition === 'prefix') {
            return new RegExp(`(?:${markerPattern})\\s*${numberPattern}`, 'gi');
        }

        return new RegExp(`(?:${markerPattern})\\s*${numberPattern}|${numberPattern}\\s*(?:${markerPattern})`, 'gi');
    }

    function getGlobalPriceTokenRegex() {
        if (!currency || typeof currency.getAvailableSourceCurrencies !== 'function') {
            return null;
        }

        const prefixMarkers = [];
        const suffixMarkers = [];

        currency.getAvailableSourceCurrencies().forEach((currencyCode) => {
            const meta = currency.getCurrencyMeta(currencyCode);

            if (!meta || !Array.isArray(meta.parseMarkers)) {
                return;
            }

            const targetCollection = meta.parsePosition === 'suffix' ? suffixMarkers : prefixMarkers;

            meta.parseMarkers.forEach((marker) => {
                targetCollection.push(escapeRegExp(marker));
            });
        });

        const numberPattern = '(?:[0-9][0-9\\s.,]*[0-9]|[0-9])';
        const variants = [];

        if (prefixMarkers.length > 0) {
            variants.push(`(?:${prefixMarkers.join('|')})\\s*${numberPattern}`);
        }

        if (suffixMarkers.length > 0) {
            variants.push(`${numberPattern}\\s*(?:${suffixMarkers.join('|')})`);
        }

        return variants.length > 0 ? new RegExp(variants.join('|'), 'gi') : null;
    }

    function detectSourceCurrency(text) {
        if (!currency || typeof currency.getAvailableSourceCurrencies !== 'function' || containsInjectedPriceMarkup(text)) {
            return null;
        }

        return currency.getAvailableSourceCurrencies().find((currencyCode) => {
            return parsePriceText(text, currencyCode) !== null;
        }) || null;
    }

    function parsePriceText(text, sourceCurrency) {
        if (typeof text !== 'string' || containsInjectedPriceMarkup(text)) {
            return null;
        }

        const expressions = buildMatchExpressions(sourceCurrency);

        for (const expression of expressions) {
            const match = text.match(expression);

            if (match && match[1]) {
                return normalizeNumber(match[1]);
            }
        }

        return null;
    }

    function parseMinorUnits(value, sourceCurrency) {
        if (value === null || value === undefined || value === '') {
            return null;
        }

        const rawValue = String(value).trim();

        if (!/^-?\d+$/.test(rawValue)) {
            return null;
        }

        const amountInMinorUnits = Number.parseInt(rawValue, 10);
        const meta = currency && currency.getCurrencyMeta(sourceCurrency);
        const decimals = meta && Number.isFinite(meta.decimals) ? meta.decimals : 2;
        const divisor = 10 ** decimals;

        if (!Number.isFinite(amountInMinorUnits) || amountInMinorUnits <= 0) {
            return null;
        }

        return amountInMinorUnits / divisor;
    }

    function convertAmount(amount, exchangeRate) {
        return amount * exchangeRate;
    }

    function formatCurrency(amount, targetProfile, language) {
        const safeLanguage = language === 'en' ? 'en' : 'tr';
        const profile = targetProfile && typeof targetProfile === 'object'
            ? targetProfile
            : currency && currency.getCurrencyMeta(targetProfile);
        const locale = profile && profile.locales && profile.locales[safeLanguage]
            ? profile.locales[safeLanguage]
            : safeLanguage === 'en' ? 'en-US' : 'tr-TR';

        if (profile && profile.formatMode === 'intl' && profile.intlCurrency) {
            return new Intl.NumberFormat(locale, {
                style: 'currency',
                currency: profile.intlCurrency,
                minimumFractionDigits: profile.decimals || 2,
                maximumFractionDigits: profile.decimals || 2
            }).format(amount);
        }

        const decimals = profile && Number.isFinite(profile.decimals) ? profile.decimals : 2;
        const formattedNumber = new Intl.NumberFormat(locale, {
            minimumFractionDigits: decimals,
            maximumFractionDigits: decimals
        }).format(amount);
        const symbol = profile && profile.symbol ? profile.symbol : '';
        const position = profile && profile.position ? profile.position : profile && profile.symbolPosition ? profile.symbolPosition : 'prefix';

        if (!symbol) {
            return formattedNumber;
        }

        return position === 'suffix'
            ? `${formattedNumber} ${symbol}`
            : `${symbol}${formattedNumber}`;
    }

    function formatExchangeRate(exchangeRate, language) {
        const locale = language === 'en' ? 'en-US' : 'tr-TR';
        const safeRate = Number(exchangeRate);

        if (!Number.isFinite(safeRate)) {
            return '-';
        }

        let fractionDigits = 2;

        for (let digits = 2; digits <= 6; digits += 1) {
            if (Math.abs(safeRate - Number(safeRate.toFixed(digits))) < 1e-9) {
                fractionDigits = digits;
                break;
            }

            fractionDigits = digits;
        }

        return new Intl.NumberFormat(locale, {
            minimumFractionDigits: fractionDigits,
            maximumFractionDigits: fractionDigits
        }).format(safeRate);
    }

    function formatOriginalAmount(amount, sourceCurrency, language) {
        return formatCurrency(amount, currency.getCurrencyMeta(sourceCurrency), language);
    }

    function buildSteamMarkup(originalText, convertedText) {
        return `<span class="sc-converted-price">${convertedText}</span> <span class="sc-original-price">(${originalText})</span>`;
    }

    function buildSteamDbMarkup(convertedText, originalText) {
        return `<div class="sc-price-block"><div class="sc-converted-price">${convertedText}</div><div class="sc-original-price">${originalText}</div></div>`;
    }

    return Object.freeze({
        escapeRegExp,
        containsInjectedPriceMarkup,
        normalizeNumber,
        normalizeRateInput,
        getPriceTokenRegex,
        getGlobalPriceTokenRegex,
        detectSourceCurrency,
        parsePriceText,
        parseMinorUnits,
        convertAmount,
        formatCurrency,
        formatExchangeRate,
        formatOriginalAmount,
        buildSteamMarkup,
        buildSteamDbMarkup
    });
});
