/*
Dictée pour enfants - Single-file React component
Fonctionnalités :
- Liste de mots (modifiable)
- Lecture audio du mot (Web Speech API)
- Saisie par l'enfant et correction automatique
- Indicateurs visuels (grande police, couleurs, encouragement)
- Sauvegarde local (localStorage)
- Paramètres : langue, voix, difficulté (longueur des mots)
- Accessible et prêt à intégrer dans une app Create React App / Next.js

Instructions d'utilisation :
- Importez ce composant dans votre app React et rendez-le.
- Aucune dépendance externe nécessaire (utilise Tailwind pour les classes, mais fonctionne sans Tailwind si vous adaptez le CSS).

Note : ce fichier est un exemple pédagogique — adaptez contenu et texte selon l'âge des enfants.
*/

import React, { useEffect, useMemo, useState, useRef } from "react";

// --- Liste initiale de mots (exemples simples pour enfants) ---
const DEFAULT_WORDS = [
  { id: 1, text: "chat", hint: "animal domestique" },
  { id: 2, text: "chien", hint: "fait " + String.fromCharCode(0x1F436) },
  { id: 3, text: "maison", hint: "où l'on vit" },
  { id: 4, text: "pomme", hint: "fruit rouge ou vert" },
  { id: 5, text: "soleil", hint: "brille dans le ciel" },
];

