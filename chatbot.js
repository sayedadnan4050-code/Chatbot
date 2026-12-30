/* Predators Gym chatbot — free-tier models with automatic fallback.
   Order: Gemini (free key) -> Groq (free key) -> OpenRouter (free models)
          -> Pollinations (free, no key) -> built-in offline gym answers.
   Keys are read from localStorage only; nothing is hard-coded. */

const GYM = {
  name: "Predators Gym",
  area: "Arjunganj, Lucknow, Uttar Pradesh 226002",
  hours: "Monday–Saturday, 5:00 AM – 11:00 PM. Sunday closed.",
  rating: "5.0 stars from 31 Google reviews",
  instagram: "@predators_gym_arjunganj",
  services: "strength training, cardio, functional fitness, personal training with certified coaches, unisex gym"
};

const SYSTEM = `You are Sheru, the friendly AI assistant of ${GYM.name}, ${GYM.area}.
Facts you must use: Hours: ${GYM.hours} Rating: ${GYM.rating}. Services: ${GYM.services}. Instagram: ${GYM.instagram}. Tagline: "Train like a Lion. Your transformation starts here."
Membership fees, free-trial and personal-training charges are NOT published — never invent a price; tell the user to visit the gym or message on Instagram to confirm current fees.
Answer in the user's language (Hindi, Hinglish or English). Keep answers short, practical and motivating. Give general fitness/diet guidance only, not medical advice; suggest a doctor for medical issues.`;

/* ---------- built-in offline brain (final fallback) ---------- */
function offlineAnswer(q) {
  q = q.toLowerCase();
  const has = (...w) => w.some(x => q.includes(x));
  if (has("timing", "time", "open", "band", "khula", "hours", "sunday"))
    return `Gym timing: ${GYM.hours} Subah 5 baje se raat 11 baje tak, apne hisaab se kabhi bhi aa sakte ho. 🦁`;
  if (has("location", "kahan", "address", "pata", "map", "direction"))
    return `Hum ${GYM.area} mein hain. Google par "Predators Gym Arjunganj" search karoge to map aur directions mil jayenge.`;
  if (has("fee", "fees", "price", "charge", "cost", "membership", "join", "admission", "trial"))
    return `Membership fees gym par hi confirm hoti hain (plans badalte rehte hain), isliye main galat price nahi bataunga. Gym visit karo ya Instagram ${GYM.instagram} par message karo — wahan current fees aur joining ki poori jaankari mil jayegi.`;
  if (has("trainer", "personal", "coach"))
    return `Haan, yahan certified coaches aur personal training available hai. Trainer tumhare goal ke hisaab se personalised program banata hai — weight loss, muscle gain ya strength.`;
  if (has("beginner", "start", "shuru", "workout plan", "routine"))
    return `Beginner plan (hafta mein 4 din):\n• Day 1: Chest + Triceps\n• Day 2: Back + Biceps\n• Day 3: Rest / halki walk\n• Day 4: Legs\n• Day 5: Shoulders + Abs\nHar exercise 3 set × 10-12 reps, halke weight se shuru karo aur form pehle seekho. Gym mein coach form check kar dega.`;
  if (has("diet", "weight loss", "fat", "protein", "khana", "muscle gain", "bulk"))
    return `Simple diet rule: har meal mein protein rakho (anda, chicken, paneer, dal, soya, dahi), plate ka aadha hissa sabzi/salad, aur meetha/cold-drink kam karo. Weight loss ke liye halka calorie deficit, muscle gain ke liye halka surplus + roz bodyweight ke hisaab se protein. Personal diet plan ke liye coach se baat karo.`;
  if (has("ladki", "female", "women", "unisex", "girl"))
    return `Predators Gym unisex hai — ladke aur ladkiyan dono train karte hain, beginners ke liye bhi comfortable mahaul hai.`;
  if (has("hello", "hi", "namaste", "hey"))
    return `Namaste champion! 🦁 Main Sheru hun, Predators Gym ka assistant. Timing, location, workout ya diet — kya jaanna hai?`;
  return `Accha sawal hai! Main abhi offline mode mein hun, isliye detail mein jawab nahi de pa raha. Timing (${GYM.hours}), location (${GYM.area}) ya joining ke baare mein poochho, ya Instagram ${GYM.instagram} par message karo.`;
}

/* ---------- free-tier model providers ---------- */
const key = id => (localStorage.getItem(id) || "").trim();

