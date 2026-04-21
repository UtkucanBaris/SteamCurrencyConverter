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

    function getRawCustomTarget(elements, baseSettings) {
        return {
            label: elements.customLabelInput ? elements.customLabelInput.value : baseSettings.customTarget.label,
            symbol: elements.customSymbolInput ? elements.customSymbolInput.value : baseSettings.customTarget.symbol,
            position: elements.customPositionSelect ? elements.customPositionSelect.value : baseSettings.customTarget.position
        };
    }

    function createDraftSettings(baseSettings, elements) {
        return namespace.settings.normalizeSettings({
            ...baseSettings,
            language: elements.languageSelect ? elements.languageSelect.value : baseSettings.language,
            targetCurrency: elements.targetSelect ? elements.targetSelect.value : baseSettings.targetCurrency,
            customTarget: getRawCustomTarget(elements, baseSettings)
        });
    }

    function getSavedRateValue(settings) {
        const safeSettings = namespace.settings.normalizeSettings(settings);

        return namespace.settings.getRate(safeSettings, safeSettings.sourceCurrency, safeSettings.targetCurrency);
    }

    function getDraftRateValue(rawRateValue) {
        const normalized = typeof namespace.format.normalizeRateInput === 'function'
            ? namespace.format.normalizeRateInput(rawRateValue)
            : namespace.format.normalizeNumber(rawRateValue);

        return normalized !== null && normalized > 0 ? normalized : null;
    }

    function getDraftRateInputValue(rawRateInputValue, settings) {
        if (rawRateInputValue !== null) {
            return rawRateInputValue;
        }

        const savedRateValue = getSavedRateValue(settings);
        return savedRateValue === null ? '' : String(savedRateValue);
    }

    function updateDynamicSummary(elements, settings, overrides) {
        const safeSettings = namespace.settings.normalizeSettings(settings);
        const summaryOverrides = overrides || {};
        const customTarget = summaryOverrides.rawCustomTarget || safeSettings.customTarget;
        const targetLabel = safeSettings.targetCurrency === 'CUSTOM'
            ? `${String(customTarget.label || '').trim() || '-'} (${String(customTarget.symbol || '').trim() || '-'})`
            : safeSettings.targetCurrency;
        const hasRateOverride = Object.prototype.hasOwnProperty.call(summaryOverrides, 'rateValue')
            && summaryOverrides.rateValue !== undefined;
        const rateValue = hasRateOverride
            ? summaryOverrides.rateValue
            : getSavedRateValue(safeSettings);
        const rateLabel = rateValue === null
            ? '-'
            : namespace.format.formatExchangeRate(rateValue, safeSettings.language);

        if (elements.pairPreview) {
            elements.pairPreview.textContent = namespace.i18n.t(safeSettings.language, 'pairPreview', {
                target: targetLabel
            });
        }

        if (elements.ratePreview) {
            elements.ratePreview.textContent = namespace.i18n.t(safeSettings.language, 'ratePreview', {
                rate: rateLabel
            });
        }

        if (elements.supportMessage) {
            elements.supportMessage.textContent = rateValue === null
                ? namespace.i18n.t(safeSettings.language, 'statusNeedsRate')
                : namespace.i18n.t(safeSettings.language, 'statusReady');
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
            elements.customLabelInput.value = (renderOptions.rawCustomTarget || safeSettings.customTarget).label;
        }

        if (elements.customSymbolInput) {
            elements.customSymbolInput.value = (renderOptions.rawCustomTarget || safeSettings.customTarget).symbol;
        }

        if (elements.customPositionSelect) {
            elements.customPositionSelect.value = (renderOptions.rawCustomTarget || safeSettings.customTarget).position;
        }

        if (elements.rateInput) {
            elements.rateInput.value = Object.prototype.hasOwnProperty.call(renderOptions, 'rateInputValue')
                ? renderOptions.rateInputValue
                : getDraftRateInputValue(null, safeSettings);
        }

        if (elements.pageBadge) {
            elements.pageBadge.textContent = namespace.i18n.t(
                safeSettings.language,
                pageType === 'options' ? 'optionsBadge' : 'popupBadge'
            );
        }

        updateDynamicSummary(elements, safeSettings, {
            rawCustomTarget: renderOptions.rawCustomTarget,
            rateValue: Object.prototype.hasOwnProperty.call(renderOptions, 'rateValue')
                ? renderOptions.rateValue
                : undefined
        });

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
        let draftRateInputValue = null;

        renderPage(documentNode, elements, currentSettings, pageType, { clearStatus: true });

        if (elements.openOptionsButton) {
            elements.openOptionsButton.addEventListener('click', () => {
                namespace.site.openOptionsPage();
            });
        }

        function renderDraft() {
            const draftSettings = createDraftSettings(currentSettings, elements);
            const rawCustomTarget = getRawCustomTarget(elements, currentSettings);

            renderPage(
                documentNode,
                elements,
                draftSettings,
                pageType,
                {
                    clearStatus: true,
                    rawCustomTarget,
                    rateInputValue: getDraftRateInputValue(draftRateInputValue, draftSettings),
                    rateValue: draftRateInputValue === null
                        ? getSavedRateValue(draftSettings)
                        : getDraftRateValue(draftRateInputValue)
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
                draftRateInputValue = elements.rateInput.value;
                updateDynamicSummary(elements, createDraftSettings(currentSettings, elements), {
                    rawCustomTarget: getRawCustomTarget(elements, currentSettings),
                    rateValue: getDraftRateValue(draftRateInputValue)
                });
                showStatus(elements, '', 'neutral');
            });
        }

        if (elements.customLabelInput) {
            elements.customLabelInput.addEventListener('input', () => {
                updateDynamicSummary(elements, createDraftSettings(currentSettings, elements), {
                    rawCustomTarget: getRawCustomTarget(elements, currentSettings),
                    rateValue: draftRateInputValue === null
                        ? getSavedRateValue(createDraftSettings(currentSettings, elements))
                        : getDraftRateValue(draftRateInputValue)
                });
                showStatus(elements, '', 'neutral');
            });
        }

        if (elements.customSymbolInput) {
            elements.customSymbolInput.addEventListener('input', () => {
                updateDynamicSummary(elements, createDraftSettings(currentSettings, elements), {
                    rawCustomTarget: getRawCustomTarget(elements, currentSettings),
                    rateValue: draftRateInputValue === null
                        ? getSavedRateValue(createDraftSettings(currentSettings, elements))
                        : getDraftRateValue(draftRateInputValue)
                });
                showStatus(elements, '', 'neutral');
            });
        }

        if (elements.customPositionSelect) {
            elements.customPositionSelect.addEventListener('change', () => {
                updateDynamicSummary(elements, createDraftSettings(currentSettings, elements), {
                    rawCustomTarget: getRawCustomTarget(elements, currentSettings),
                    rateValue: draftRateInputValue === null
                        ? getSavedRateValue(createDraftSettings(currentSettings, elements))
                        : getDraftRateValue(draftRateInputValue)
                });
                showStatus(elements, '', 'neutral');
            });
        }

        elements.form.addEventListener('submit', async (event) => {
            event.preventDefault();

            const draftSettings = createDraftSettings(currentSettings, elements);
            const nextRate = typeof namespace.format.normalizeRateInput === 'function'
                ? namespace.format.normalizeRateInput(elements.rateInput ? elements.rateInput.value : '')
                : namespace.format.normalizeNumber(elements.rateInput ? elements.rateInput.value : '');

            if (draftSettings.targetCurrency === 'CUSTOM' && !getRawCustomTarget(elements, currentSettings).label.trim()) {
                showStatus(elements, namespace.i18n.t(elements.languageSelect.value, 'invalidCustomLabelMessage'), 'error');
                return;
            }

            if (draftSettings.targetCurrency === 'CUSTOM' && !getRawCustomTarget(elements, currentSettings).symbol.trim()) {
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
            draftRateInputValue = null;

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
