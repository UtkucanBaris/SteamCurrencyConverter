(function attachI18n(root, factory) {
    const api = factory(root);

    root.SteamCurrencyConverter = root.SteamCurrencyConverter || {};
    root.SteamCurrencyConverter.i18n = api;

    if (typeof module !== 'undefined' && module.exports) {
        module.exports = api;
    }
})(typeof globalThis !== 'undefined' ? globalThis : this, function createI18n(root) {
    const MESSAGES = Object.freeze({
        tr: Object.freeze({
            appTitle: 'Steam Currency Converter',
            popupSubtitle: 'Steam ve SteamDB fiyatlarını tek panelden yönet. Hedef para birimini seç, kuru güncelle ve açık sayfalara uygula.',
            optionsSubtitle: 'Hedef para birimi, tek manuel kur ve özel sembol ayarlarını bu sayfadan yönet.',
            summaryEyebrow: 'Aktif Kur',
            scopeEyebrow: 'Ayarlar',
            targetCurrencyLabel: 'Hedef para birimi',
            targetCurrencyHint: 'Hazır para birimlerinden birini seçebilir veya özel bir hedef tanımlayabilirsiniz.',
            manualRateLabel: 'Manuel kur',
            manualRateHint: 'Algilanan her desteklenen kaynak fiyat icin ayni tek carpani kullanir. Algilanamayan fiyatlar atlanir.',
            autoSourceLabel: 'Otomatik kaynak algılama',
            autoSourceHint: 'Kaynak para birimi sembol veya sonekten otomatik algilanir. Her kaynak para icin ayri kur tutulmaz.',
            languageLabel: 'Arayüz dili',
            customSectionTitle: 'Özel hedef ayarı',
            customLabelLabel: 'Özel ad',
            customLabelHint: 'Örn. Euro, Dolar, Jeton veya istediğiniz başka bir ad.',
            customSymbolLabel: 'Özel sembol',
            customSymbolHint: 'Örn. €, $, kr veya istediğiniz herhangi bir sembol.',
            customPositionLabel: 'Sembol konumu',
            customPositionPrefix: 'Tutarın önünde',
            customPositionSuffix: 'Tutarın sonunda',
            saveButton: 'Ayarları kaydet',
            openOptions: 'Gelişmiş ayarlar',
            savedMessage: 'Ayarlar kaydedildi. Açık sekmeler otomatik olarak güncellenecek.',
            invalidRateMessage: 'Geçerli bir kur girin.',
            invalidCustomLabelMessage: 'Özel hedef için geçerli bir ad girin.',
            invalidCustomSymbolMessage: 'Özel hedef için geçerli bir sembol girin.',
            popupBadge: 'Hızlı Panel',
            optionsBadge: 'Ayarlar',
            statusReady: 'Steam ve SteamDB açık sekmeleri kayıtlı kur ile yeniden hesaplanır.',
            statusNeedsRate: 'Dönüşümün çalışması için önce bir kur kaydetmeniz gerekir.',
            pairPreview: 'Hedef: {{target}}',
            ratePreview: 'Kur: {{rate}}',
            supportedSitesTitle: 'Desteklenen Alanlar',
            supportedSitesSteam: 'Steam mağazası, ürün kartları, bundle, DLC ve bölgesel fiyat blokları',
            supportedSitesSteamDb: 'SteamDB satış tablosu ve dinamik yeniden çizimler',
            storageInfo: 'Chrome storage, popup, options sayfası ve aktif content scriptler arasında ortak kullanılır.',
            futureCurrencyCallout: 'Kaynak para birimi otomatik algilanir. Hedef para birimini secip tek bir carpani kaydetmeniz yeterlidir; desteklenmeyen fiyatlar atlanir.',
            buttonSetRate: 'Kur gir',
            buttonRateTitle: 'Kur: {{rate}}',
            buttonNeedsRate: 'Kur bekleniyor',
            manageSettings: 'Ayarları aç',
            targetOptionCustom: 'Özel hedef',
            languageOptionTr: 'Türkçe',
            languageOptionEn: 'English'
        }),
        en: Object.freeze({
            appTitle: 'Steam Currency Converter',
            popupSubtitle: 'Manage Steam and SteamDB prices from one panel. Choose a target currency, update the rate, and apply it instantly.',
            optionsSubtitle: 'Control the target currency, single manual rate, and custom symbol settings from one page.',
            summaryEyebrow: 'Current Rate',
            scopeEyebrow: 'Settings',
            targetCurrencyLabel: 'Target currency',
            targetCurrencyHint: 'Choose a built-in currency or define your own custom target.',
            manualRateLabel: 'Manual rate',
            manualRateHint: 'The same saved multiplier is applied to each detected supported source price. Unsupported or unrecognized prices are skipped.',
            autoSourceLabel: 'Automatic detection',
            autoSourceHint: 'The source currency is inferred from the visible symbol or suffix. The extension does not store a separate rate for each source currency.',
            languageLabel: 'Interface language',
            customSectionTitle: 'Custom target setup',
            customLabelLabel: 'Custom label',
            customLabelHint: 'For example Euro, Dollar, Credit, or any custom name you want.',
            customSymbolLabel: 'Custom symbol',
            customSymbolHint: 'For example €, $, kr, or any symbol you want to render.',
            customPositionLabel: 'Symbol position',
            customPositionPrefix: 'Before amount',
            customPositionSuffix: 'After amount',
            saveButton: 'Save settings',
            openOptions: 'Advanced settings',
            savedMessage: 'Settings saved. Open tabs will refresh automatically.',
            invalidRateMessage: 'Enter a valid rate.',
            invalidCustomLabelMessage: 'Enter a valid custom target label.',
            invalidCustomSymbolMessage: 'Enter a valid custom target symbol.',
            popupBadge: 'Quick panel',
            optionsBadge: 'Settings',
            statusReady: 'Open Steam and SteamDB tabs will recalculate with the saved rate.',
            statusNeedsRate: 'Save a rate first to enable conversion.',
            pairPreview: 'Target: {{target}}',
            ratePreview: 'Rate: {{rate}}',
            supportedSitesTitle: 'Supported surfaces',
            supportedSitesSteam: 'Steam store cards, product areas, bundles, DLC lists, and regional price blocks',
            supportedSitesSteamDb: 'SteamDB sales tables and dynamic re-renders',
            storageInfo: 'Chrome storage is shared between the popup, options page, and the active content scripts.',
            futureCurrencyCallout: 'The source currency is detected automatically. You only need to choose the target currency and save a single multiplier; unsupported prices are skipped.',
            buttonSetRate: 'Set rate',
            buttonRateTitle: 'Rate: {{rate}}',
            buttonNeedsRate: 'Waiting for rate',
            manageSettings: 'Open settings',
            targetOptionCustom: 'Custom target',
            languageOptionTr: 'Turkish',
            languageOptionEn: 'English'
        })
    });

    function interpolate(template, replacements) {
        return Object.keys(replacements || {}).reduce((result, key) => {
            return result.replace(new RegExp(`{{${key}}}`, 'g'), String(replacements[key]));
        }, template);
    }

    function resolveI18next() {
        if (root && root.i18next) {
            return root.i18next;
        }

        if (typeof require === 'function') {
            try {
                const loaded = require('i18next');
                return loaded && loaded.default ? loaded.default : loaded;
            } catch (error) {
                return null;
            }
        }

        return null;
    }

    function createI18nEngine() {
        const baseEngine = resolveI18next();

        if (!baseEngine || typeof baseEngine.createInstance !== 'function') {
            return null;
        }

        const engine = baseEngine.createInstance();

        engine.init({
            lng: 'tr',
            fallbackLng: 'en',
            initImmediate: false,
            interpolation: {
                escapeValue: false
            },
            resources: {
                tr: { translation: MESSAGES.tr },
                en: { translation: MESSAGES.en }
            }
        });

        return engine;
    }

    const i18nEngine = createI18nEngine();

    function t(language, key, replacements) {
        const safeLanguage = language === 'en' ? 'en' : 'tr';

        if (i18nEngine) {
            return i18nEngine.t(key, {
                lng: safeLanguage,
                ...(replacements || {})
            });
        }

        const dictionary = MESSAGES[safeLanguage] || MESSAGES.tr;
        const fallback = MESSAGES.en[key] || key;
        const template = dictionary[key] || fallback;

        return interpolate(template, replacements || {});
    }

    function applyTranslations(documentNode, language) {
        if (!documentNode) {
            return;
        }

        documentNode.querySelectorAll('[data-i18n]').forEach((node) => {
            node.textContent = t(language, node.dataset.i18n);
        });

        documentNode.querySelectorAll('[data-i18n-placeholder]').forEach((node) => {
            node.setAttribute('placeholder', t(language, node.dataset.i18nPlaceholder));
        });

        documentNode.querySelectorAll('[data-i18n-title]').forEach((node) => {
            node.setAttribute('title', t(language, node.dataset.i18nTitle));
        });
    }

    return Object.freeze({
        MESSAGES,
        t,
        applyTranslations
    });
});