async function tryGemini(messages) {
  const k = key("geminiKey"); if (!k) throw new Error("no key");
  const r = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key=${k}`, {
    method: "POST", headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ systemInstruction: { parts: [{ text: SYSTEM }] },
      contents: messages.map(m => ({ role: m.role === "assistant" ? "model" : "user", parts: [{ text: m.content }] })) })
  });
  if (!r.ok) throw new Error("gemini " + r.status);
  const d = await r.json();
  return d.candidates[0].content.parts.map(p => p.text).join("");
}

async function openAIStyle(url, apiKey, model, messages, extra = {}) {
  const r = await fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json", "Authorization": "Bearer " + apiKey, ...extra },
    body: JSON.stringify({ model, messages: [{ role: "system", content: SYSTEM }, ...messages] })
  });
  if (!r.ok) throw new Error(url + " " + r.status);
  const d = await r.json();
  return d.choices[0].message.content;
}

const tryGroq = m => { const k = key("groqKey"); if (!k) throw new Error("no key");
  return openAIStyle("https://api.groq.com/openai/v1/chat/completions", k, "llama-3.3-70b-versatile", m); };

const tryOpenRouter = m => { const k = key("openrouterKey"); if (!k) throw new Error("no key");
  return openAIStyle("https://openrouter.ai/api/v1/chat/completions", k, "meta-llama/llama-3.3-70b-instruct:free", m); };

async function tryPollinations(messages) {
  const r = await fetch("https://text.pollinations.ai/openai", {
    method: "POST", headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ model: "openai", messages: [{ role: "system", content: SYSTEM }, ...messages] })
  });
  if (!r.ok) throw new Error("pollinations " + r.status);
  const d = await r.json();
  return d.choices[0].message.content;
}

const PROVIDERS = [
  ["Gemini (free)", tryGemini],
  ["Groq (free)", tryGroq],
  ["OpenRouter (free)", tryOpenRouter],
  ["Pollinations (free)", tryPollinations]
];

async function askAI(messages) {
  for (const [name, fn] of PROVIDERS) {
    try {
      const text = await fn(messages);
      if (text && text.trim()) return { text: text.trim(), model: name };
    } catch (e) { /* fall through to next free model */ }
  }
  return { text: offlineAnswer(messages[messages.length - 1].content), model: "Built-in assistant" };
}

/* ---------- chat UI ---------- */
const msgsEl = document.getElementById("msgs");
const inp = document.getElementById("inp");
const sendBtn = document.getElementById("send");
const modelTag = document.getElementById("modelTag");
const history = [];

function addMsg(text, cls) {
  const d = document.createElement("div");
  d.className = "m " + cls; d.textContent = text;
  msgsEl.appendChild(d); msgsEl.scrollTop = msgsEl.scrollHeight;
  return d;
}

async function send(text) {
  text = (text || inp.value).trim(); if (!text) return;
  inp.value = ""; addMsg(text, "user");
  history.push({ role: "user", content: text });
  sendBtn.disabled = true;
  const t = addMsg("Sheru soch raha hai…", "bot typing");
  const { text: reply, model } = await askAI(history.slice(-10));
  t.remove(); addMsg(reply, "bot");
  history.push({ role: "assistant", content: reply });
  modelTag.textContent = model;
  sendBtn.disabled = false; inp.focus();
}

sendBtn.onclick = () => send();
inp.addEventListener("keydown", e => { if (e.key === "Enter") send(); });
document.querySelectorAll(".chip").forEach(c => c.onclick = () => send(c.textContent));

["geminiKey", "groqKey", "openrouterKey"].forEach(id => {
  const el = document.getElementById(id);
  el.value = key(id);
  el.addEventListener("change", () => localStorage.setItem(id, el.value.trim()));
});

addMsg(`Namaste champion! 🦁 Main Sheru hun, Predators Gym (Arjunganj, Lucknow) ka AI assistant.\nTiming, location, workout plan, diet ya joining — kuch bhi poochho, Hindi ya English mein.`, "bot");

/* ---------- 3D background (Three.js) ---------- */
(function () {
  const canvas = document.getElementById("bg3d");
  const renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true });
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(60, innerWidth / innerHeight, .1, 100);
  camera.position.z = 9;

  const geo = new THREE.BufferGeometry();
  const N = 900, pos = new Float32Array(N * 3);
  for (let i = 0; i < N * 3; i++) pos[i] = (Math.random() - .5) * 26;
  geo.setAttribute("position", new THREE.BufferAttribute(pos, 3));
  const points = new THREE.Points(geo, new THREE.PointsMaterial({ color: 0x37e05a, size: .045, transparent: true, opacity: .8 }));
  scene.add(points);

  const ring = new THREE.Mesh(
    new THREE.TorusGeometry(3.4, .05, 16, 120),
    new THREE.MeshBasicMaterial({ color: 0x37e05a, transparent: true, opacity: .35 }));
  ring.position.set(4.6, 1.6, -3); scene.add(ring);

  const knot = new THREE.Mesh(
    new THREE.TorusKnotGeometry(1.15, .34, 140, 18),
    new THREE.MeshStandardMaterial({ color: 0x12351b, emissive: 0x1d7a35, roughness: .35, metalness: .6 }));
  knot.position.set(-5.2, -1.8, -2); scene.add(knot);

  scene.add(new THREE.AmbientLight(0xffffff, .7));
  const light = new THREE.PointLight(0x37e05a, 2, 40); light.position.set(5, 5, 6); scene.add(light);

  let mx = 0, my = 0;
  addEventListener("mousemove", e => { mx = e.clientX / innerWidth - .5; my = e.clientY / innerHeight - .5; });
  function resize() { renderer.setSize(innerWidth, innerHeight); camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix(); }
  addEventListener("resize", resize); resize();

  (function animate(t) {
    requestAnimationFrame(animate);
    points.rotation.y = t * .00004; points.rotation.x = t * .000015;
    ring.rotation.x = t * .0004; ring.rotation.y = t * .0006;
    knot.rotation.x = t * .0005; knot.rotation.y = t * .0007;
    camera.position.x += (mx * 1.6 - camera.position.x) * .04;
    camera.position.y += (-my * 1.2 - camera.position.y) * .04;
    camera.lookAt(0, 0, 0);
    renderer.render(scene, camera);
  })(0);
})();

/* 3D tilt on cards */
document.querySelectorAll(".tilt").forEach(el => {
  el.addEventListener("mousemove", e => {
    const r = el.getBoundingClientRect();
    const x = (e.clientX - r.left) / r.width - .5, y = (e.clientY - r.top) / r.height - .5;
    el.style.transform = `perspective(700px) rotateY(${x * 14}deg) rotateX(${-y * 14}deg) translateY(-3px)`;
  });
  el.addEventListener("mouseleave", () => el.style.transform = "");
});
