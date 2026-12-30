# Predators Gym — 3D Website + AI Chatbot

A 3D website for **Predators Gym, Arjunganj, Lucknow** (Mon–Sat 5 AM–11 PM, Sunday closed, 5.0★ on Google) with **Sheru**, an AI chatbot that answers questions about timings, location, training, diet and joining in Hindi, Hinglish or English.

## Live demo
Enable GitHub Pages (Settings → Pages → Deploy from branch → `main`) and open:
`https://sayedadnan4050-code.github.io/Chatbot/`

## Free-tier AI models with automatic fallback
The chatbot tries providers in this order and automatically falls back if one fails or hits its free limit:

1. **Google Gemini** (`gemini-2.0-flash`, free tier) — optional free API key
2. **Groq** (`llama-3.3-70b-versatile`, free tier) — optional free API key
3. **OpenRouter** (`meta-llama/llama-3.3-70b-instruct:free`) — optional free API key
4. **Pollinations** — free, no API key needed (works out of the box)
5. **Built-in offline assistant** — instant gym answers even with no internet/API

Optional keys are entered in the ⚙️ AI model settings panel on the page and stored only in the visitor's browser (`localStorage`). No keys are hard-coded in this repo.

Get free keys: [Google AI Studio](https://aistudio.google.com/apikey) · [Groq Console](https://console.groq.com/keys) · [OpenRouter](https://openrouter.ai/keys)

## Tech
- Plain HTML/CSS/JS — no build step
- [Three.js](https://threejs.org) 3D animated background (particles, glowing ring, torus knot) + 3D tilt cards
- Dark neon-green theme matching the gym's interior

## Files
- `index.html` — page layout and styling
- `chatbot.js` — chatbot logic, model fallback chain, offline answers, 3D scene

## Notes
- Membership fees are intentionally not shown (not published by the gym); the chatbot directs users to visit the gym or message [@predators_gym_arjunganj](https://www.instagram.com/predators_gym_arjunganj) on Instagram.
- Chatbot fitness/diet answers are general guidance, not medical advice.
