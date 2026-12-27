(() => {
    if (!navigator.clipboard || !navigator.clipboard.writeText) return;

    let rules = { mappings: [], params: [] };

    window.addEventListener("bettershare:config", (e) => {
        try {
            rules = JSON.parse(e.detail);
        } catch (err) {
            console.error("[BetterShare]", err);
        }
    });
    window.dispatchEvent(new CustomEvent("bettershare:request"));

    function applyFilter(baseUrl) {
        let url;
        try {
            url = new URL(baseUrl);
        } catch {
            return baseUrl;
        }

        let changed = false;
        let stripAll = false;
        const host = url.hostname;

        for (const proxy of rules.mappings) {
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
            for (const key of [...url.searchParams.keys()]) {
                if (rules.params.includes(key)) {
                    url.searchParams.delete(key);
                    changed = true;
                }
            }
        }

        return changed ? url.toString() : baseUrl;
    }

    const originalWrite = navigator.clipboard.writeText.bind(navigator.clipboard);

    navigator.clipboard.writeText = (text) => {
        try {
            if (typeof text === "string" && /^https?:\/\/\S+$/i.test(text.trim())) {
                text = applyFilter(text.trim());
            }
        } catch (err) {
            console.error("[BetterShare]", err);
        }
        return originalWrite(text);
    };
})();