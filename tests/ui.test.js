const test = require('node:test');
const assert = require('node:assert/strict');
const { JSDOM } = require('jsdom');

function waitForTick() {
    return new Promise((resolve) => setTimeout(resolve, 0));
}

function loadFresh(modulePath) {
    delete require.cache[require.resolve(modulePath)];
    return require(modulePath);
}

function createDom(html, url) {
    const dom = new JSDOM(html, { url });

    globalThis.window = dom.window;
    globalThis.document = dom.window.document;
    globalThis.navigator = dom.window.navigator;
    globalThis.HTMLElement = dom.window.HTMLElement;
    globalThis.Node = dom.window.Node;
    globalThis.MutationObserver = dom.window.MutationObserver;
    globalThis.requestAnimationFrame = (callback) => setTimeout(callback, 0);
    globalThis.cancelAnimationFrame = (handle) => clearTimeout(handle);
    globalThis.open = () => {};

    return dom;
}

function teardownDom() {
    delete globalThis.window;
    delete globalThis.document;
    delete globalThis.navigator;
    delete globalThis.HTMLElement;
    delete globalThis.Node;
    delete globalThis.MutationObserver;
    delete globalThis.requestAnimationFrame;
    delete globalThis.cancelAnimationFrame;
    delete globalThis.open;
    delete globalThis.chrome;
    delete globalThis.SteamCurrencyConverter;
}

function loadSharedRuntime(options) {
    const runtimeOptions = options || {};
    const observerState = { config: null };

    globalThis.SteamCurrencyConverter = {};
    globalThis.SteamCurrencyConverter.constants = loadFresh('../shared/constants.js');
    globalThis.SteamCurrencyConverter.currency = loadFresh('../shared/currency.js');
    globalThis.SteamCurrencyConverter.format = loadFresh('../shared/format.js');
    const settingsModule = loadFresh('../shared/settings.js');
    globalThis.SteamCurrencyConverter.i18n = loadFresh('../shared/i18n.js');
    globalThis.SteamCurrencyConverter.site = {
        openOptionsPage() {}
    };
    globalThis.SteamCurrencyConverter.domObserver = {
        watchDom(config) {
            observerState.config = config;

            if (typeof runtimeOptions.onWatchDom === 'function') {
                runtimeOptions.onWatchDom(config);
            }

            return null;
        }
    };

    return { settingsModule, observerState };
}

function createSteamSettingsApi(settingsModule, initialSettings) {
    let onSettingsChange = null;
    let currentSettings = settingsModule.normalizeSettings(initialSettings);

    return {
        api: {
            getDefaultSettings: settingsModule.getDefaultSettings,
            normalizeSettings: settingsModule.normalizeSettings,
            getRate: settingsModule.getRate,
            getActiveTargetProfile: settingsModule.getActiveTargetProfile,
            getTargetLabel: settingsModule.getTargetLabel,
            getPairDisplay: settingsModule.getPairDisplay,
            getSettings: async () => currentSettings,
            addSettingsListener(callback) {
                onSettingsChange = callback;
                return () => {};
            }
        },
        update(nextSettings) {
            currentSettings = settingsModule.normalizeSettings(nextSettings);

            if (onSettingsChange) {
                onSettingsChange(currentSettings);
            }
        },
        getCurrentSettings() {
            return currentSettings;
        }
    };
}

test.afterEach(() => {
    teardownDom();
});

