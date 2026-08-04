browser.runtime.onMessage.addListener((message, sender, sendResponse) => {
    if (message.action === "copyToClipboard" && message.content) {
        navigator.clipboard.writeText(message.content)
            .then(() => {
                console.log("[BetterShare] Content copied to clipboard:", message.content);
                sendResponse({ success: true });
            })
            .catch(err => {
                console.error("[BetterShare] Error: ", err);
                sendResponse({ success: false, error: err.message });
            });
        return true;
    }
});