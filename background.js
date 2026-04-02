chrome.runtime.onMessage.addListener((message) => {
    if (!message || message.type !== 'steam-converter:open-options') {
        return;
    }

    chrome.runtime.openOptionsPage();
});