test('steam content converts prices once and restores original html when conversion becomes unsupported', async () => {
    createDom('<!doctype html><body><div class="discount_final_price">$10.49</div></body>', 'https://store.steampowered.com/app/10');
    const { settingsModule } = loadSharedRuntime();
    const settingsApi = createSteamSettingsApi(settingsModule, {
        language: 'en',
        targetCurrency: 'TRY',
        rates: { TRY: 39 }
    });
    globalThis.SteamCurrencyConverter.settings = settingsApi.api;

    loadFresh('../content/steam-content.js');
    await waitForTick();

    const priceNode = document.querySelector('.discount_final_price');
    assert.match(priceNode.innerHTML, /sc-converted-price/);
    assert.match(priceNode.innerHTML, /\$10\.49/);
    assert.equal(priceNode.querySelectorAll('.sc-converted-price').length, 1);
    assert.ok(document.getElementById('sc-steam-floating-button'));

    settingsApi.update({
        language: 'en',
        targetCurrency: 'EUR',
        rates: { TRY: 39 }
    });
    await waitForTick();

    assert.equal(priceNode.innerHTML, '$10.49');
});

test('steam content parses KR formatted prices when the selected source currency is KR', async () => {
    createDom('<!doctype html><body><div class="discount_final_price">326,24 kr</div></body>', 'https://store.steampowered.com/bundle/20');
    const { settingsModule } = loadSharedRuntime();

    globalThis.SteamCurrencyConverter.settings = {
        getDefaultSettings: settingsModule.getDefaultSettings,
        normalizeSettings: settingsModule.normalizeSettings,
        getRate: settingsModule.getRate,
        getActiveTargetProfile: settingsModule.getActiveTargetProfile,
        getTargetLabel: settingsModule.getTargetLabel,
        getPairDisplay: settingsModule.getPairDisplay,
        getSettings: async () => settingsModule.normalizeSettings({
            language: 'en',
            sourceCurrency: 'KR',
            targetCurrency: 'CUSTOM',
            customTarget: {
                label: 'Credits',
                symbol: 'C',
                position: 'suffix'
            },
            rates: {
                CUSTOM: 0.1
            }
        }),
        addSettingsListener() {
            return () => {};
        }
    };

    loadFresh('../content/steam-content.js');
    await waitForTick();

    const priceNode = document.querySelector('.discount_final_price');
    assert.match(priceNode.innerHTML, /32\.62 C/);
    assert.match(priceNode.innerHTML, /326,24 kr/);
});

test('steamdb content converts the detected price column and injects the header button', async () => {
    createDom(`<!doctype html><body>
        <table class="table-sales">
            <thead>
                <tr>
                    <th>Name</th>
                    <th>Type</th>
                    <th>Score</th>
                    <th>Discount</th>
                    <th data-name="price"><span class="dt-column-header">Price</span></th>
                </tr>
            </thead>
            <tbody>
                <tr>
                    <td>Game</td>
                    <td>DLC</td>
                    <td>90</td>
                    <td>-50%</td>
                    <td data-sort="999">$9.99</td>
                </tr>
            </tbody>
        </table>
    </body>`, 'https://steamdb.info/sales');
    const { settingsModule } = loadSharedRuntime();

    globalThis.SteamCurrencyConverter.settings = {
        getDefaultSettings: settingsModule.getDefaultSettings,
        normalizeSettings: settingsModule.normalizeSettings,
        getRate: settingsModule.getRate,
        getActiveTargetProfile: settingsModule.getActiveTargetProfile,
        getTargetLabel: settingsModule.getTargetLabel,
        getPairDisplay: settingsModule.getPairDisplay,
        getSettings: async () => settingsModule.normalizeSettings({
            language: 'tr',
            targetCurrency: 'TRY',
            rates: { TRY: 39 }
        }),
        addSettingsListener() {
            return () => {};
        }
    };

    loadFresh('../content/steamdb-content.js');
    await waitForTick();

    const priceCell = document.querySelector('tbody td[data-sort="999"]');
    assert.match(priceCell.innerHTML, /sc-price-block/);
    assert.match(priceCell.innerHTML, /\$9[.,]99/);
    assert.ok(document.getElementById('sc-steamdb-header-button'));
});

