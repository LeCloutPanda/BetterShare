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

browser.runtime.onInstalled.addListener(async (details) => {
    if (details.reason === "install") {
        await browser.storage.local.set({ 
            mappings: defaultMappings, 
            params: defaultParams.join(":") 
        });
        
        await loadConfig();
    }

    browser.contextMenus.create({
        id: "bettershare.copypageurl",
        title: "[Better Share] Copy page url",
        contexts: ["page"]
    });
});

browser.runtime.onStartup.addListener(async () => {
    await loadConfig();
});

browser.contextMenus.onClicked.addListener(async (info, tab) => {
  switch (info.menuItemId) {
    case "bettershare.copypageurl":
        try {
            const baseUrl = tab.url;       
            const filteredUrl = await filterUrl(baseUrl);

            browser.tabs.sendMessage(tab.id, { action: "copyToClipboard", content: filteredUrl }, (response) => {
                if (browser.runtime.lastError) {
                    console.error("[BetterShare] Error: ", browser.runtime.lastError.message);
                }
            });
        } catch (err) {
            console.error("[BetterShare] Error: ", err);
        }
      break;
  }
});

browser.runtime.onMessage.addListener(async (request, sender) => {
    if (request.action === "loadConfig") {
        await loadConfig();
        return { loadedMappings, loadedParams };
    }

    if (request.action === "resetConfig") {
        await ResetConfig();
        await loadConfig();
        return { loadedMappings, loadedParams };
    }

    if (request.action === "saveConfig" && request.settings) {
        loadedMappings = request.settings.mappings;
        loadedParams = request.settings.params;

        await SaveConfig();
        return { success: true };
    }

    if (request.action === "filterUrl" && request.clipboard) {
        if (!isValidHttpUrl(request.clipboard)) {
            return { url: request.clipboard };
        }

        try {
            const url = await filterUrl(request.clipboard);
            return { url };
        } catch (err) {
            console.error(err);
            return { url: request.clipboard };
        }
    }
});

async function SaveConfig() {  
    var rawMappings = "";
    for (let index = 0; index < loadedMappings.length; index++) {
        const mapping = loadedMappings[index];
        rawMappings += `${mapping.mask}:${mapping.value}:${mapping.enabled}\n`;
    }
    
    browser.storage.local.set({ mappings: rawMappings, params: loadedParams.join(":") }, () => {});
    console.log("[BetterShare] Saved config data");
}


async function loadConfig() {
    loadedMappings = [];
    loadedParams = [];

    const settings = await browser.storage.local.get(['mappings', 'params']);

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
    await browser.storage.local.set({ mappings: defaultMappings, params: defaultParams.join(":") });
    console.log("[BetterShare] Reset config data");
}

async function filterUrl(baseUrl) {
    try {
        if (loadedMappings.length == 0 || loadedParams.length == 0) await loadConfig();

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
