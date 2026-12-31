// configManager.js - Configuration manager for AI service
import extensionStorage from './extensionStorage.js';

const CONFIG_KEY = 'config';
const LEGACY_CONFIG_KEY = 'ai-extension-config';

class ConfigManager {
    constructor(storage = extensionStorage) {
        this.storage = storage;
        // Default configuration for OpenAI-compatible providers
        this.defaultConfig = {
            providerUrl: 'https://api.together.xyz/v1/chat/completions',
            apiKey: '',
            model: 'meta-llama/Meta-Llama-3.1-8B-Instruct-Turbo',
            systemPrompt: 'You are a helpful assistant that analyzes emails.'
        };
        
        this.config = { ...this.defaultConfig };
        // Load configuration from extension storage; await `ready` before use
        this.ready = this.loadConfig();
    }
    
    // Load configuration from extension storage (chrome.storage.local).
    // Settings saved by older versions in the page's localStorage are moved
    // over and removed from localStorage.
    async loadConfig() {
        try {
            let saved = await this.storage.get(CONFIG_KEY);
            const legacy = migrateLegacyLocalStorage();
            if (!saved && legacy) {
                saved = legacy;
                await this.storage.set(CONFIG_KEY, saved);
            }
            this.config = { ...this.defaultConfig, ...this.config, ...(saved || {}) };
        } catch (error) {
            console.error('Error loading configuration:', error);
        }
        return this.config;
    }
    
    // Save configuration to extension storage
    async saveConfig(config) {
        this.config = { ...this.config, ...config };
        try {
            await this.storage.set(CONFIG_KEY, this.config);
        } catch (error) {
            console.error('Error saving configuration:', error);
        }
    }
    
    // Get current configuration
    getConfig() {
        return { ...this.config };
    }
    
    // Update specific configuration values
    updateConfig(key, value) {
        this.config[key] = value;
        this.saveConfig(this.config);
    }
    
    // Update multiple configuration values at once
    updateConfigBatch(newConfig) {
        this.config = { ...this.config, ...newConfig };
        this.saveConfig(this.config);
    }
    
    // Reset to default configuration
    resetToDefault() {
        this.config = { ...this.defaultConfig };
        this.saveConfig(this.config);
    }
    
    // Get available preset configurations
    getPresetConfigs() {
        return {
            together: {
                providerUrl: 'https://api.together.xyz/v1/chat/completions',
                apiKey: '',
                model: 'meta-llama/Meta-Llama-3.1-8B-Instruct-Turbo',
                systemPrompt: 'You are a helpful assistant that analyzes emails.'
            },
            openai: {
                providerUrl: 'https://api.openai.com/v1/chat/completions',
                apiKey: '',
                model: 'gpt-4-turbo',
                systemPrompt: 'You are a helpful assistant that analyzes emails.'
            },
            anthropic: {
                providerUrl: 'https://api.anthropic.com/v1/messages',
                apiKey: '',
                model: 'claude-3-sonnet-20240229',
                systemPrompt: 'You are a helpful assistant that analyzes emails.'
            },
            ollama: {
                providerUrl: 'http://localhost:11434/api/chat',
                apiKey: '',
                model: 'llama3',
                systemPrompt: 'You are a helpful assistant that analyzes emails.'
            }
        };
    }
}

// Read and delete settings and cached responses that older versions kept in
// the host page's localStorage. Returns the old settings, if any.
function migrateLegacyLocalStorage() {
    let legacy = null;
    try {
        if (typeof localStorage === 'undefined') return null;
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
        console.error('Error migrating old settings:', error);
    }
    return legacy;
}

export { ConfigManager };

// Create a singleton instance
const configManager = new ConfigManager();

export default configManager;