test('steamdb content skips invalid sort values and re-renders cleanly after table redraws', async () => {
    createDom(`<!doctype html><body>
        <table class="table-sales">
            <thead>
                <tr>
                    <th>Name</th>
                    <th data-name="price"><span class="dt-column-header">Price</span></th>
                </tr>
            </thead>
            <tbody>
                <tr>
                    <td>Invalid</td>
                    <td data-sort="free">$4.99</td>
                </tr>
                <tr>
                    <td>Valid</td>
                    <td data-sort="999">$9.99</td>
                </tr>
            </tbody>
        </table>
    </body>`, 'https://steamdb.info/sales');
    const { settingsModule, observerState } = loadSharedRuntime();

    globalThis.SteamCurrencyConverter.settings = {
        getDefaultSettings: settingsModule.getDefaultSettings,
        normalizeSettings: settingsModule.normalizeSettings,
        getRate: settingsModule.getRate,
        getActiveTargetProfile: settingsModule.getActiveTargetProfile,
        getTargetLabel: settingsModule.getTargetLabel,
        getPairDisplay: settingsModule.getPairDisplay,
        getSettings: async () => settingsModule.normalizeSettings({
            language: 'en',
            targetCurrency: 'TRY',
            rates: { TRY: 39 }
        }),
        addSettingsListener() {
            return () => {};
        }
    };

    loadFresh('../content/steamdb-content.js');
    await waitForTick();

    const invalidCell = document.querySelector('tbody tr:first-child td[data-sort="free"]');
    const validCell = document.querySelector('tbody tr:last-child td[data-sort="999"]');

    assert.equal(invalidCell.innerHTML.trim(), '$4.99');
    assert.match(validCell.innerHTML, /sc-price-block/);
    assert.equal(document.querySelectorAll('#sc-steamdb-header-button').length, 1);

    document.querySelector('table.table-sales thead').innerHTML = `
        <tr>
            <th>Name</th>
            <th data-name="price"><span class="dt-column-header">Price</span></th>
        </tr>
    `;
    document.querySelector('table.table-sales tbody').innerHTML = `
        <tr>
            <td>Re-rendered</td>
            <td data-sort="1099">$10.99</td>
        </tr>
    `;

    observerState.config.onChange();
    await waitForTick();

    const rerenderedCell = document.querySelector('tbody td[data-sort="1099"]');

    assert.equal(document.querySelectorAll('#sc-steamdb-header-button').length, 1);
    assert.equal(document.querySelectorAll('.sc-price-block').length, 1);
    assert.match(rerenderedCell.innerHTML, /sc-price-block/);
    assert.match(rerenderedCell.innerHTML, /\$10[.,]99/);
});

test('steam content converts only leaf price nodes in nested dlc markup and stays idempotent', async () => {
    createDom(`<!doctype html><body>
        <div class="game_area_dlc_price">
            <div class="discount_block discount_block_inline">
                <div class="discount_pct">-26%</div>
                <div class="discount_prices">
                    <div class="discount_original_price">$1.49</div>
                    <div class="discount_final_price">$1.11 USD</div>
                </div>
            </div>
        </div>
    </body>`, 'https://store.steampowered.com/app/3949040');
    const { settingsModule } = loadSharedRuntime();
    const settingsApi = createSteamSettingsApi(settingsModule, {
        language: 'tr',
        targetCurrency: 'TRY',
        rates: { TRY: 39 }
    });

    globalThis.SteamCurrencyConverter.settings = settingsApi.api;

    loadFresh('../content/steam-content.js');
    await waitForTick();

    const priceContainer = document.querySelector('.game_area_dlc_price');
    const originalPrice = priceContainer.querySelector('.discount_original_price');
    const finalPrice = priceContainer.querySelector('.discount_final_price');
    const firstPassHtml = priceContainer.innerHTML;

    assert.equal(priceContainer.firstElementChild.className, 'discount_block discount_block_inline');
    assert.equal(priceContainer.querySelectorAll('.sc-converted-price').length, 2);
    assert.equal(priceContainer.querySelectorAll('.sc-original-price').length, 2);
    assert.equal(originalPrice.querySelectorAll('.sc-converted-price').length, 1);
    assert.equal(finalPrice.querySelectorAll('.sc-converted-price').length, 1);

    settingsApi.update(settingsApi.getCurrentSettings());
    await waitForTick();

    assert.equal(priceContainer.innerHTML, firstPassHtml);
    assert.equal(priceContainer.querySelectorAll('.sc-converted-price').length, 2);
    assert.equal(priceContainer.querySelectorAll('.sc-original-price').length, 2);
});

