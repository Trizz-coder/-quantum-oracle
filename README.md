# Quantum Oracle

**By Travis Peter Bartlett / Northwave Automation**

Describe anything — a game, web page, app, API, or AI chatbot — and Quantum Oracle builds it: live sandboxed preview, code view, download, remixable templates, API keys for your built apps, and project history.

This is what AI Driven Development was supposed to become. The original `bartlett710/AI_Driven_Development` repository stays as archive.

## Honest labels
- AI model: Google Gemini first, OpenRouter free fallback. "Quantum" is the brand name — this is not a quantum computer and not superintelligence.
- Preview runs in a sandboxed iframe. Oracle does not enter arbitrary websites, download unrestricted files, or build malware/hacking tools.
- You approve every deploy. Generated code is yours to review before publishing.

## Run
```bash
npm start
# http://localhost:3000
```

## Environment (Render)
- `GEMINI_API_KEY` — optional, first AI provider
- `OPENROUTER_API_KEY` — optional, fallback (`openrouter/free`)
- Without keys, Oracle uses built-in templates and says so clearly.

## Deploy (free Render)
New Web Service → connect this repo → Build `npm install`, Start `npm start`, add env vars above. Or use the included `render.yaml` Blueprint.
