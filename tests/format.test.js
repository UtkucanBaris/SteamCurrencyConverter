const test = require('node:test');
const assert = require('node:assert/strict');

globalThis.SteamCurrencyConverter = {};

const constants = require('../shared/constants.js');
globalThis.SteamCurrencyConverter.constants = constants;

const currency = require('../shared/currency.js');
globalThis.SteamCurrencyConverter.currency = currency;

const format = require('../shared/format.js');
globalThis.SteamCurrencyConverter.format = format;

const settings = require('../shared/settings.js');

test('parsePriceText parses USD and KR price text variants', () => {
    assert.equal(format.parsePriceText('$10.49', 'USD'), 10.49);
    assert.equal(format.parsePriceText('$ 10.49 USD', 'USD'), 10.49);
    assert.equal(format.parsePriceText('326,24 kr', 'KR'), 326.24);
    assert.equal(format.parsePriceText('400,49 kr', 'KR'), 400.49);
});

test('normalizeNumber accepts locale-friendly numeric input and rejects malformed values', () => {
    assert.equal(format.normalizeNumber('41,25'), 41.25);
    assert.equal(format.normalizeNumber('1,234.56'), 1234.56);
    assert.equal(format.normalizeNumber('1.234,56'), 1234.56);
    assert.equal(format.normalizeNumber('1.2.3'), null);
    assert.equal(format.normalizeNumber('1,,2'), null);
    assert.equal(format.normalizeNumber('--5'), null);
    assert.equal(format.normalizeNumber('abc'), null);
    assert.equal(format.normalizeNumber(''), null);
});

test('normalizeRateInput keeps manual rate decimals instead of treating them as thousands separators', () => {
    assert.equal(format.normalizeRateInput('39.0001'), 39.0001);
    assert.equal(format.normalizeRateInput('39,0001'), 39.0001);
    assert.equal(format.formatExchangeRate(39.0001, 'tr'), '39,0001');
});

test('detectSourceCurrency and parse helpers skip injected markup and non-price text', () => {
    assert.equal(format.containsInjectedPriceMarkup('<span class="sc-converted-price">TRY 10.00</span>'), true);
    assert.equal(format.detectSourceCurrency('<span class="sc-converted-price">TRY 10.00</span>'), null);
    assert.equal(format.detectSourceCurrency('Free'), null);
    assert.equal(format.detectSourceCurrency('-50% off'), null);
    assert.equal(format.detectSourceCurrency('27 April'), null);
    assert.equal(format.detectSourceCurrency('12345'), null);
    assert.equal(format.parsePriceText('<span class="sc-original-price">($10.49)</span>', 'USD'), null);
});

test('parseMinorUnits parses SteamDB sort values and rejects invalid sentinel input', () => {
    assert.equal(format.parseMinorUnits('999', 'USD'), 9.99);
    assert.equal(format.parseMinorUnits('32624', 'KR'), 326.24);
    assert.equal(format.parseMinorUnits('', 'USD'), null);
    assert.equal(format.parseMinorUnits('abc', 'USD'), null);
    assert.equal(format.parseMinorUnits('0', 'USD'), null);
    assert.equal(format.parseMinorUnits('-1', 'USD'), null);
    assert.equal(format.parseMinorUnits('999abc', 'USD'), null);
});

test('settings normalization preserves custom target config and getRate fallback order', () => {
    const normalized = settings.normalizeSettings({
        language: 'en',
        sourceCurrency: 'KR',
        targetCurrency: 'CUSTOM',
        customTarget: {
            label: 'Credits',
            symbol: 'C',
            position: 'suffix'
        },
        rates: {
            CUSTOM: '0,11',
            'KR:CUSTOM': 0.2,
            'USD:TRY': 38
        }
    });

    assert.equal(normalized.language, 'en');
    assert.equal(normalized.sourceCurrency, 'KR');
    assert.equal(normalized.targetCurrency, 'CUSTOM');
    assert.equal(normalized.customTarget.symbol, 'C');
    assert.equal(settings.getRate(normalized, 'KR', 'CUSTOM'), 0.11);
    assert.equal(settings.getRate(normalized, 'USD', 'TRY'), 39);
    assert.equal(settings.hasSupportedConversion(normalized), true);
});

test('format helpers convert and format built-in and custom target values', () => {
    const converted = format.convertAmount(10.49, 39);

    assert.equal(converted, 409.11);
    assert.match(format.formatCurrency(converted, currency.getCurrencyMeta('TRY'), 'tr'), /TRY|₺/);
    assert.equal(
        format.formatCurrency(12.5, { symbol: 'C', position: 'suffix', decimals: 2, locales: { en: 'en-US', tr: 'tr-TR' } }, 'en'),
        '12.50 C'
    );
});