test('steam content does not treat converted target currency output as a fresh source price', async () => {
    createDom('<!doctype html><body><div class="discount_final_price">$3.36 USD</div></body>', 'https://store.steampowered.com/app/3949040');
    const { settingsModule } = loadSharedRuntime();
    const settingsApi = createSteamSettingsApi(settingsModule, {
        language: 'tr',
        targetCurrency: 'TRY',
        rates: { TRY: 39 }
    });

    globalThis.SteamCurrencyConverter.settings = settingsApi.api;

    loadFresh('../content/steam-content.js');
    await waitForTick();

    const priceNode = document.querySelector('.discount_final_price');
    const firstPassHtml = priceNode.innerHTML;

    assert.equal(priceNode.querySelectorAll('.sc-converted-price').length, 1);
    assert.equal(priceNode.querySelectorAll('.sc-original-price').length, 1);

    settingsApi.update(settingsApi.getCurrentSettings());
    await waitForTick();

    assert.equal(priceNode.innerHTML, firstPassHtml);
    assert.equal(priceNode.querySelectorAll('.sc-converted-price').length, 1);
    assert.equal(priceNode.querySelectorAll('.sc-original-price').length, 1);
});

test('steam content re-converts fresh raw html after a partial rerender on the same node', async () => {
    createDom('<!doctype html><body><div class="discount_final_price">$3.36 USD</div></body>', 'https://store.steampowered.com/app/3949040');
    const { settingsModule } = loadSharedRuntime();
    const settingsApi = createSteamSettingsApi(settingsModule, {
        language: 'en',
        targetCurrency: 'TRY',
        rates: { TRY: 39 }
    });

    globalThis.SteamCurrencyConverter.settings = settingsApi.api;

    loadFresh('../content/steam-content.js');
    await waitForTick();

    const priceNode = document.querySelector('.discount_final_price');
    priceNode.innerHTML = '$4.36 USD';

    settingsApi.update(settingsApi.getCurrentSettings());
    await waitForTick();

    assert.match(priceNode.innerHTML, /\$4\.36/);
    assert.ok(!/\$3\.36/.test(priceNode.innerHTML));
    assert.equal(priceNode.querySelectorAll('.sc-converted-price').length, 1);
    assert.equal(priceNode.querySelectorAll('.sc-original-price').length, 1);
});

