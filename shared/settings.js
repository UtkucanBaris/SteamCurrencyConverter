(function attachSettings(root, factory) {
    const api = factory(root);

    root.SteamCurrencyConverter = root.SteamCurrencyConverter || {};
    root.SteamCurrencyConverter.settings = api;

    if (typeof module !== 'undefined' && module.exports) {
        module.exports = api;
    }
})(typeof globalThis !== 'undefined' ? globalThis : this, function createSettings(root) {
    const constants = root.SteamCurrencyConverter && root.SteamCurrencyConverter.constants;
    const currency = root.SteamCurrencyConverter && root.SteamCurrencyConverter.currency;
    const format = root.SteamCurrencyConverter && root.SteamCurrencyConverter.format;

    function clone(value) {
        return JSON.parse(JSON.stringify(value));
    }

    function getDefaultSettings() {
        return clone(constants.DEFAULT_SETTINGS);
    }

    function normalizeCustomTarget(rawCustomTarget) {
        const defaults = clone(constants.DEFAULT_CUSTOM_TARGET);
        const safeInput = rawCustomTarget || {};
        const label = String(safeInput.label || defaults.label).trim();
        const symbol = String(safeInput.symbol || defaults.symbol).trim();

        return {
            code: 'CUSTOM',
            label: label || defaults.label,
            symbol: symbol || defaults.symbol,
            position: safeInput.position === 'suffix' ? 'suffix' : 'prefix',
            decimals: defaults.decimals
        };
    }

    function normalizeRate(value, fallbackValue) {
        const parsed = format && typeof format.normalizeRateInput === 'function'
            ? format.normalizeRateInput(value)
            : format && typeof format.normalizeNumber === 'function'
                ? format.normalizeNumber(value)
            : null;

        if (parsed !== null && parsed > 0) {
            return parsed;
        }

        return fallbackValue;
    }

    function normalizeRateMap(rawRates, defaultRates) {
        const safeDefaults = clone(defaultRates || {});
        const safeRates = rawRates && typeof rawRates === 'object' ? rawRates : {};
        const normalized = {};

        Object.keys(safeDefaults).forEach((pairKey) => {
            normalized[pairKey] = safeDefaults[pairKey];
        });

        Object.keys(safeRates).forEach((key) => {
            const value = safeRates[key];

            if (value && typeof value === 'object' && !Array.isArray(value)) {
                Object.keys(value).forEach((nestedKey) => {
                    const pairKey = currency.getPairKey(key, nestedKey);
                    const normalizedRate = normalizeRate(value[nestedKey], null);

                    if (normalizedRate !== null) {
                        normalized[pairKey] = normalizedRate;
                    }
                });

                return;
            }

            const normalizedPairKey = String(key || '').toUpperCase();
            const normalizedRate = normalizeRate(value, null);

            if (normalizedRate !== null && (/^[A-Z]+:[A-Z]+$/.test(normalizedPairKey) || /^[A-Z]+$/.test(normalizedPairKey))) {
                normalized[normalizedPairKey] = normalizedRate;
            }
        });

        return normalized;
    }

    function normalizeSettings(rawSettings) {
        const defaults = getDefaultSettings();
        const safeInput = rawSettings || {};
        const requestedLanguage = String(safeInput.language || defaults.language).toLowerCase();
        const requestedSource = String(safeInput.sourceCurrency || defaults.sourceCurrency).toUpperCase();
        const requestedTarget = String(safeInput.targetCurrency || defaults.targetCurrency).toUpperCase();

        return {
            language: constants.AVAILABLE_LANGUAGES.includes(requestedLanguage)
                ? requestedLanguage
                : defaults.language,
            sourceCurrency: currency && currency.isValidSourceCurrency(requestedSource)
                ? requestedSource
                : defaults.sourceCurrency,
            targetCurrency: currency && currency.isValidTargetCurrency(requestedTarget)
                ? requestedTarget
                : defaults.targetCurrency,
            customTarget: normalizeCustomTarget(safeInput.customTarget),
            rates: normalizeRateMap(safeInput.rates, defaults.rates),
            ui: {
                showSteamFloatingButton: safeInput.ui && safeInput.ui.showSteamFloatingButton === false ? false : true,
                showSteamDbHeaderButton: safeInput.ui && safeInput.ui.showSteamDbHeaderButton === false ? false : true
            }
        };
    }

    function getStorageArea() {
        return root.chrome && root.chrome.storage && root.chrome.storage.sync
            ? root.chrome.storage.sync
            : null;
    }

    function readStoredSettings() {
        const storage = getStorageArea();

        if (!storage) {
            return Promise.resolve(getDefaultSettings());
        }

        return new Promise((resolve) => {
            storage.get([constants.STORAGE_KEY], (result) => {
                resolve(normalizeSettings(result[constants.STORAGE_KEY]));
            });
        });
    }

    function writeStoredSettings(nextSettings) {
        const storage = getStorageArea();

        if (!storage) {
            return Promise.resolve(normalizeSettings(nextSettings));
        }

        return new Promise((resolve, reject) => {
            storage.set({ [constants.STORAGE_KEY]: normalizeSettings(nextSettings) }, () => {
                if (root.chrome && root.chrome.runtime && root.chrome.runtime.lastError) {
                    reject(root.chrome.runtime.lastError);
                    return;
                }

                resolve(normalizeSettings(nextSettings));
            });
        });
    }

    function mergeSettings(baseSettings, partialSettings) {
        const nextSettings = normalizeSettings(baseSettings);
        const partial = partialSettings || {};

        if (partial.language) {
            nextSettings.language = partial.language;
        }

        if (partial.sourceCurrency) {
            nextSettings.sourceCurrency = partial.sourceCurrency;
        }

        if (partial.targetCurrency) {
            nextSettings.targetCurrency = partial.targetCurrency;
        }

        if (partial.customTarget) {
            nextSettings.customTarget = normalizeCustomTarget({
                ...nextSettings.customTarget,
                ...partial.customTarget
            });
        }

        if (partial.ui) {
            nextSettings.ui = {
                ...nextSettings.ui,
                ...partial.ui
            };
        }

        if (partial.rates) {
            nextSettings.rates = normalizeRateMap({
                ...nextSettings.rates,
                ...partial.rates
            }, constants.DEFAULT_SETTINGS.rates);
        }

        return normalizeSettings(nextSettings);
    }

    async function getSettings() {
        return readStoredSettings();
    }

    async function saveSettings(partialSettings) {
        const currentSettings = await getSettings();
        const nextSettings = mergeSettings(currentSettings, partialSettings);
        await writeStoredSettings(nextSettings);
        return nextSettings;
    }

    function getRate(settings, sourceCurrency, targetCurrency) {
        const safeSettings = normalizeSettings(settings);
        const pairKey = currency.getPairKey(sourceCurrency, targetCurrency);
        const value = safeSettings.rates
            ? (safeSettings.rates[String(targetCurrency || '').toUpperCase()] ?? safeSettings.rates[pairKey])
            : null;

        return typeof value === 'number' && Number.isFinite(value) && value > 0
            ? value
            : null;
    }

    function hasSupportedConversion(settings) {
        const safeSettings = normalizeSettings(settings);
        return Boolean(
            getRate(safeSettings, safeSettings.sourceCurrency, safeSettings.targetCurrency)
        );
    }

    function getActiveTargetProfile(settings) {
        const safeSettings = normalizeSettings(settings);

        return safeSettings.targetCurrency === 'CUSTOM'
            ? safeSettings.customTarget
            : currency.getCurrencyMeta(safeSettings.targetCurrency);
    }

    function getTargetLabel(settings, language) {
        const safeSettings = normalizeSettings(settings);
        return currency.getCurrencyLabel(safeSettings.targetCurrency, language || safeSettings.language, safeSettings.customTarget);
    }

    function getPairDisplay(settings, language) {
        const safeSettings = normalizeSettings(settings);
        const targetLabel = safeSettings.targetCurrency === 'CUSTOM'
            ? `${safeSettings.customTarget.label} (${safeSettings.customTarget.symbol})`
            : safeSettings.targetCurrency;
        const sourceLabel = safeSettings.sourceCurrency;

        if (language) {
            return `${sourceLabel} -> ${targetLabel}`;
        }

        return `${sourceLabel} -> ${targetLabel}`;
    }

    function addSettingsListener(callback) {
        if (!root.chrome || !root.chrome.storage || !root.chrome.storage.onChanged) {
            return function noop() {};
        }

        const handler = function handleStorageChange(changes, areaName) {
            if (areaName !== 'sync' || !changes[constants.STORAGE_KEY]) {
                return;
            }

            callback(normalizeSettings(changes[constants.STORAGE_KEY].newValue));
        };

        root.chrome.storage.onChanged.addListener(handler);

        return function removeListener() {
            root.chrome.storage.onChanged.removeListener(handler);
        };
    }

    return Object.freeze({
        getDefaultSettings,
        normalizeSettings,
        getSettings,
        saveSettings,
        getRate,
        hasSupportedConversion,
        getActiveTargetProfile,
        getTargetLabel,
        getPairDisplay,
        addSettingsListener
    });
});
