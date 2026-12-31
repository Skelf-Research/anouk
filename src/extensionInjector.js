"use strict";

import { installStorageBridge } from './extensionStorage.js';

// Give page scripts access to extension storage (chrome.storage.local) for
// anouk:* keys, so settings and cached responses stay out of the page's
// localStorage.
installStorageBridge();

function addScript(src) {
    const script = document.createElement("script");
    script.type = "text/javascript";
    script.src = chrome.runtime.getURL(src);
    (document.body || document.head || document.documentElement).appendChild(script);
}

addScript("dist/gmailJsLoader.js");
addScript("dist/extension.js");
