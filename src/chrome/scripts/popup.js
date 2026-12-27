let settings = { mappings: [], params: [] };

document.addEventListener("DOMContentLoaded", () => {
    document.getElementById("entryHeader").addEventListener("click", () => {
        document.getElementById("entryList").classList.toggle("open");
    });

    document.getElementById("paramHeader").addEventListener("click", () => {
        document.getElementById("paramList").classList.toggle("open");
    });

    document.getElementById("entryCreationBtn").addEventListener("click", () => {
        const maskInput = document.getElementById("entryMask");
        const valueInput = document.getElementById("entryValue");
        const mask = maskInput.value.trim();
        const value = valueInput.value.trim();
        if (!mask || !value) return;

        if (WriteEntry(mask, value)) {
            AddEntry(mask, value);
            saveSettings();
        }

        maskInput.value = "";
        valueInput.value = "";
    });

    document.getElementById("paramCreationBtn").addEventListener("click", () => {
        const input = document.getElementById("paramValue");
        const value = input.value.trim();
        if (!value) return;

        if (WriteParam(value)) {
            AddParam(value);
            saveSettings();
        }

        input.value = "";
    });

    document.getElementById("saveBtn").addEventListener("click", saveSettings);

    document.getElementById("resetBtn").addEventListener("click", () => {
        chrome.runtime.sendMessage({ action: "resetConfig" }, (response) => {
            if (chrome.runtime.lastError) {
                console.error("[BetterShare] Error: ", chrome.runtime.lastError.message);
                return;
            }
            applyConfig(response);
        });
    });

    chrome.runtime.sendMessage({ action: "loadConfig" }, (response) => {
        if (chrome.runtime.lastError) {
            console.error("[BetterShare] Error: ", chrome.runtime.lastError.message);
            return;
        }
        applyConfig(response);
    });
});

function saveSettings() {
    chrome.runtime.sendMessage({ action: "saveConfig", settings: settings }, () => {
        if (chrome.runtime.lastError) {
            console.error("[BetterShare] Error: ", chrome.runtime.lastError.message);
        }
    });
}

function applyConfig(response) {
    settings = {
        mappings: response.loadedMappings,
        params: response.loadedParams
    };

    document.getElementById("entryList").replaceChildren();
    document.getElementById("paramList").replaceChildren();

    settings.mappings.forEach(mapping => AddEntry(mapping.mask, mapping.value));
    settings.params.forEach(param => AddParam(param));
}

function createRemoveButton(onClick) {
    const button = document.createElement("button");
    button.type = "button";
    button.className = "entryRemove";
    button.title = "Remove";
    button.addEventListener("click", onClick);

    const icon = document.createElement("span");
    icon.className = "material-symbols-outlined";
    icon.textContent = "close";
    button.appendChild(icon);

    return button;
}

function createToggle(text, title, checked, onChange) {
    const label = document.createElement("label");
    label.title = title;

    const toggle = document.createElement("input");
    toggle.type = "checkbox";
    toggle.checked = checked;
    toggle.addEventListener("change", () => {
        onChange(toggle.checked);
        saveSettings();
    });

    label.append(toggle, text);
    return label;
}

function AddParam(param) {
    const container = document.getElementById("paramList");

    const holder = document.createElement("div");
    holder.className = "entryItem";

    const label = document.createElement("p");
    label.textContent = param;
    holder.appendChild(label);

    holder.appendChild(createRemoveButton(() => {
        RemoveParam(param);
        holder.remove();
    }));

    container.appendChild(holder);
}

function AddEntry(mask, value) {
    const container = document.getElementById("entryList");
    const entry = settings.mappings.find(m => m.mask === mask);

    const holder = document.createElement("div");
    holder.className = "entryItem";

    const label = document.createElement("p");
    label.textContent = mask;
    label.title = mask;
    holder.appendChild(label);

    const valueInput = document.createElement("input");
    valueInput.type = "text";
    valueInput.value = value;
    valueInput.addEventListener("change", () => {
        entry.value = valueInput.value.trim();
    });
    holder.appendChild(valueInput);

    holder.appendChild(createRemoveButton(() => {
        RemoveEntry(mask);
        holder.remove();
    }));

    const toggles = document.createElement("div");
    toggles.className = "entryToggles";
    toggles.appendChild(createToggle("Enabled", "", entry.enabled === "true", (checked) => {
        entry.enabled = String(checked);
    }));
    toggles.appendChild(createToggle("Strip all parameters", "Ignores the stripped parameters list. Breaks links that need them, like YouTube.", entry.stripAll, (checked) => {
        entry.stripAll = checked;
    }));
    holder.appendChild(toggles);

    container.appendChild(holder);
}

function RemoveEntry(mask) {
    settings.mappings = settings.mappings.filter(entry => entry.mask !== mask);
}

function RemoveParam(param) {
    settings.params = settings.params.filter(entry => entry !== param);
}

function WriteEntry(mask, value) {
    if (settings.mappings.some(entry => entry.mask === mask)) return false;
    settings.mappings.push({ mask: mask, value: value, enabled: "true", stripAll: false });
    return true;
}

function WriteParam(value) {
    if (settings.params.includes(value)) return false;
    settings.params.push(value);
    return true;
}