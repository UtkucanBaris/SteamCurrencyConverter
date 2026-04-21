(function bootstrapSteamDbContent(root) {
    const namespace = root.SteamCurrencyConverter;

    if (!namespace || !namespace.settings || !namespace.format) {
        return;
    }

    const BUTTON_ID = 'sc-steamdb-header-button';
    const DATASET_KEYS = namespace.constants.DATASET_KEYS;
    const EXTENSION_PRICE_SELECTOR = '.sc-price-block, .sc-converted-price, .sc-original-price';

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
            showButton: safeSettings.ui.showSteamDbHeaderButton
        };
    }

    function getSourceHtml(element) {
        const originalHtml = element.dataset[DATASET_KEYS.originalHtml];
        const renderedHtml = element.dataset[DATASET_KEYS.renderedHtml];
        const currentHtml = element.innerHTML;
        const hasInjectedMarkup = namespace.format.containsInjectedPriceMarkup(currentHtml);

        if (originalHtml && (renderedHtml === currentHtml || hasInjectedMarkup)) {
            return originalHtml;
        }

        return hasInjectedMarkup ? null : currentHtml;
    }

    function restoreOriginalHtml(element) {
        const originalHtml = element.dataset[DATASET_KEYS.originalHtml];

        if (originalHtml && element.innerHTML !== originalHtml) {
            element.innerHTML = originalHtml;
        }

        delete element.dataset[DATASET_KEYS.originalHtml];
        delete element.dataset[DATASET_KEYS.renderedHtml];
    }

    function isManagedPriceCell(element) {
        return Boolean(
            element
            && (
                element.dataset[DATASET_KEYS.originalHtml]
                || element.dataset[DATASET_KEYS.renderedHtml]
                || namespace.format.containsInjectedPriceMarkup(element.innerHTML)
            )
        );
    }

    function shouldConvertPriceCell(element) {
        if (!element) {
            return false;
        }

        if (isManagedPriceCell(element)) {
            return true;
        }

        return !element.querySelector(EXTENSION_PRICE_SELECTOR);
    }

    function findPriceHeader() {
        const explicitHeader = document.querySelector('th[data-name="price"]');

        if (explicitHeader) {
            return explicitHeader;
        }

        return Array.from(document.querySelectorAll('table.table-sales thead th')).find((headerCell) => {
            return /price/i.test((headerCell.textContent || '').trim());
        }) || null;
    }

    function findPriceColumnIndex() {
        const headerCell = findPriceHeader();

        if (headerCell && typeof headerCell.cellIndex === 'number') {
            return headerCell.cellIndex;
        }

        return -1;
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

        const headerCell = findPriceHeader();

        if (!headerCell) {
            return;
        }

        const container = headerCell.querySelector('.dt-column-header') || headerCell;
        const button = existingButton || document.createElement('button');
        const buttonTitle = state.canConvert
            ? namespace.i18n.t(state.language, 'buttonRateTitle', {
                rate: namespace.format.formatExchangeRate(state.rate, state.language)
            })
            : namespace.i18n.t(state.language, 'buttonNeedsRate', {
            });
        const nextStateKey = `${state.language}|${state.targetCurrency}|${state.targetLabel}|${state.rate}|${state.canConvert}`;

        if (button.dataset.stateKey === nextStateKey && button.parentElement === container) {
            return;
        }

        button.id = BUTTON_ID;
        button.type = 'button';
        button.className = 'sc-settings-button sc-header-button';
        button.dataset.stateKey = nextStateKey;
        button.dataset.unsupported = state.canConvert ? 'false' : 'true';
        button.innerHTML = `<span class="sc-header-button__dot"></span><span>${buttonTitle}</span>`;

        if (!button.dataset.bound) {
            button.addEventListener('click', (event) => {
                event.preventDefault();
                event.stopPropagation();
                namespace.site.openOptionsPage();
            });
            button.dataset.bound = 'true';
        }

        container.appendChild(button);
    }

    function convertPrices() {
        const state = getConversionState();
        const priceColumnIndex = findPriceColumnIndex();

        if (priceColumnIndex < 0) {
            return;
        }

        document.querySelectorAll('table.table-sales tbody tr').forEach((row) => {
            const priceCell = row.cells.item(priceColumnIndex);

            if (!priceCell) {
                return;
            }

            if (!shouldConvertPriceCell(priceCell)) {
                return;
            }

            const sourceHtml = getSourceHtml(priceCell);
            const detectedSourceCurrency = namespace.format.detectSourceCurrency(sourceHtml);
            const sourceAmount = detectedSourceCurrency
                ? namespace.format.parseMinorUnits(priceCell.getAttribute('data-sort'), detectedSourceCurrency)
                : null;
            const rate = detectedSourceCurrency
                ? namespace.settings.getRate(currentSettings, detectedSourceCurrency, state.targetCurrency)
                : null;

            if (!state.canConvert || sourceHtml === null || !detectedSourceCurrency || sourceAmount === null || rate === null) {
                restoreOriginalHtml(priceCell);
                return;
            }

            const convertedText = namespace.format.formatCurrency(
                namespace.format.convertAmount(sourceAmount, rate),
                state.targetProfile,
                state.language
            );
            const nextHtml = namespace.format.buildSteamDbMarkup(
                convertedText,
                namespace.format.formatOriginalAmount(sourceAmount, detectedSourceCurrency, state.language)
            );

            if (nextHtml !== priceCell.innerHTML) {
                priceCell.dataset[DATASET_KEYS.originalHtml] = sourceHtml;
                priceCell.innerHTML = nextHtml;
            }

            priceCell.dataset[DATASET_KEYS.renderedHtml] = nextHtml;
        });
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
            observeOptions: {
                childList: true,
                subtree: true
            },
            onChange() {
                renderButton();
                convertPrices();
            }
        });
    }

    initialize();
})(typeof globalThis !== 'undefined' ? globalThis : this);
