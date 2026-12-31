"use strict";
(() => {
  var __async = (__this, __arguments, generator) => {
    return new Promise((resolve, reject) => {
      var fulfilled = (value) => {
        try {
          step(generator.next(value));
        } catch (e) {
          reject(e);
        }
      };
      var rejected = (value) => {
        try {
          step(generator.throw(value));
        } catch (e) {
          reject(e);
        }
      };
      var step = (x) => x.done ? resolve(x.value) : Promise.resolve(x.value).then(fulfilled, rejected);
      step((generator = generator.apply(__this, __arguments)).next());
    });
  };

  // src/extensionStorage.js
  var KEY_PREFIX = "anouk:";
  var PAGE_SOURCE = "anouk-page";
  var EXTENSION_SOURCE = "anouk-extension";
  function getChromeStorage() {
    try {
      if (typeof chrome !== "undefined" && chrome.storage && chrome.storage.local) {
        return chrome.storage.local;
      }
    } catch (error) {
    }
    return null;
  }
  function prefixed(key) {
    return key.startsWith(KEY_PREFIX) ? key : `${KEY_PREFIX}${key}`;
  }
  function createExtensionStorage({ chromeStorage, win = typeof window !== "undefined" ? window : null, timeoutMs = 2e3 } = {}) {
    const store = () => chromeStorage !== void 0 ? chromeStorage : getChromeStorage();
    const memory = /* @__PURE__ */ new Map();
    let nextId = 0;
    const pending = /* @__PURE__ */ new Map();
    if (win) {
      win.addEventListener("message", (event) => {
        if (event.source !== win) return;
        const data = event.data;
        if (!data || data.source !== EXTENSION_SOURCE || !pending.has(data.id)) return;
        const { resolve } = pending.get(data.id);
        pending.delete(data.id);
        resolve(data);
      });
    }
    function viaBridge(op, key, value) {
      return new Promise((resolve) => {
        const id = `${Date.now()}-${nextId++}`;
        const timer = setTimeout(() => {
          pending.delete(id);
          resolve({ ok: false, timeout: true });
        }, timeoutMs);
        pending.set(id, {
          resolve: (data) => {
            clearTimeout(timer);
            resolve(data);
          }
        });
        win.postMessage({ source: PAGE_SOURCE, id, op, key, value }, win.location ? win.location.origin : "*");
      });
    }
    function run(op, key, value) {
      return __async(this, null, function* () {
        const k = prefixed(key);
        const chromeStorage2 = store();
        if (chromeStorage2) {
          if (op === "get") {
            const result = yield chromeStorage2.get(k);
            return result ? result[k] : void 0;
          }
          if (op === "set") return chromeStorage2.set({ [k]: value });
          return chromeStorage2.remove(k);
        }
        if (win) {
          const reply = yield viaBridge(op, k, value);
          if (reply.ok) return reply.value;
        }
        if (op === "get") return memory.get(k);
        if (op === "set") memory.set(k, value);
        else memory.delete(k);
        return void 0;
      });
    }
    return {
      get: (key) => run("get", key),
      set: (key, value) => run("set", key, value),
      remove: (key) => run("remove", key)
    };
  }
  function installStorageBridge({ chromeStorage = getChromeStorage(), win = window } = {}) {
    win.addEventListener("message", (event) => __async(this, null, function* () {
      if (event.source !== win) return;
      const data = event.data;
      if (!data || data.source !== PAGE_SOURCE || typeof data.key !== "string") return;
      if (!data.key.startsWith(KEY_PREFIX)) return;
      const reply = { source: EXTENSION_SOURCE, id: data.id, ok: true };
      try {
        if (data.op === "get") {
          const result = yield chromeStorage.get(data.key);
          reply.value = result ? result[data.key] : void 0;
        } else if (data.op === "set") {
          yield chromeStorage.set({ [data.key]: data.value });
        } else if (data.op === "remove") {
          yield chromeStorage.remove(data.key);
        } else {
          return;
        }
      } catch (error) {
        reply.ok = false;
      }
      win.postMessage(reply, win.location ? win.location.origin : "*");
    }));
  }
  var extensionStorage = createExtensionStorage();

  // src/extensionInjector.js
  installStorageBridge();
  function addScript(src) {
    const script = document.createElement("script");
    script.type = "text/javascript";
    script.src = chrome.runtime.getURL(src);
    (document.body || document.head || document.documentElement).appendChild(script);
  }
  addScript("dist/gmailJsLoader.js");
  addScript("dist/extension.js");
})();
//# sourceMappingURL=extensionInjector.js.map
