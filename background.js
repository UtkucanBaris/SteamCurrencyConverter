chrome.runtime.onMessage.addListener((message) => {
    if (!message || message.type !== 'steam-currency-converter:open-options') {
        return;
    }

    chrome.runtime.openOptionsPage();
});