(function bootstrapPopup(root) {
    const namespace = root.SteamConverter;

    if (!namespace || !namespace.settingsPage) {
        return;
    }

    document.addEventListener('DOMContentLoaded', () => {
        namespace.settingsPage.mountSettingsPage({ pageType: 'popup' });
    });
})(typeof globalThis !== 'undefined' ? globalThis : this);