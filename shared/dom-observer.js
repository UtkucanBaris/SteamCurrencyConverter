(function attachDomObserver(root, factory) {
    const api = factory(root);

    root.SteamCurrencyConverter = root.SteamCurrencyConverter || {};
    root.SteamCurrencyConverter.domObserver = api;

    if (typeof module !== 'undefined' && module.exports) {
        module.exports = api;
    }
})(typeof globalThis !== 'undefined' ? globalThis : this, function createDomObserver(root) {
    function defaultShouldHandleMutation(mutation) {
        return mutation.type === 'characterData'
            || (mutation.type === 'childList' && mutation.addedNodes.length > 0);
    }

    function watchDom(options) {
        if (!root.MutationObserver || !options || !options.target || !options.onChange) {
            return null;
        }

        const schedule = root.requestAnimationFrame
            ? root.requestAnimationFrame.bind(root)
            : function scheduleWithTimeout(callback) {
                return root.setTimeout(callback, 16);
            };

        let queued = false;

        const observer = new root.MutationObserver((mutations) => {
            const shouldHandle = mutations.some((mutation) => {
                if (typeof options.shouldHandleMutation === 'function') {
                    return options.shouldHandleMutation(mutation);
                }

                return defaultShouldHandleMutation(mutation);
            });

            if (!shouldHandle || queued) {
                return;
            }

            queued = true;
            schedule(() => {
                queued = false;
                options.onChange();
            });
        });

        observer.observe(options.target, options.observeOptions || {
            childList: true,
            subtree: true,
            characterData: true
        });

        return observer;
    }

    return Object.freeze({
        watchDom
    });
});