test('settings page validates invalid rates and saves valid changes', async () => {
    createDom(`<!doctype html><body>
        <div id="pageBadge"></div>
        <div id="pairPreview"></div>
        <div id="ratePreview"></div>
        <div id="supportMessage"></div>
        <form id="settingsForm">
            <select id="targetCurrency"></select>
            <input id="rateInput" />
            <select id="languageSelect"></select>
            <div id="customTargetFields"></div>
            <input id="customTargetLabel" />
            <input id="customTargetSymbol" />
            <select id="customTargetPosition"></select>
            <div id="statusMessage"></div>
            <button id="openOptionsButton" type="button"></button>
        </form>
        <div data-i18n="saveButton"></div>
    </body>`, 'https://example.com/popup.html');

    const { settingsModule } = loadSharedRuntime();
    const savedPayloads = [];

    globalThis.SteamCurrencyConverter.settings = {
        getDefaultSettings: settingsModule.getDefaultSettings,
        normalizeSettings: settingsModule.normalizeSettings,
        getRate: settingsModule.getRate,
        getActiveTargetProfile: settingsModule.getActiveTargetProfile,
        getTargetLabel: settingsModule.getTargetLabel,
        getPairDisplay: settingsModule.getPairDisplay,
        getSettings: async () => settingsModule.normalizeSettings({
            language: 'en',
            sourceCurrency: 'USD',
            targetCurrency: 'TRY',
            rates: { TRY: 39 }
        }),
        async saveSettings(payload) {
            savedPayloads.push(payload);
            return settingsModule.normalizeSettings(payload);
        }
    };

    globalThis.chrome = {
        runtime: {
            openOptionsPage() {}
        }
    };

    globalThis.SteamCurrencyConverter.settingsPage = loadFresh('../shared/settings-page.js');

    await globalThis.SteamCurrencyConverter.settingsPage.mountSettingsPage({ pageType: 'popup' });

    const form = document.getElementById('settingsForm');
    const languageSelect = document.getElementById('languageSelect');
    const targetCurrency = document.getElementById('targetCurrency');
    const statusMessage = document.getElementById('statusMessage');
    const rateInput = document.getElementById('rateInput');

    languageSelect.value = 'en';
    targetCurrency.value = 'TRY';
    rateInput.value = '0';
    form.dispatchEvent(new window.Event('submit', { bubbles: true, cancelable: true }));
    await waitForTick();

    assert.match(statusMessage.textContent, /valid rate/i);
    assert.equal(savedPayloads.length, 0);

    rateInput.value = '41.25';
    form.dispatchEvent(new window.Event('submit', { bubbles: true, cancelable: true }));
    await waitForTick();

    assert.equal(savedPayloads.length, 1);
    assert.equal(savedPayloads[0].rates.TRY, 41.25);
    assert.match(statusMessage.textContent, /Settings saved/i);
});

test('settings page shows placeholder instead of NaN when there is no saved rate', async () => {
    createDom(`<!doctype html><body>
        <div id="pageBadge"></div>
        <div id="pairPreview"></div>
        <div id="ratePreview"></div>
        <div id="supportMessage"></div>
        <form id="settingsForm">
            <select id="targetCurrency"></select>
            <input id="rateInput" />
            <select id="languageSelect"></select>
            <div id="customTargetFields"></div>
            <input id="customTargetLabel" />
            <input id="customTargetSymbol" />
            <select id="customTargetPosition"></select>
            <div id="statusMessage"></div>
        </form>
        <div data-i18n="saveButton"></div>
    </body>`, 'https://example.com/options.html');

    const { settingsModule } = loadSharedRuntime();

    globalThis.SteamCurrencyConverter.settings = {
        getDefaultSettings: settingsModule.getDefaultSettings,
        normalizeSettings: settingsModule.normalizeSettings,
        getRate: settingsModule.getRate,
        getActiveTargetProfile: settingsModule.getActiveTargetProfile,
        getTargetLabel: settingsModule.getTargetLabel,
        getPairDisplay: settingsModule.getPairDisplay,
        getSettings: async () => settingsModule.normalizeSettings({
            language: 'tr',
            sourceCurrency: 'USD',
            targetCurrency: 'EUR',
            rates: { TRY: 39 }
        }),
        async saveSettings(payload) {
            return settingsModule.normalizeSettings(payload);
        }
    };

    globalThis.chrome = { runtime: { openOptionsPage() {} } };
    globalThis.SteamCurrencyConverter.settingsPage = loadFresh('../shared/settings-page.js');

    await globalThis.SteamCurrencyConverter.settingsPage.mountSettingsPage({ pageType: 'options' });

    const ratePreview = document.getElementById('ratePreview');
    const supportMessage = document.getElementById('supportMessage');

    assert.ok(!/NaN/.test(ratePreview.textContent));
    assert.match(ratePreview.textContent, /-|—/);
    assert.match(supportMessage.textContent, /gerekir|enable conversion/i);
});

