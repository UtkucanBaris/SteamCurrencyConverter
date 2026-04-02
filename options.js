(function bootstrapOptions(root) {
    const namespace = root.SteamConverter;

    if (!namespace || !namespace.settingsPage) {
        return;
    }

    document.addEventListener('DOMContentLoaded', () => {
        namespace.settingsPage.mountSettingsPage({ pageType: 'options' });
    });
})(typeof globalThis !== 'undefined' ? globalThis : this);