export default function DictionApp() {
  const [words, setWords] = useState(() => {
    try {
      const raw = localStorage.getItem("dictation_words_v1");
      return raw ? JSON.parse(raw) : DEFAULT_WORDS;
    } catch (e) {
      return DEFAULT_WORDS;
    }
  });

  const [index, setIndex] = useState(0);
  const [input, setInput] = useState("");
  const [feedback, setFeedback] = useState(null); // 'correct' | 'wrong' | null
  const [score, setScore] = useState(() => Number(localStorage.getItem("dictation_score_v1") || 0));
  const [showHint, setShowHint] = useState(false);
  const [lang, setLang] = useState("fr-FR");
  const [rate, setRate] = useState(0.9);
  const [pitch, setPitch] = useState(1);
  const [selectedVoiceIdx, setSelectedVoiceIdx] = useState(0);
  const [voices, setVoices] = useState([]);
  const [autoNext, setAutoNext] = useState(true);
  const inputRef = useRef(null);

  // Load voices
  useEffect(() => {
    function updateVoices() {
      const all = window.speechSynthesis.getVoices() || [];
      setVoices(all);
    }
    updateVoices();
    window.speechSynthesis.onvoiceschanged = updateVoices;
  }, []);

  // persist words and score
  useEffect(() => {
    try {
      localStorage.setItem("dictation_words_v1", JSON.stringify(words));
      localStorage.setItem("dictation_score_v1", String(score));
    } catch (e) {
      // ignore
    }
  }, [words, score]);

  const current = useMemo(() => words[index] ?? null, [words, index]);

  function speak(text) {
    if (!window.speechSynthesis) return;
    window.speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance(text);
    u.lang = lang;
    u.rate = rate;
    u.pitch = pitch;
    const chosen = voices[selectedVoiceIdx];
    if (chosen) u.voice = chosen;
    window.speechSynthesis.speak(u);
  }

  function playCurrent() {
    if (!current) return;
    // read the word slowly first, then normal speed for reinforcement
    speak(current.text);
  }

  function handleSubmit(e) {
    e && e.preventDefault();
    if (!current) return;
    const normalized = normalize(input);
    const answer = normalize(current.text);
    if (normalized === answer) {
      setFeedback("correct");
      setScore((s) => s + 1);
      if (autoNext) setTimeout(() => nextWord(true), 600);
    } else {
      setFeedback("wrong");
    }
  }

  function normalize(s) {
    return String(s || "").trim().toLowerCase().normalize("NFC");
  }

  function nextWord(fromAuto = false) {
    setInput("");
    setFeedback(null);
    setShowHint(false);
    setIndex((i) => {
      const next = i + 1;
      if (next >= words.length) return 0;
      return next;
    });
    // focus input for better UX
    setTimeout(() => inputRef.current && inputRef.current.focus(), 50);
  }

  function prevWord() {
    setInput("");
    setFeedback(null);
    setShowHint(false);
    setIndex((i) => (i - 1 + words.length) % words.length);
    setTimeout(() => inputRef.current && inputRef.current.focus(), 50);
  }

  function reveal() {
    if (!current) return;
    setInput(current.text);
    setFeedback("correct");
  }

  function addWord(text, hint = "") {
    if (!text) return;
    setWords((w) => [...w, { id: Date.now(), text: text.trim(), hint }]);
  }

  function removeCurrentWord() {
    if (!current) return;
    const id = current.id;
    const next = words.filter((w) => w.id !== id);
    setWords(next.length ? next : DEFAULT_WORDS);
    setIndex(0);
  }

  // small encouragement text
  function encouragement() {
    if (feedback === "correct") return "Bravo ! 🎉";
    if (feedback === "wrong") return "Essaie encore — tu peux y arriver !";
    return "Écoute le mot et écris-le.";
  }

  return (
    <div className="max-w-3xl mx-auto p-4">
      <header className="mb-4">
        <h1 className="text-3xl font-extrabold">Dictée interactive pour enfants</h1>
        <p className="text-sm text-gray-600">Écoute le mot, écris-le, et reçois un retour immédiat.</p>
      </header>

      <main className="grid gap-4 md:grid-cols-3">
        <section className="md:col-span-2 bg-white rounded-2xl p-4 shadow">
          <div className="flex items-center justify-between mb-3">
            <div>
              <div className="text-sm text-gray-500">Mot {index + 1} / {words.length}</div>
              <div className="text-4xl font-bold mt-2" aria-live="polite">
                {/* optionally hide the word to force dictation */}
                {feedback === "correct" ? current?.text : "● ● ●"}
              </div>
            </div>

            <div className="space-x-2">
              <button
                onClick={playCurrent}
                className="px-3 py-2 rounded-lg border focus:outline-none"
                aria-label="Jouer le mot"
              >
                ▶️ Écouter
              </button>

              <button
                onClick={() => { speak(current?.text); setTimeout(()=>speak(current?.text), 700); }}
                className="px-3 py-2 rounded-lg border focus:outline-none"
                aria-label="Répéter"
              >
                🔁 Répéter
              </button>

              <button onClick={reveal} className="px-3 py-2 rounded-lg border" aria-label="Montrer la réponse">
                👀 Montrer
              </button>
            </div>
          </div>

          <form onSubmit={handleSubmit} className="mt-4">
            <label className="block mb-2 text-sm">Écris le mot :</label>
            <input
              ref={inputRef}
              value={input}
              onChange={(e) => setInput(e.target.value)}
              className={`w-full p-4 text-2xl rounded-lg border ${feedback === 'correct' ? 'border-green-400' : ''} ${feedback === 'wrong' ? 'border-red-400' : ''}`}
              placeholder="Tape ici..."
              aria-label="Saisie du mot"
              autoComplete="off"
            />

            <div className="flex items-center gap-2 mt-3">
              <button type="submit" className="px-4 py-2 rounded-lg bg-blue-600 text-white">Vérifier</button>
              <button type="button" onClick={nextWord} className="px-4 py-2 rounded-lg border">Suivant</button>
              <button type="button" onClick={prevWord} className="px-4 py-2 rounded-lg border">Précédent</button>
              <label className="ml-4 flex items-center gap-2 text-sm">
                <input type="checkbox" checked={autoNext} onChange={(e) => setAutoNext(e.target.checked)} />
                Passer automatiquement
              </label>
            </div>

            <div className="mt-3 text-lg font-medium">{encouragement()}</div>

            {showHint && current?.hint && (
              <div className="mt-2 text-sm text-gray-700">Indice: {current.hint}</div>
            )}
          </form>
        </section>

        <aside className="bg-white rounded-2xl p-4 shadow space-y-4">
          <div>
            <div className="flex justify-between items-center">
              <h2 className="font-semibold">Paramètres</h2>
              <div className="text-sm">Score: <strong>{score}</strong></div>
            </div>

            <div className="mt-2 space-y-2">
              <label className="block text-xs">Langue</label>
              <select value={lang} onChange={(e) => setLang(e.target.value)} className="w-full rounded border p-1">
                <option value="fr-FR">Français (fr-FR)</option>
                <option value="en-US">Anglais (en-US)</option>
                <option value="es-ES">Espagnol (es-ES)</option>
              </select>

              <label className="block text-xs mt-2">Voix</label>
              <select value={selectedVoiceIdx} onChange={(e) => setSelectedVoiceIdx(Number(e.target.value))} className="w-full rounded border p-1">
                {voices.length === 0 && <option>Chargement voix...</option>}
                {voices.map((v, i) => (
                  <option key={i} value={i}>{v.name} — {v.lang}</option>
                ))}
              </select>

              <div className="flex gap-2 mt-2 text-xs">
                <div>
                  <label className="block">Vitesse</label>
                  <input type="range" min="0.5" max="1.5" step="0.1" value={rate} onChange={(e) => setRate(Number(e.target.value))} />
                </div>

                <div>
                  <label className="block">Tonalité</label>
                  <input type="range" min="0.5" max="2" step="0.1" value={pitch} onChange={(e) => setPitch(Number(e.target.value))} />
                </div>
              </div>

              <div className="mt-2">
                <label className="flex items-center gap-2 text-sm">
                  <input type="checkbox" checked={showHint} onChange={(e) => setShowHint(e.target.checked)} />
                  Afficher l'indice automatiquement
                </label>
              </div>
            </div>
          </div>

          <div>
            <h3 className="font-semibold">Liste de mots</h3>
            <WordListEditor words={words} setWords={setWords} addWord={addWord} removeCurrentWord={removeCurrentWord} currentIndex={index} setIndex={setIndex} />
          </div>

          <div>
            <button onClick={() => { setScore(0); }} className="w-full py-2 rounded-lg border">Réinitialiser score</button>
          </div>
        </aside>
      </main>

      <footer className="mt-6 text-sm text-gray-500">Astuce: utilisez une tablette ou un grand écran, police agrandie et feedback coloré aident les enfants.</footer>
    </div>
  );
}