test('settings page preserves unsaved rate input across target and language changes', async () => {
    createDom(`<!doctype html><body>
        <div id="pageBadge"></div>
        <div id="pairPreview"></div>
        <div id="ratePreview"></div>
        <div id="supportMessage"></div>
        <form id="settingsForm">
            <select id="targetCurrency"></select>
            <input id="rateInput" />
            <select id="languageSelect"></select>
            <div id="customTargetFields"></div>
            <input id="customTargetLabel" />
            <input id="customTargetSymbol" />
            <select id="customTargetPosition"></select>
            <div id="statusMessage"></div>
        </form>
        <div data-i18n="saveButton"></div>
    </body>`, 'https://example.com/options.html');

    const { settingsModule } = loadSharedRuntime();
    const savedPayloads = [];

    globalThis.SteamCurrencyConverter.settings = {
        getDefaultSettings: settingsModule.getDefaultSettings,
        normalizeSettings: settingsModule.normalizeSettings,
        getRate: settingsModule.getRate,
        getActiveTargetProfile: settingsModule.getActiveTargetProfile,
        getTargetLabel: settingsModule.getTargetLabel,
        getPairDisplay: settingsModule.getPairDisplay,
        getSettings: async () => settingsModule.normalizeSettings({
            language: 'en',
            sourceCurrency: 'USD',
            targetCurrency: 'TRY',
            rates: { TRY: 39 }
        }),
        async saveSettings(payload) {
            savedPayloads.push(payload);
            return settingsModule.normalizeSettings(payload);
        }
    };

    globalThis.chrome = { runtime: { openOptionsPage() {} } };
    globalThis.SteamCurrencyConverter.settingsPage = loadFresh('../shared/settings-page.js');

    await globalThis.SteamCurrencyConverter.settingsPage.mountSettingsPage({ pageType: 'options' });

    const languageSelect = document.getElementById('languageSelect');
    const targetSelect = document.getElementById('targetCurrency');
    const rateInput = document.getElementById('rateInput');
    const ratePreview = document.getElementById('ratePreview');
    const supportMessage = document.getElementById('supportMessage');
    const form = document.getElementById('settingsForm');
    const statusMessage = document.getElementById('statusMessage');

    rateInput.value = '41,50';
    rateInput.dispatchEvent(new window.Event('input', { bubbles: true }));
    targetSelect.value = 'EUR';
    targetSelect.dispatchEvent(new window.Event('change', { bubbles: true }));
    languageSelect.value = 'tr';
    languageSelect.dispatchEvent(new window.Event('change', { bubbles: true }));

    assert.equal(rateInput.value, '41,50');
    assert.match(ratePreview.textContent, /41,50/);

    rateInput.value = '1.2.3';
    rateInput.dispatchEvent(new window.Event('input', { bubbles: true }));

    assert.equal(rateInput.value, '1.2.3');
    assert.match(ratePreview.textContent, /-/);
    assert.ok(!/39/.test(ratePreview.textContent));
    assert.match(supportMessage.textContent, /rate|kur/i);

    form.dispatchEvent(new window.Event('submit', { bubbles: true, cancelable: true }));
    await waitForTick();

    assert.equal(savedPayloads.length, 0);
    assert.match(statusMessage.textContent, /valid rate|geçerli|kur girin/i);
});

