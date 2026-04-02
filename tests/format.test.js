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

test('parseMinorUnits parses SteamDB sort values and rejects bad input', () => {
    assert.equal(format.parseMinorUnits('999', 'USD'), 9.99);
    assert.equal(format.parseMinorUnits('32624', 'KR'), 326.24);
    assert.equal(format.parseMinorUnits('', 'USD'), null);
    assert.equal(format.parseMinorUnits('abc', 'USD'), null);
});

test('settings normalization preserves pair rate maps and custom target config', () => {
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
            CUSTOM: '0,11'
        }
    });

    assert.equal(normalized.language, 'en');
    assert.equal(normalized.sourceCurrency, 'KR');
    assert.equal(normalized.targetCurrency, 'CUSTOM');
    assert.equal(normalized.customTarget.symbol, 'C');
    assert.equal(settings.getRate(normalized, 'KR', 'CUSTOM'), 0.11);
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