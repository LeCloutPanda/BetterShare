var settings;

var entriesVisible = false;
var paramsVisible = false;
var entryCreationVisible = false;

document.addEventListener('DOMContentLoaded', async () => {
    settings = null;

    document.getElementById("entryHeader").addEventListener("click", () => {
        entriesVisible = !entriesVisible;
        document.getElementById("entryList").classList.toggle('open', entriesVisible);
    })

    document.getElementById("paramHeader").addEventListener("click", () => {
        paramsVisible = !paramsVisible;
        document.getElementById("paramList").classList.toggle('open', paramsVisible);
    })

    document.getElementById("entryCreationBtn").addEventListener("click", () => {
        const mask = document.getElementById("entryMask").value;
        const value = document.getElementById("entryValue").value;
        const enabled = true;
        AddEntry(mask, value, enabled);
        WriteEntry(mask, value, value);
        chrome.runtime.sendMessage({ action: "saveConfig", settings: settings }, (response) => {
            if (chrome.runtime.lastError) {
                console.error("[BetterShare] Error: ", chrome.runtime.lastError.message);
                return;
            }
        });
    });

    document.getElementById("paramCreationBtn").addEventListener("click", () => {
        const value = document.getElementById("paramValue").value;
        AddParam(value);
        WriteParam(value);
        chrome.runtime.sendMessage({ action: "saveConfig", settings: settings }, (response) => {
            if (chrome.runtime.lastError) {
                console.error("[BetterShare] Error: ", chrome.runtime.lastError.message);
                return;
            }
        });
    });

    document.getElementById('saveBtn').addEventListener('click', async () => {
        chrome.runtime.sendMessage({ action: "saveConfig", settings: settings }, (response) => {
            if (chrome.runtime.lastError) {
                console.error("[BetterShare] Error: ", chrome.runtime.lastError.message);
                return;
            }
        });
    });

    document.getElementById('resetBtn').addEventListener('click', async () => {
        const container = document.getElementById("entryList");
        if (container.firstChild != null) {
            while (container.firstChild) {
                container.removeChild(container.lastChild);
            }
        }

        chrome.runtime.sendMessage({ action: "resetConfig" }, (response) => {
            if (chrome.runtime.lastError) {
                console.error("[BetterShare] Error: ", chrome.runtime.lastError.message);
                return;
            }

            settings = {
                mappings: response.loadedMappings,
                params: response.loadedParams
            };

            settings.mappings.forEach(mapping => {
                AddEntry(mapping.mask, mapping.value, mapping.value);
            });

            settings.params.forEach(param => {
                AddParam(param);
            })
        });
    });

    chrome.runtime.sendMessage({ action: "loadConfig" }, (response) => {
        if (chrome.runtime.lastError) {
            console.error("[BetterShare] Error: ", chrome.runtime.lastError.message);
            return;
        }

        settings = {
            mappings: response.loadedMappings,
            params: response.loadedParams
        };

        settings.mappings.forEach(mapping => {
            AddEntry(mapping.mask, mapping.value, mapping.value);
        });

        settings.params.forEach(param => {
            AddParam(param);
        })
    });
});

function AddParam(param) {
    const container = document.getElementById("paramList");
    if (document.getElementById(param)) return;
    
    const holder = document.createElement('div');
    holder.className = "entryItem";
    holder.id = param;
    container.appendChild(holder);

    const entryHeaderText = document.createElement('p');
    entryHeaderText.textContent = param;
    holder.appendChild(entryHeaderText);

    const entryRemove = document.createElement('button');
    entryRemove.className = "entryRemove";
    entryRemove.id = `${param}RemoveButton`;    
    entryRemove.addEventListener("click", () => {
        RemoveParam(param);
        console.log(settings.params);
        holder.remove();
    });
    const span = document.createElement("span");
    span.className = "material-symbols-outlined"
    span.innerHTML = "close";
    entryRemove.appendChild(span);
    holder.appendChild(entryRemove);
}


function AddEntry(mask, value, enabled) {
    
    const container = document.getElementById("entryList");
    if (document.getElementById(mask)) return;

    const holder = document.createElement('div');
    holder.className = "entryItem";
    holder.id = mask;
    container.appendChild(holder);
    
    const entryHeaderText = document.createElement('p');
    entryHeaderText.textContent = mask;
    holder.appendChild(entryHeaderText);

    const entryValue = document.createElement('input');
    entryValue.type = 'text';
    entryValue.value = value;
    entryValue.addEventListener("change", () => {
        const value = entryValue.value;
        //WriteToEntry(mapping.mask, "value", value);
    });
    holder.appendChild(entryValue);

    const entryRemove = document.createElement('button');
    entryRemove.className = "entryRemove";
    entryRemove.id = `${mask}RemoveButton`;    
    entryRemove.addEventListener("click", () => {
        RemoveEntry(mask);
        holder.remove();
    });
    const span = document.createElement("span");
    span.className = "material-symbols-outlined"
    span.innerHTML = "close";
    entryRemove.appendChild(span);
    holder.appendChild(entryRemove);
}

function RemoveEntry(mask) {
    settings.mappings = settings.mappings.filter(entry => entry.mask !== mask);
}

function RemoveParam(param) {
    settings.params = settings.params.filter(entry => entry !== param);
}

function WriteEntry(mask, value, enabled) {
    const entry = settings.mappings.find(entry => entry.mask === mask);
    if (!entry) {
        settings.mappings.push({mask: mask, value: value, enabled: true});

        return true;
    }
    return false;
}

function WriteParam(value) {
    const entry = settings.params.find(entry => entry === value);
    if (!entry) {
        settings.params.push(value);
        return true;
    }
    return false;
}