test('settings page preserves four-decimal manual rate preview', async () => {
    createDom(`<!doctype html><body>
        <div id="pageBadge"></div>
        <div id="pairPreview"></div>
        <div id="ratePreview"></div>
        <div id="supportMessage"></div>
        <form id="settingsForm">
            <select id="targetCurrency"></select>
            <input id="rateInput" />
            <select id="languageSelect"></select>
            <div id="customTargetFields"></div>
            <input id="customTargetLabel" />
            <input id="customTargetSymbol" />
            <select id="customTargetPosition"></select>
            <div id="statusMessage"></div>
        </form>
        <div data-i18n="saveButton"></div>
    </body>`, 'https://example.com/options.html');

    const { settingsModule } = loadSharedRuntime();

    globalThis.SteamCurrencyConverter.settings = {
        getDefaultSettings: settingsModule.getDefaultSettings,
        normalizeSettings: settingsModule.normalizeSettings,
        getRate: settingsModule.getRate,
        getActiveTargetProfile: settingsModule.getActiveTargetProfile,
        getTargetLabel: settingsModule.getTargetLabel,
        getPairDisplay: settingsModule.getPairDisplay,
        getSettings: async () => settingsModule.normalizeSettings({
            language: 'tr',
            sourceCurrency: 'USD',
            targetCurrency: 'TRY',
            rates: { TRY: 39 }
        }),
        async saveSettings(payload) {
            return settingsModule.normalizeSettings(payload);
        }
    };

    globalThis.chrome = { runtime: { openOptionsPage() {} } };
    globalThis.SteamCurrencyConverter.settingsPage = loadFresh('../shared/settings-page.js');

    await globalThis.SteamCurrencyConverter.settingsPage.mountSettingsPage({ pageType: 'options' });

    const rateInput = document.getElementById('rateInput');
    const ratePreview = document.getElementById('ratePreview');

    rateInput.value = '39.0001';
    rateInput.dispatchEvent(new window.Event('input', { bubbles: true }));

    assert.equal(rateInput.value, '39.0001');
    assert.match(ratePreview.textContent, /39,0001/);
    assert.ok(!/390\.001,00/.test(ratePreview.textContent));
});

test('settings page saves custom target settings and pair rate', async () => {
    createDom(`<!doctype html><body>
        <div id="pageBadge"></div>
        <div id="pairPreview"></div>
        <div id="ratePreview"></div>
        <div id="supportMessage"></div>
        <form id="settingsForm">
            <select id="targetCurrency"></select>
            <input id="rateInput" />
            <select id="languageSelect"></select>
            <div id="customTargetFields"></div>
            <input id="customTargetLabel" />
            <input id="customTargetSymbol" />
            <select id="customTargetPosition"></select>
            <div id="statusMessage"></div>
        </form>
        <div data-i18n="saveButton"></div>
    </body>`, 'https://example.com/options.html');

    const { settingsModule } = loadSharedRuntime();
    const savedPayloads = [];

    globalThis.SteamCurrencyConverter.settings = {
        getDefaultSettings: settingsModule.getDefaultSettings,
        normalizeSettings: settingsModule.normalizeSettings,
        getRate: settingsModule.getRate,
        getActiveTargetProfile: settingsModule.getActiveTargetProfile,
        getTargetLabel: settingsModule.getTargetLabel,
        getPairDisplay: settingsModule.getPairDisplay,
        getSettings: async () => settingsModule.normalizeSettings({
            language: 'en',
            sourceCurrency: 'KR',
            targetCurrency: 'CUSTOM',
            customTarget: {
                label: 'Credits',
                symbol: 'C',
                position: 'suffix'
            },
            rates: {
                CUSTOM: 0.1
            }
        }),
        async saveSettings(payload) {
            savedPayloads.push(payload);
            return settingsModule.normalizeSettings(payload);
        }
    };

    globalThis.chrome = { runtime: { openOptionsPage() {} } };
    globalThis.SteamCurrencyConverter.settingsPage = loadFresh('../shared/settings-page.js');

    await globalThis.SteamCurrencyConverter.settingsPage.mountSettingsPage({ pageType: 'options' });

    document.getElementById('targetCurrency').value = 'CUSTOM';
    document.getElementById('targetCurrency').dispatchEvent(new window.Event('change', { bubbles: true }));
    document.getElementById('customTargetLabel').value = 'Coins';
    document.getElementById('customTargetSymbol').value = '*';
    document.getElementById('customTargetPosition').value = 'prefix';
    document.getElementById('rateInput').value = '0.25';
    document.getElementById('settingsForm').dispatchEvent(new window.Event('submit', { bubbles: true, cancelable: true }));
    await waitForTick();

    assert.equal(savedPayloads.length, 1);
    assert.equal(savedPayloads[0].customTarget.symbol, '*');
    assert.equal(savedPayloads[0].rates.CUSTOM, 0.25);
});
