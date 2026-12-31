# CLI Reference

Command-line interface documentation for Anouk.

---

## Installation

Install the CLI globally:

```bash
npm install -g anouk
```

Or use with npx:

```bash
npx anouk <command>
```

---

## Commands

### init

Create a new extension project.

```bash
anouk init <project-name>
```

**Arguments:**

| Name | Required | Description |
|------|----------|-------------|
| `project-name` | Yes | Name of the new project |

**Example:**

```bash
anouk init my-extension
```

**Creates:**

```
my-extension/
├── src/
│   └── extension.js      # Main extension file
├── dist/                  # Build output directory
├── icons/                 # Extension icons
├── manifest.json          # Chrome extension manifest
├── package.json           # npm package configuration
└── README.md              # Project documentation
```

**Generated package.json:**

```json
{
  "name": "my-extension",
  "version": "1.0.0",
  "description": "An AI-powered browser extension",
  "scripts": {
    "deps": "npm install",
    "stage": "mkdir dist || echo Dist already exists.",
    "bundle": "esbuild src/extension.js --outdir=dist/ --bundle --sourcemap --target=es6",
    "build": "npm run stage && npm run bundle",
    "dev": "npm run bundle -- --watch"
  },
  "dependencies": {
    "anouk": "^1.0.0"
  },
  "devDependencies": {
    "esbuild": "^0.23.0"
  }
}
```

---

### generate

Generate specific files from templates.

```bash
anouk generate <template> <name>
```

**Arguments:**

| Name | Required | Description |
|------|----------|-------------|
| `template` | Yes | Template type to generate |
| `name` | Yes | Name for the generated file |

**Available Templates:**

| Template | Description | Output |
|----------|-------------|--------|
| `extension` | Extension boilerplate | `src/<name>.js` |
| `service` | AI service class | `src/<name>.js` |
| `config` | Configuration file | `src/<name>.js` |

**Examples:**

```bash
# Generate an extension file
anouk generate extension email-assistant

# Generate a service file
anouk generate service summarizer

# Generate a config file
anouk generate config providers
```

---

### help

Display help information.

```bash
anouk help
```

**Output:**

```
Anouk CLI - AI Browser Extension Framework

Usage:
  anouk <command> [options]

Commands:
  init <name>                Create a new extension project
  generate <template> <name> Generate files from templates
  help                       Show this help message

Examples:
  anouk init my-extension
  anouk generate extension email-helper
  anouk generate service analyzer

For more information, visit: https://github.com/your-org/anouk
```

---

## Template Details

### Extension Template

`anouk generate extension email-assistant` writes `src/email-assistant.js`.

```javascript
// extension-template.js - Basic extension template
import { AIService } from 'anouk';

// Initialize AI service with default configuration
const aiService = new AIService();

// Wait for page to load
if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initExtension);
} else {
    initExtension();
}

function initExtension() {
    // Add your extension initialization code here
    console.log('Extension loaded!');

    // Example: Add a floating button
    addFloatingButton();
}

function addFloatingButton() {
    const button = document.createElement('button');
    button.id = 'ai-extension-button';
    button.innerHTML = 'AI Analyze';
    button.style.cssText = `
        position: fixed;
        bottom: 20px;
        right: 20px;
        z-index: 10000;
        padding: 10px 15px;
        background-color: #4285f4;
        color: white;
        border: none;
        border-radius: 4px;
        cursor: pointer;
        box-shadow: 0 2px 5px rgba(0,0,0,0.2);
    `;

    button.addEventListener('click', handleButtonClick);
    document.body.appendChild(button);
}

async function handleButtonClick() {
    try {
        // Get the current page content
        const content = document.body.innerText;

        // Show loading state
        const button = document.getElementById('ai-extension-button');
        const originalText = button.innerHTML;
        button.innerHTML = 'Analyzing...';
        button.disabled = true;

        // Call AI service
        const analysis = await aiService.call(
            'Please analyze the following content and provide a brief summary:',
            content,
            'page-analysis',
            'summary'
        );

        // Show results
        alert(analysis);

        // Restore button
        button.innerHTML = originalText;
        button.disabled = false;
    } catch (error) {
        console.error('Analysis failed:', error);
        alert('Analysis failed: ' + error.message);

        // Restore button
        const button = document.getElementById('ai-extension-button');
        button.innerHTML = 'AI Analyze';
        button.disabled = false;
    }
}
```

