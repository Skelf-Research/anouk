(() => {
  var __defProp = Object.defineProperty;
  var __getOwnPropSymbols = Object.getOwnPropertySymbols;
  var __hasOwnProp = Object.prototype.hasOwnProperty;
  var __propIsEnum = Object.prototype.propertyIsEnumerable;
  var __defNormalProp = (obj, key, value) => key in obj ? __defProp(obj, key, { enumerable: true, configurable: true, writable: true, value }) : obj[key] = value;
  var __spreadValues = (a, b) => {
    for (var prop in b || (b = {}))
      if (__hasOwnProp.call(b, prop))
        __defNormalProp(a, prop, b[prop]);
    if (__getOwnPropSymbols)
      for (var prop of __getOwnPropSymbols(b)) {
        if (__propIsEnum.call(b, prop))
          __defNormalProp(a, prop, b[prop]);
      }
    return a;
  };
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
  var extensionStorage = createExtensionStorage();
  var extensionStorage_default = extensionStorage;

  // src/configManager.js
  var CONFIG_KEY = "config";
  var LEGACY_CONFIG_KEY = "ai-extension-config";
  var ConfigManager = class {
    constructor(storage = extensionStorage_default) {
      this.storage = storage;
      this.defaultConfig = {
        providerUrl: "https://api.together.xyz/v1/chat/completions",
        apiKey: "",
        model: "meta-llama/Meta-Llama-3.1-8B-Instruct-Turbo",
        systemPrompt: "You are a helpful assistant that analyzes emails."
      };
      this.config = __spreadValues({}, this.defaultConfig);
      this.ready = this.loadConfig();
    }
    // Load configuration from extension storage (chrome.storage.local).
    // Settings saved by older versions in the page's localStorage are moved
    // over and removed from localStorage.
    loadConfig() {
      return __async(this, null, function* () {
        try {
          let saved = yield this.storage.get(CONFIG_KEY);
          const legacy = migrateLegacyLocalStorage();
          if (!saved && legacy) {
            saved = legacy;
            yield this.storage.set(CONFIG_KEY, saved);
          }
          this.config = __spreadValues(__spreadValues(__spreadValues({}, this.defaultConfig), this.config), saved || {});
        } catch (error) {
          console.error("Error loading configuration:", error);
        }
        return this.config;
      });
    }
    // Save configuration to extension storage
    saveConfig(config) {
      return __async(this, null, function* () {
        this.config = __spreadValues(__spreadValues({}, this.config), config);
        try {
          yield this.storage.set(CONFIG_KEY, this.config);
        } catch (error) {
          console.error("Error saving configuration:", error);
        }
      });
    }
    // Get current configuration
    getConfig() {
      return __spreadValues({}, this.config);
    }
    // Update specific configuration values
    updateConfig(key, value) {
      this.config[key] = value;
      this.saveConfig(this.config);
    }
    // Update multiple configuration values at once
    updateConfigBatch(newConfig) {
      this.config = __spreadValues(__spreadValues({}, this.config), newConfig);
      this.saveConfig(this.config);
    }
    // Reset to default configuration
    resetToDefault() {
      this.config = __spreadValues({}, this.defaultConfig);
      this.saveConfig(this.config);
    }
    // Get available preset configurations
    getPresetConfigs() {
      return {
        together: {
          providerUrl: "https://api.together.xyz/v1/chat/completions",
          apiKey: "",
          model: "meta-llama/Meta-Llama-3.1-8B-Instruct-Turbo",
          systemPrompt: "You are a helpful assistant that analyzes emails."
        },
        openai: {
          providerUrl: "https://api.openai.com/v1/chat/completions",
          apiKey: "",
          model: "gpt-4-turbo",
          systemPrompt: "You are a helpful assistant that analyzes emails."
        },
        anthropic: {
          providerUrl: "https://api.anthropic.com/v1/messages",
          apiKey: "",
          model: "claude-3-sonnet-20240229",
          systemPrompt: "You are a helpful assistant that analyzes emails."
        },
        ollama: {
          providerUrl: "http://localhost:11434/api/chat",
          apiKey: "",
          model: "llama3",
          systemPrompt: "You are a helpful assistant that analyzes emails."
        }
      };
    }
  };
  function migrateLegacyLocalStorage() {
    let legacy = null;
    try {
      if (typeof localStorage === "undefined") return null;
      const raw = localStorage.getItem(LEGACY_CONFIG_KEY);
      if (raw) {
        try {
          legacy = JSON.parse(raw);
        } catch (error) {
          legacy = null;
        }
        localStorage.removeItem(LEGACY_CONFIG_KEY);
      }
      const cacheKey = /_(summary|structured_data|reply|inbox_summary)$/;
      for (let i = localStorage.length - 1; i >= 0; i--) {
        const key = localStorage.key(i);
        if (key && cacheKey.test(key)) localStorage.removeItem(key);
      }
    } catch (error) {
      console.error("Error migrating old settings:", error);
    }
    return legacy;
  }
  var configManager = new ConfigManager();
  var configManager_default = configManager;
})();
//# sourceMappingURL=configManager.js.map
