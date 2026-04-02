(function bootstrapSteamContent(root) {
    const namespace = root.SteamCurrencyConverter;

    if (!namespace || !namespace.settings || !namespace.format) {
        return;
    }

    const BUTTON_ID = 'sc-steam-floating-button';
    const DATASET_KEYS = namespace.constants.DATASET_KEYS;
    const TARGET_SELECTORS = [
        '.discount_final_price',
        '.discount_original_price',
        '.game_area_dlc_price',
        '.game_purchase_price',
        '.game_area_purchase_game_dropdown_menu_item_text',
        '[id$="_selected_text"]',
        '.steamdb_prices_top b',
        '.bundle_final_price_with_discount',
        '.bundle_final_package_price',
        '.match_price'
    ].join(', ');

    let currentSettings = namespace.settings.getDefaultSettings();

    function getConversionState() {
        const safeSettings = namespace.settings.normalizeSettings(currentSettings);
        const sampleRate = namespace.settings.getRate(safeSettings, safeSettings.sourceCurrency, safeSettings.targetCurrency);

        return {
            language: safeSettings.language,
            targetCurrency: safeSettings.targetCurrency,
            targetProfile: namespace.settings.getActiveTargetProfile(safeSettings),
            targetLabel: namespace.settings.getTargetLabel(safeSettings, safeSettings.language),
            rate: sampleRate,
            canConvert: sampleRate !== null,
            showButton: safeSettings.ui.showSteamFloatingButton
        };
    }

    function getSourceHtml(element) {
        const originalHtml = element.dataset[DATASET_KEYS.originalHtml];
        const renderedHtml = element.dataset[DATASET_KEYS.renderedHtml];

        if (originalHtml && renderedHtml === element.innerHTML) {
            return originalHtml;
        }

        return element.innerHTML;
    }

    function restoreOriginalHtml(element) {
        const originalHtml = element.dataset[DATASET_KEYS.originalHtml];

        if (originalHtml && element.innerHTML !== originalHtml) {
            element.innerHTML = originalHtml;
        }

        delete element.dataset[DATASET_KEYS.originalHtml];
        delete element.dataset[DATASET_KEYS.renderedHtml];
    }

    function convertElement(element, state) {
        if (!state.canConvert) {
            restoreOriginalHtml(element);
            return;
        }

        const sourceHtml = getSourceHtml(element);
        const pricePattern = namespace.format.getGlobalPriceTokenRegex();
        let changed = false;

        if (!pricePattern) {
            return;
        }

        const nextHtml = sourceHtml.replace(pricePattern, (matchedText) => {
            const detectedSourceCurrency = namespace.format.detectSourceCurrency(matchedText);

            if (!detectedSourceCurrency) {
                return matchedText;
            }

            const sourceAmount = namespace.format.parsePriceText(matchedText, detectedSourceCurrency);
            const rate = namespace.settings.getRate(currentSettings, detectedSourceCurrency, state.targetCurrency);

            if (sourceAmount === null || rate === null) {
                return matchedText;
            }

            changed = true;

            const convertedText = namespace.format.formatCurrency(
                namespace.format.convertAmount(sourceAmount, rate),
                state.targetProfile,
                state.language
            );

            return namespace.format.buildSteamMarkup(matchedText, convertedText);
        });

        if (!changed) {
            return;
        }

        if (nextHtml !== element.innerHTML) {
            element.dataset[DATASET_KEYS.originalHtml] = sourceHtml;
            element.innerHTML = nextHtml;
        }

        element.dataset[DATASET_KEYS.renderedHtml] = nextHtml;
    }

    function convertPrices() {
        const state = getConversionState();

        document.querySelectorAll(TARGET_SELECTORS).forEach((element) => {
            convertElement(element, state);
        });
    }

    function renderButton() {
        const state = getConversionState();
        const existingButton = document.getElementById(BUTTON_ID);

        if (!state.showButton) {
            if (existingButton) {
                existingButton.remove();
            }

            return;
        }

        if (!document.body) {
            return;
        }

        const button = existingButton || document.createElement('button');
        const buttonTitle = state.canConvert
            ? namespace.i18n.t(state.language, 'buttonRateTitle', {
                rate: namespace.format.formatExchangeRate(state.rate, state.language)
            })
            : namespace.i18n.t(state.language, 'buttonNeedsRate', {
            });
        const nextStateKey = `${state.language}|${state.targetCurrency}|${state.targetLabel}|${state.rate}|${state.canConvert}`;

        if (button.dataset.stateKey === nextStateKey && button.isConnected) {
            return;
        }

        button.id = BUTTON_ID;
        button.type = 'button';
        button.className = 'sc-settings-button sc-floating-button';
        button.dataset.stateKey = nextStateKey;
        button.dataset.unsupported = state.canConvert ? 'false' : 'true';
        button.innerHTML = `<span class="sc-floating-button__title">${buttonTitle}</span><span class="sc-floating-button__subtitle">${namespace.i18n.t(state.language, 'manageSettings')}</span>`;

        if (!button.dataset.bound) {
            button.addEventListener('click', () => {
                namespace.site.openOptionsPage();
            });
            button.dataset.bound = 'true';
        }

        if (!button.isConnected) {
            document.body.appendChild(button);
        }
    }

    async function initialize() {
        currentSettings = await namespace.settings.getSettings();
        renderButton();
        convertPrices();

        namespace.settings.addSettingsListener((nextSettings) => {
            currentSettings = nextSettings;
            renderButton();
            convertPrices();
        });

        namespace.domObserver.watchDom({
            target: document.body,
            onChange() {
                renderButton();
                convertPrices();
            }
        });
    }

    initialize();
})(typeof globalThis !== 'undefined' ? globalThis : this);