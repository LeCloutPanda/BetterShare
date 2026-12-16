const { defaultMappings, defaultParams, parseMappings, parseParams, applyFilter, isBareUrl } = BetterShareFilter;

let bsMappings = [];
let bsParams = [];

function publishConfig() {
    window.dispatchEvent(new CustomEvent("bettershare:config", {
        detail: JSON.stringify({ mappings: bsMappings, params: bsParams })
    }));
}

async function loadCachedConfig() {
    const settings = await chrome.storage.local.get(["mappings", "params"]);
    bsMappings = parseMappings(settings.mappings ?? defaultMappings);
    bsParams = parseParams(settings.params ?? defaultParams.join(":"));
    publishConfig();
}

loadCachedConfig();
chrome.storage.onChanged.addListener(loadCachedConfig);
window.addEventListener("bettershare:request", publishConfig);

function getSelectedText() {
    const el = document.activeElement;
    if (el && (el.tagName === "TEXTAREA" || el.tagName === "INPUT") &&
        typeof el.selectionStart === "number") {
        return el.value.slice(el.selectionStart, el.selectionEnd);
    }
    return window.getSelection().toString();
}

document.addEventListener("copy", (e) => {
    const selected = getSelectedText().trim();
    if (!isBareUrl(selected)) return;

    const filtered = applyFilter(selected, bsMappings, bsParams);
    if (filtered === selected) return;

    e.clipboardData.setData("text/plain", filtered);
    e.preventDefault();
});

// Context menu "Copy page url" (message sent from background.js).
chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
    if (message.action !== "copyToClipboard" || !message.content) return;

    const fallback = () => {
        const ta = document.createElement("textarea");
        ta.value = message.content;
        ta.style.position = "fixed";
        ta.style.opacity = "0";
        document.body.appendChild(ta);
        ta.select();
        const ok = document.execCommand("copy");
        ta.remove();
        return ok;
    };

    navigator.clipboard.writeText(message.content)
        .then(() => {
            console.log("[BetterShare] Copied:", message.content);
            sendResponse({ success: true });
        })
        .catch((err) => {
            console.warn("[BetterShare] writeText failed, using fallback:", err);
            sendResponse({ success: fallback() });
        });

    return true;
});