### Service Template

`anouk generate service summarizer` writes `src/summarizer.js`.

```javascript
// service-template.js - AI service template
import { AIService } from 'anouk';

class SummarizerService extends AIService {
    constructor(config = {}) {
        // Default configuration for this service
        const defaultConfig = {
            providerUrl: 'https://api.openai.com/v1/chat/completions',
            apiKey: process.env.OPENAI_API_KEY || '',
            model: 'gpt-4',
            systemPrompt: 'You are a helpful assistant.'
        };

        super({ ...defaultConfig, ...config });
    }

    async analyzeText(text, context = '') {
        const instruction = context
            ? `Analyze the following text in the context of "${context}":`
            : 'Analyze the following text:';

        return await this.call(
            instruction,
            text,
            'text-analysis',
            'result'
        );
    }

    async generateSummary(text) {
        return await this.call(
            'Summarize the following text:',
            text,
            'summary',
            'result'
        );
    }

    async extractKeywords(text) {
        return await this.call(
            'Extract the main keywords from the following text and return them as a comma-separated list:',
            text,
            'keywords',
            'result'
        );
    }
}

export default SummarizerService;
```

### Config Template

`anouk generate config providers` writes `src/providers.js`.

```javascript
// config-template.js - Configuration template

// Default configuration
export const defaultConfig = {
    providerUrl: 'https://api.together.xyz/v1/chat/completions',
    apiKey: process.env.ANOUK_API_KEY || '',
    model: 'meta-llama/Meta-Llama-3.1-8B-Instruct-Turbo',
    systemPrompt: 'You are a helpful assistant.'
};

// OpenAI configuration
export const openaiConfig = {
    providerUrl: 'https://api.openai.com/v1/chat/completions',
    apiKey: process.env.OPENAI_API_KEY || '',
    model: 'gpt-4',
    systemPrompt: 'You are a helpful assistant.'
};

// Anthropic configuration
export const anthropicConfig = {
    providerUrl: 'https://api.anthropic.com/v1/messages',
    apiKey: process.env.ANTHROPIC_API_KEY || '',
    model: 'claude-3-sonnet-20240229',
    systemPrompt: 'You are a helpful assistant.'
};

// Ollama configuration (local)
export const ollamaConfig = {
    providerUrl: 'http://localhost:11434/api/chat',
    apiKey: '', // Ollama doesn't require an API key
    model: 'llama3',
    systemPrompt: 'You are a helpful assistant.'
};

// Export all configurations
export default {
    default: defaultConfig,
    openai: openaiConfig,
    anthropic: anthropicConfig,
    ollama: ollamaConfig
};
```

## Workflow Examples

### Starting a New Project

```bash
# Create project
anouk init my-email-helper
cd my-email-helper

# Install dependencies
npm install

# Generate additional files
anouk generate service email-analyzer
anouk generate config api

# Build
npm run build

# Watch for changes during development
npm run dev
```

### Adding Features to Existing Project

```bash
# Generate a new service
anouk generate service reply-generator

# Generate a new extension component
anouk generate extension sidebar-widget
```

---

## Exit Codes

| Code | Meaning |
|------|---------|
| 0 | Success |
| 1 | General error |
| 2 | Invalid arguments |

---

## Troubleshooting

### Command Not Found

If `anouk` command is not found after installation:

```bash
# Check if npm global bin is in PATH
npm config get prefix

# Add to PATH (adjust for your shell)
export PATH="$(npm config get prefix)/bin:$PATH"
```

### Permission Errors

On Linux/macOS, you may need sudo for global installation:

```bash
sudo npm install -g anouk
```

Or configure npm to use a different directory:

```bash
mkdir ~/.npm-global
npm config set prefix '~/.npm-global'
export PATH=~/.npm-global/bin:$PATH
```

### Template Generation Fails

Ensure you're in a valid Anouk project directory:

```bash
# Check for package.json with anouk dependency
cat package.json | grep anouk
```
