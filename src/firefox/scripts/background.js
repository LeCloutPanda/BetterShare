if (typeof importScripts === "function") {
    importScripts("/scripts/filter.js");
}
const { defaultMappings, defaultParams, parseMappings, parseParams, applyFilter } = BetterShareFilter;

var loadedMappings = [];
var loadedParams = [];
var configPromise = null;

function ensureConfig() {
    if (!configPromise) configPromise = loadConfig();
    return configPromise;
}

chrome.storage.onChanged.addListener(() => { configPromise = null; });

chrome.runtime.onInstalled.addListener(async (details) => {
    if (details.reason === "install") {
        await chrome.storage.local.set({
            mappings: defaultMappings,
            params: defaultParams.join(":")
        });
    }

    chrome.contextMenus.removeAll(() => {
        chrome.contextMenus.create({
            id: "bettershare.copypageurl",
            title: "[Better Share] Copy page url",
            contexts: ["page"]
        });
    });
});

chrome.contextMenus.onClicked.addListener(async (info, tab) => {
    if (info.menuItemId !== "bettershare.copypageurl" || !tab?.id || !info.pageUrl) return;

    try {
        const filteredUrl = await filterUrl(info.pageUrl);

        if (typeof importScripts !== "function") {
            try {
                await navigator.clipboard.writeText(filteredUrl);
                return;
            } catch (err) {
                console.warn("[BetterShare] background copy failed, using content script:", err);
            }
        }

        chrome.tabs.sendMessage(
            tab.id,
            { action: "copyToClipboard", content: filteredUrl },
            { frameId: 0 },
            () => {
                if (chrome.runtime.lastError) {
                    console.error("[BetterShare] Error: ", chrome.runtime.lastError.message);
                }
            }
        );
    } catch (err) {
        console.error("[BetterShare] Error: ", err);
    }
});

chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
    if (request.action === "filterUrl" && request.clipboard) {
        filterUrl(request.clipboard)
            .then((url) => sendResponse({ url }))
            .catch(() => sendResponse({ url: request.clipboard }));
        return true;
    }

    if (request.action === "loadConfig") {
        configPromise = null;
        ensureConfig().then(() => sendResponse({ loadedMappings, loadedParams }));
        return true;
    }

    if (request.action === "resetConfig") {
        resetConfig()
            .then(() => { configPromise = null; return ensureConfig(); })
            .then(() => sendResponse({ loadedMappings, loadedParams }));
        return true;
    }

    if (request.action === "saveConfig" && request.settings) {
        loadedMappings = request.settings.mappings;
        loadedParams = request.settings.params;
        saveConfig().then(() => sendResponse({ success: true }));
        return true;
    }
});

async function saveConfig() {
    let rawMappings = "";
    for (const mapping of loadedMappings) {
        rawMappings += `${mapping.mask}:${mapping.value}:${mapping.enabled}:${mapping.stripAll}\n`;
    }

    await chrome.storage.local.set({ mappings: rawMappings, params: loadedParams.join(":") });
    console.log("[BetterShare] Saved config data");
}

async function loadConfig() {
    const settings = await chrome.storage.local.get(["mappings", "params"]);

    loadedMappings = parseMappings(settings.mappings ?? defaultMappings);
    loadedParams = parseParams(settings.params ?? defaultParams.join(":"));
    console.log("[BetterShare] Loaded config data");
}

async function resetConfig() {
    await chrome.storage.local.set({
        mappings: defaultMappings,
        params: defaultParams.join(":")
    });
    console.log("[BetterShare] Reset config data");
}

async function filterUrl(baseUrl) {
    await ensureConfig();
    return applyFilter(baseUrl, loadedMappings, loadedParams);
}