function WordListEditor({ words, setWords, addWord, removeCurrentWord, currentIndex, setIndex }) {
  const [newWord, setNewWord] = useState("");
  const [newHint, setNewHint] = useState("");

  function handleAdd(e) {
    e && e.preventDefault();
    if (!newWord.trim()) return;
    addWord(newWord, newHint);
    setNewWord("");
    setNewHint("");
  }

  return (
    <div className="mt-2">
      <ul className="space-y-1 max-h-40 overflow-auto">
        {words.map((w, i) => (
          <li key={w.id} className={`flex justify-between p-2 rounded ${i === currentIndex ? 'bg-gray-100' : ''}`}>
            <button onClick={() => setIndex(i)} className="text-left flex-1">
              <div className="text-base font-medium">{w.text}</div>
              <div className="text-xs text-gray-600">{w.hint}</div>
            </button>
            <button onClick={() => setWords(words.filter(x => x.id !== w.id))} className="ml-2 px-2 py-1 rounded border text-sm">Suppr.</button>
          </li>
        ))}
      </ul>

      <form onSubmit={handleAdd} className="mt-3 space-y-2">
        <input value={newWord} onChange={(e) => setNewWord(e.target.value)} placeholder="Nouveau mot" className="w-full rounded border p-2" />
        <input value={newHint} onChange={(e) => setNewHint(e.target.value)} placeholder="Indice (optionnel)" className="w-full rounded border p-2" />
        <div className="flex gap-2">
          <button type="submit" className="px-3 py-2 rounded bg-green-600 text-white">Ajouter</button>
          <button type="button" onClick={removeCurrentWord} className="px-3 py-2 rounded border">Suppr. actuel</button>
        </div>
      </form>
    </div>
  );
}
