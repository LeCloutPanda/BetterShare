var BetterShareFilter = (() => {
    const defaultMappings =
    `twitter.com:fxtwitter.com:true
    x.com:fxtwitter.com:true
    tumblr.com:tpmblr.com:true
    reddit.com:rxddit.com:true
    furaffinity.net:fxfuraffinity.net:true
    bsky.app:fxbsky.app:true
    tiktok.com:vxtiktok.com:true`;

    const defaultParams = [
        'utm_source', 'utm_medium', 'utm_campaign', 'utm_term', 'utm_content', 'fbclid',
        'gclid', 'igshid', 'ref', 'ref_src', 'source', 'si', 'ab_channel', 'is_from_webapp',
        'sender_device', 's', 'a'
    ];

    function parseMappings(raw) {
        const result = [];
        for (const line of (raw || "").split("\n")) {
            const [mask, value, enabled, stripAll] = line.trim().split(":");
            if (!mask || !value || enabled === undefined) continue;
            result.push({ mask, value, enabled, stripAll: stripAll === "true" });
        }
        return result;
    }

    function parseParams(raw) {
        return (raw || "").split(":").filter(Boolean);
    }

    function applyFilter(baseUrl, mappings, params) {
        let url;
        try {
            url = new URL(baseUrl);
        } catch {
            return baseUrl;
        }

        let changed = false;
        let stripAll = false;
        const host = url.hostname;

        for (const proxy of mappings) {
            if (String(proxy.enabled) !== "true") continue;
            if (host === proxy.mask || host.endsWith("." + proxy.mask)) {
                url.hostname = host.slice(0, host.length - proxy.mask.length) + proxy.value;
                changed = true;
                stripAll = proxy.stripAll;
                break;
            }
        }

        if (stripAll) {
            url.search = "";
        } else {
            // Firefox content scripts can't iterate searchParams.keys(), so loop over params instead.
            for (const key of params) {
                if (url.searchParams.has(key)) {
                    url.searchParams.delete(key);
                    changed = true;
                }
            }
        }

        return changed ? url.toString() : baseUrl;
    }

    function isBareUrl(text) {
        return /^https?:\/\/\S+$/i.test((text || "").trim());
    }

    return { defaultMappings, defaultParams, parseMappings, parseParams, applyFilter, isBareUrl };
})();