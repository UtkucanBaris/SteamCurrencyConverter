(function attachSettingsPage(root, factory) {
    const api = factory(root);

    root.SteamCurrencyConverter = root.SteamCurrencyConverter || {};
    root.SteamCurrencyConverter.settingsPage = api;

    if (typeof module !== 'undefined' && module.exports) {
        module.exports = api;
    }
})(typeof globalThis !== 'undefined' ? globalThis : this, function createSettingsPage(root) {
    const namespace = root.SteamCurrencyConverter;

    function getElements(documentNode) {
        return {
            pageBadge: documentNode.getElementById('pageBadge'),
            pairPreview: documentNode.getElementById('pairPreview'),
            ratePreview: documentNode.getElementById('ratePreview'),
            supportMessage: documentNode.getElementById('supportMessage'),
            form: documentNode.getElementById('settingsForm'),
            targetSelect: documentNode.getElementById('targetCurrency'),
            rateInput: documentNode.getElementById('rateInput'),
            languageSelect: documentNode.getElementById('languageSelect'),
            statusMessage: documentNode.getElementById('statusMessage'),
            openOptionsButton: documentNode.getElementById('openOptionsButton'),
            customTargetFields: documentNode.getElementById('customTargetFields'),
            customLabelInput: documentNode.getElementById('customTargetLabel'),
            customSymbolInput: documentNode.getElementById('customTargetSymbol'),
            customPositionSelect: documentNode.getElementById('customTargetPosition')
        };
    }

    function buildLanguageOptions(selectElement, language) {
        if (!selectElement) {
            return;
        }

        const options = [
            { value: 'tr', label: namespace.i18n.t(language, 'languageOptionTr') },
            { value: 'en', label: namespace.i18n.t(language, 'languageOptionEn') }
        ];

        selectElement.innerHTML = options.map((option) => {
            return `<option value="${option.value}">${option.label}</option>`;
        }).join('');
    }

    function buildTargetOptions(selectElement, language, customTarget) {
        if (!selectElement) {
            return;
        }

        const options = namespace.currency.getAvailableTargetCurrencies().map((currencyCode) => {
            return {
                value: currencyCode,
                label: currencyCode === 'CUSTOM'
                    ? namespace.i18n.t(language, 'targetOptionCustom')
                    : namespace.currency.getCurrencyLabel(currencyCode, language, customTarget)
            };
        });

        selectElement.innerHTML = options.map((option) => {
            return `<option value="${option.value}">${option.label}</option>`;
        }).join('');
    }

    function buildCustomPositionOptions(selectElement, language) {
        if (!selectElement) {
            return;
        }

        const options = [
            { value: 'prefix', label: namespace.i18n.t(language, 'customPositionPrefix') },
            { value: 'suffix', label: namespace.i18n.t(language, 'customPositionSuffix') }
        ];

        selectElement.innerHTML = options.map((option) => {
            return `<option value="${option.value}">${option.label}</option>`;
        }).join('');
    }

    function showStatus(elements, text, tone) {
        if (!elements.statusMessage) {
            return;
        }

        elements.statusMessage.textContent = text || '';
        elements.statusMessage.dataset.tone = tone || 'neutral';
    }

    function toggleCustomFields(elements, targetCurrency) {
        if (!elements.customTargetFields) {
            return;
        }

        elements.customTargetFields.classList.toggle('is-hidden', targetCurrency !== 'CUSTOM');
    }

    function createDraftSettings(baseSettings, elements) {
        return namespace.settings.normalizeSettings({
            ...baseSettings,
            language: elements.languageSelect ? elements.languageSelect.value : baseSettings.language,
            targetCurrency: elements.targetSelect ? elements.targetSelect.value : baseSettings.targetCurrency,
            customTarget: {
                label: elements.customLabelInput ? elements.customLabelInput.value : baseSettings.customTarget.label,
                symbol: elements.customSymbolInput ? elements.customSymbolInput.value : baseSettings.customTarget.symbol,
                position: elements.customPositionSelect ? elements.customPositionSelect.value : baseSettings.customTarget.position
            }
        });
    }

    function getConfiguredRateCount(settings) {
        const safeSettings = namespace.settings.normalizeSettings(settings);

        return namespace.settings.getRate(safeSettings, safeSettings.sourceCurrency, safeSettings.targetCurrency) !== null ? 1 : 0;
    }

    function updateDynamicSummary(elements, settings) {
        const targetLabel = settings.targetCurrency === 'CUSTOM'
            ? `${settings.customTarget.label} (${settings.customTarget.symbol})`
            : settings.targetCurrency;
        const rateValue = namespace.settings.getRate(settings, settings.sourceCurrency, settings.targetCurrency);
        const rateLabel = rateValue === null
            ? '—'
            : namespace.format.formatExchangeRate(rateValue, settings.language);

        if (elements.pairPreview) {
            elements.pairPreview.textContent = namespace.i18n.t(settings.language, 'pairPreview', {
                target: targetLabel
            });
        }

        if (elements.ratePreview) {
            elements.ratePreview.textContent = namespace.i18n.t(settings.language, 'ratePreview', {
                rate: rateLabel
            });
        }

        if (elements.supportMessage) {
            elements.supportMessage.textContent = rateValue === null
                ? namespace.i18n.t(settings.language, 'statusNeedsRate')
                : namespace.i18n.t(settings.language, 'statusReady');
        }
    }

    function renderPage(documentNode, elements, settings, pageType, options) {
        const safeSettings = namespace.settings.normalizeSettings(settings);
        const renderOptions = options || {};

        documentNode.documentElement.lang = safeSettings.language;
        namespace.i18n.applyTranslations(documentNode, safeSettings.language);
        buildLanguageOptions(elements.languageSelect, safeSettings.language);
        buildTargetOptions(elements.targetSelect, safeSettings.language, safeSettings.customTarget);
        buildCustomPositionOptions(elements.customPositionSelect, safeSettings.language);

        toggleCustomFields(elements, safeSettings.targetCurrency);

        if (elements.languageSelect) {
            elements.languageSelect.value = safeSettings.language;
        }

        if (elements.targetSelect) {
            elements.targetSelect.value = safeSettings.targetCurrency;
        }

        if (elements.customLabelInput) {
            elements.customLabelInput.value = safeSettings.customTarget.label;
        }

        if (elements.customSymbolInput) {
            elements.customSymbolInput.value = safeSettings.customTarget.symbol;
        }

        if (elements.customPositionSelect) {
            elements.customPositionSelect.value = safeSettings.customTarget.position;
        }

        if (elements.rateInput) {
            const rateValue = namespace.settings.getRate(safeSettings, safeSettings.sourceCurrency, safeSettings.targetCurrency);
            elements.rateInput.value = rateValue === null ? '' : String(rateValue);
        }

        if (elements.pageBadge) {
            elements.pageBadge.textContent = namespace.i18n.t(
                safeSettings.language,
                pageType === 'options' ? 'optionsBadge' : 'popupBadge'
            );
        }

        updateDynamicSummary(elements, safeSettings);

        if (renderOptions.statusKey) {
            showStatus(elements, namespace.i18n.t(safeSettings.language, renderOptions.statusKey), renderOptions.statusTone);
        } else if (renderOptions.clearStatus) {
            showStatus(elements, '', 'neutral');
        }
    }

    async function mountSettingsPage(config) {
        const pageConfig = config || {};
        const pageType = pageConfig.pageType || 'popup';
        const documentNode = pageConfig.document || root.document;
        const elements = getElements(documentNode);

        if (!elements.form) {
            return null;
        }

        let currentSettings = await namespace.settings.getSettings();
        renderPage(documentNode, elements, currentSettings, pageType, { clearStatus: true });

        if (elements.openOptionsButton) {
            elements.openOptionsButton.addEventListener('click', () => {
                namespace.site.openOptionsPage();
            });
        }

        function renderDraft() {
            const draftSettings = createDraftSettings(currentSettings, elements);

            renderPage(
                documentNode,
                elements,
                draftSettings,
                pageType,
                {
                    clearStatus: true
                }
            );
        }

        if (elements.languageSelect) {
            elements.languageSelect.addEventListener('change', () => {
                renderDraft();
            });
        }

        if (elements.targetSelect) {
            elements.targetSelect.addEventListener('change', () => {
                renderDraft();
            });
        }

        if (elements.rateInput) {
            elements.rateInput.addEventListener('input', () => {
                const draftSettings = createDraftSettings(currentSettings, elements);
                const draftRate = namespace.format.normalizeNumber(elements.rateInput.value);
                const previewSettings = namespace.settings.normalizeSettings({
                    ...draftSettings,
                    rates: {
                        ...currentSettings.rates,
                        [draftSettings.targetCurrency]: draftRate
                    }
                });

                updateDynamicSummary(elements, previewSettings);
                showStatus(elements, '', 'neutral');
            });
        }

        if (elements.customLabelInput) {
            elements.customLabelInput.addEventListener('input', () => {
                updateDynamicSummary(elements, createDraftSettings(currentSettings, elements));
                showStatus(elements, '', 'neutral');
            });
        }

        if (elements.customSymbolInput) {
            elements.customSymbolInput.addEventListener('input', () => {
                updateDynamicSummary(elements, createDraftSettings(currentSettings, elements));
                showStatus(elements, '', 'neutral');
            });
        }

        if (elements.customPositionSelect) {
            elements.customPositionSelect.addEventListener('change', () => {
                updateDynamicSummary(elements, createDraftSettings(currentSettings, elements));
                showStatus(elements, '', 'neutral');
            });
        }

        elements.form.addEventListener('submit', async (event) => {
            event.preventDefault();

            const draftSettings = createDraftSettings(currentSettings, elements);
            const nextRate = namespace.format.normalizeNumber(elements.rateInput ? elements.rateInput.value : '');

            if (draftSettings.targetCurrency === 'CUSTOM' && !draftSettings.customTarget.label.trim()) {
                showStatus(elements, namespace.i18n.t(elements.languageSelect.value, 'invalidCustomLabelMessage'), 'error');
                return;
            }

            if (draftSettings.targetCurrency === 'CUSTOM' && !draftSettings.customTarget.symbol.trim()) {
                showStatus(elements, namespace.i18n.t(elements.languageSelect.value, 'invalidCustomSymbolMessage'), 'error');
                return;
            }

            if (nextRate === null || nextRate <= 0) {
                showStatus(elements, namespace.i18n.t(elements.languageSelect.value, 'invalidRateMessage'), 'error');
                return;
            }

            currentSettings = await namespace.settings.saveSettings({
                language: draftSettings.language,
                targetCurrency: draftSettings.targetCurrency,
                customTarget: draftSettings.customTarget,
                rates: {
                    ...currentSettings.rates,
                    [draftSettings.targetCurrency]: nextRate
                }
            });

            renderPage(documentNode, elements, currentSettings, pageType, {
                statusKey: 'savedMessage',
                statusTone: 'success'
            });
        });

        return {
            getSettings() {
                return currentSettings;
            }
        };
    }

    return Object.freeze({
        mountSettingsPage
    });
});