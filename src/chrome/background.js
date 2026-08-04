const defaultMappings = 
`twitter.com:fxtwitter.com:true
x.com:fxtwitter.com:true
instagram.com:kkinstagram.com:true
tumblr.com:tpmblr.com:true
reddit.com:rxddit.com:true
furaffinity.net:true
bsky.app:fxbsky.app:true
tiktok.com:vxtiktok.com:true`;

const defaultParams = [
    'utm_source', 'utm_medium', 'utm_campaign', 'utm_term', 'utm_content', 'fbclid',
    'gclid', 'igshid', 'ref', 'ref_src', 'source', 'si', 'ab_channel', 'is_from_webapp',
    'sender_device', 's'
];

var loadedMappings = [];
var loadedParams = [];

chrome.runtime.onInstalled.addListener(async (details) => {
    if (details.reason == "install") 
    {
        chrome.storage.local.set({ mappings: defaultMappings, params: defaultParams.join(":") }, () => {});
        await loadConfig();
    }

    chrome.contextMenus.create({
        id: "bettershare.copypageurl",
        title: "[Better Share] Copy page url",
        contexts: ["page"]
    });
    });

chrome.runtime.onStartup.addListener(async () => {
    await loadConfig();
});

chrome.contextMenus.onClicked.addListener(async (info, tab) => {
    if (info.menuItemId === "bettershare.copypageurl" && tab.id && tab.url) {
        try {
            const baseUrl = tab.url;       
            const filteredUrl = await filterUrl(baseUrl);

            chrome.tabs.sendMessage(tab.id, { action: "copyToClipboard", content: filteredUrl }, (response) => {
                if (chrome.runtime.lastError) {
                    console.error("[BetterShare] Error: ", chrome.runtime.lastError.message);
                }
            });
        } catch (err) {
            console.error("[BetterShare] Error: ", err);
        }
    }
});

chrome.runtime.onMessage.addListener(async (request, sender, sendResponse) => {
    if (request.action === "filterUrl" && request.clipboard) {
        if (loadedMappings.length == 0 || loadedParams.length == 0) await loadConfig();

        if (!isValidHttpUrl(request.clipboard)) sendResponse({ url: request.clipboard }); ;
        
        filterUrl(request.clipboard).then((url) => {
            sendResponse({ url });
        }).catch((err) => {
            console.error("Error in filterUrl:", err);
            sendResponse({ url: request.clipboard }); 
        });
        return true; 
    } 
    else if (request.action === "loadConfig") {
        await loadConfig();
        sendResponse({ loadedMappings, loadedParams });
    }
    else if (request.action === "resetConfig") {
        await ResetConfig();
        await loadConfig();
        sendResponse({ loadedMappings, loadedParams });
    }
    else if (request.action === "saveConfig" && request.settings) {
        loadedMappings = request.settings.mappings;
        loadedParams = request.settings.params;
        await SaveConfig();
        return true;
    }
});

async function SaveConfig() {  
    var rawMappings = "";
    for (let index = 0; index < loadedMappings.length; index++) {
        const mapping = loadedMappings[index];
        rawMappings += `${mapping.mask}:${mapping.value}:${mapping.enabled}\n`;
    }
    
    chrome.storage.local.set({ mappings: rawMappings, params: loadedParams.join(":") }, () => {});
    console.log("[BetterShare] Saved config data");
}


async function loadConfig() {
    loadedMappings = [];
    loadedParams = [];

    const settings = await new Promise(resolve => {
        chrome.storage.local.get(['mappings', 'params'], resolve);
    });

    const mappings = settings.mappings;
    mappings.split("\n").forEach(map => {
        var values = map.split(":");
        var mask = values[0];
        var value = values[1];
        var enabled = values[2];

        if (mask === undefined) return;
        if (mask === undefined) return;
        if (enabled === undefined) return;

        const data = { 
            "mask": mask,
            "value": value,
            "enabled": enabled
        }

        loadedMappings.push(data);
    });

    loadedParams = settings.params.split(":");
    console.log("[BetterShare] Loaded config data");
}

async function ResetConfig() {
    chrome.storage.local.set({ mappings: defaultMappings, params: defaultParams.join(":") }, () => {});
    console.log("[BetterShare] Reset config data");
}

async function filterUrl(baseUrl) {
    try {
        const url = new URL(baseUrl);
        
        for (const proxy of loadedMappings) {
            if (proxy.enabled === "true" && url.hostname.includes(proxy.mask)) {
                url.hostname = url.hostname.replace(proxy.mask, proxy.value);
                break;
            }
        }

        for (const key of [...url.searchParams.keys()]) {
            if (loadedParams.includes(key)) {
                url.searchParams.delete(key);
            }
        }

        return url.toString();
    } catch (err) {
        console.error("[BetterShare] Failed to filter Url: ", err);
        return baseUrl;
    }
}

function isValidHttpUrl(url) {
    return /^https?:\/\/[^\s/$.?#].[^\s]*$/i.test(url);
}
