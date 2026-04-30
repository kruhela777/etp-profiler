import React, { useState, useMemo } from "react";
import {
  Radar, RadarChart, PolarGrid, PolarAngleAxis, PolarRadiusAxis,
  ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Tooltip, Legend, CartesianGrid
} from "recharts";

/*
Single-file React app (default export) that:
- Presents the 20-question questionnaire (embedded)
- Implements a JS translation of the PADCoreEngine (normalization + emotion proximity)
- After submission, visualizes results: Radar (emotion proximity), Bar (top emotions), PAD gauges
- Produces short narrative summary

Notes:
- No external backend. All logic runs in the browser.
- Uses recharts for Radar and Bar visualizations (already imported above).
- Styling uses Tailwind utility classes (no import required in canvas preview.)
*/

/* ----------------------------- Questionnaire Data ----------------------------- */
const QUESTIONNAIRE = {
  questionnaire: [
    { id: 1, text: "You are giving a presentation to a large audience. Right in the middle, you notice several people in the back row openly scrolling on their phones and not paying attention. You feel:", options: [
        { id: "1a", text: "Furious and disrespected.", emotion: "Anger", dP: -0.3, dA: 0.4, dD: 0.3 },
        { id: "1b", text: "Anxious and your confidence drops.", emotion: "Anxiety", dP: -0.4, dA: 0.5, dD: -0.3 },
        { id: "1c", text: "A little disappointed, but you focus on the people who are engaged.", emotion: "Patience", dP: -0.1, dA: -0.1, dD: 0.2 },
        { id: "1d", text: "Unfazed. It's their loss, and you continue confidently.", emotion: "Confidence", dP: 0.1, dA: 0.0, dD: 0.4 },
      ] },
    { id: 2, text: "A close friend calls you, crying, because they are going through a difficult breakup. Your primary reaction is:", options: [
        { id: "2a", text: "A strong desire to help and comfort them.", emotion: "Empathy", dP: 0.2, dA: 0.1, dD: 0.1 },
        { id: "2b", text: "A sense of sadness and heaviness yourself.", emotion: "Sadness", dP: -0.3, dA: -0.2, dD: -0.2 },
        { id: "2c", text: "Slightly uncomfortable and unsure of what to say.", emotion: "Anxiety", dP: -0.2, dA: 0.2, dD: -0.3 },
        { id: "2d", text: "You analyze the situation and offer practical advice.", emotion: "CalmNeutral", dP: 0.0, dA: 0.0, dD: 0.1 },
      ] },
    { id: 3, text: "You unexpectedly receive a significant bonus at work. Your immediate feeling is:", options: [
        { id: "3a", text: "Pure excitement and joy!", emotion: "Happy", dP: 0.5, dA: 0.4, dD: 0.3 },
        { id: "3b", text: "Relief and a sense of security.", emotion: "Trust", dP: 0.4, dA: -0.2, dD: 0.2 },
        { id: "3c", text: "You immediately start planning how to spend or invest it all.", emotion: "Greed", dP: -0.2, dA: 0.5, dD: 0.4 },
        { id: "3d", text: "You wonder if you truly deserved it or if there was a mistake.", emotion: "Regret", dP: -0.1, dA: 0.2, dD: -0.2 },
      ] },
    { id: 4, text: "You see someone being treated unfairly in a public place. You are most likely to:", options: [
        { id: "4a", text: "Feel angry and confront the person responsible.", emotion: "Anger", dP: -0.3, dA: 0.4, dD: 0.4 },
        { id: "4b", text: "Feel bad for the victim but hesitate to get involved.", emotion: "AnxietySadness", dP: -0.3, dA: 0.2, dD: -0.3 },
        { id: "4c", text: "Go over to the victim afterwards to offer support and help.", emotion: "Empathy", dP: 0.1, dA: 0.1, dD: 0.0 },
        { id: "4d", text: "Stay calm and assess if intervention is needed or safe.", emotion: "Patience", dP: 0.0, dA: -0.2, dD: 0.1 },
      ] },
    { id: 5, text: "You make a small mistake at work that causes a minor inconvenience for your team. After realizing it, you:", options: [
        { id: "5a", text: "Feel intensely guilty and apologize repeatedly.", emotion: "Regret", dP: -0.4, dA: 0.3, dD: -0.4 },
        { id: "5b", text: "Get frustrated and irritated with yourself.", emotion: "AngerSelf", dP: -0.3, dA: 0.3, dD: -0.1 },
        { id: "5c", text: "Quickly correct the mistake and inform the team, focusing on the solution.", emotion: "Confidence", dP: 0.0, dA: 0.1, dD: 0.3 },
        { id: "5d", text: "Worry about what your boss and colleagues think of you now.", emotion: "Anxiety", dP: -0.4, dA: 0.4, dD: -0.4 },
      ] },
    { id: 6, text: "You are stuck in a terribly long and slow-moving queue. How do you react?", options: [
        { id: "6a", text: "Get visibly irritated and complain to those around you.", emotion: "Anger", dP: -0.4, dA: 0.3, dD: 0.1 },
        { id: "6b", text: "Feel restless and keep checking the time anxiously.", emotion: "Anxiety", dP: -0.3, dA: 0.4, dD: -0.2 },
        { id: "6c", text: "Accept it calmly, maybe use the time to people-watch or check your phone.", emotion: "Patience", dP: 0.0, dA: -0.3, dD: 0.0 },
        { id: "6d", text: "Feel a sense of injustice that others are being served faster.", emotion: "GreedResentment", dP: -0.2, dA: 0.2, dD: -0.1 },
      ] },
    { id: 7, text: "A friend achieves a major goal that you have also been striving for. What is your gut response?", options: [
        { id: "7a", text: "Genuine happiness and excitement for them.", emotion: "HappyEmpathy", dP: 0.4, dA: 0.3, dD: 0.2 },
        { id: "7b", text: "A pang of envy and frustration that it wasn't you.", emotion: "GreedEnvy", dP: -0.3, dA: 0.3, dD: -0.2 },
        { id: "7c", text: "Motivation to work harder and achieve your own goal.", emotion: "Determination", dP: 0.1, dA: 0.3, dD: 0.4 },
        { id: "7d", text: "Insecurity and doubt about your own abilities.", emotion: "SadnessAnxiety", dP: -0.4, dA: 0.2, dD: -0.4 },
      ] },
    { id: 8, text: "You are about to try a exotic and unfamiliar food for the first time.", options: [
        { id: "8a", text: "Thrilled and eager for the new experience.", emotion: "HappyExcitement", dP: 0.4, dA: 0.5, dD: 0.2 },
        { id: "8b", text: "Cautious and slightly nervous about how it will taste.", emotion: "Anxiety", dP: -0.1, dA: 0.3, dD: -0.1 },
        { id: "8c", text: "Disinterested and would rather stick to what you know.", emotion: "Boredom", dP: -0.2, dA: -0.4, dD: 0.0 },
        { id: "8d", text: "Confident that you'll handle it, whatever it is.", emotion: "Confidence", dP: 0.2, dA: 0.1, dD: 0.4 },
      ] },
    { id: 9, text: "You are entrusted with a serious secret by a friend.", options: [
        { id: "9a", text: "Feel trusted and honored by their confidence.", emotion: "TrustEmpathy", dP: 0.3, dA: 0.0, dD: 0.2 },
        { id: "9b", text: "Feel the weight of the responsibility and worry about slipping up.", emotion: "Anxiety", dP: -0.1, dA: 0.3, dD: -0.3 },
        { id: "9c", text: "Feel a sense of power or superiority from knowing it.", emotion: "GreedDominance", dP: 0.1, dA: 0.2, dD: 0.4 },
        { id: "9d", text: "Feel indifferent; it's just a piece of information.", emotion: "Neutral", dP: 0.0, dA: 0.0, dD: 0.0 },
      ] },
    { id: 10, text: "You are alone in a quiet natural setting, like a forest or a beach at sunrise.", options: [
        { id: "10a", text: "A deep sense of peace and contentment.", emotion: "PatienceCalm", dP: 0.4, dA: -0.4, dD: 0.1 },
        { id: "10b", text: "Awe and wonder at the beauty of it all.", emotion: "HappyAwe", dP: 0.5, dA: 0.1, dD: -0.1 },
        { id: "10c", text: "Loneliness or a slight melancholy.", emotion: "Sadness", dP: -0.3, dA: -0.3, dD: -0.2 },
        { id: "10d", text: "Restlessness and a desire to be doing something more active.", emotion: "BoredomAnxiety", dP: -0.2, dA: 0.2, dD: -0.1 },
      ] },
    { id: 11, text: "You are blamed for a problem at work that was categorically not your fault.", options: [
        { id: "11a", text: "Outrage and a strong urge to defend yourself and prove your innocence.", emotion: "Anger", dP: -0.5, dA: 0.5, dD: 0.4 },
        { id: "11b", text: "Panic and fear about the potential consequences.", emotion: "AnxietyFear", dP: -0.5, dA: 0.6, dD: -0.5 },
        { id: "11c", text: "Deep hurt and disappointment that you were accused.", emotion: "Sadness", dP: -0.4, dA: -0.2, dD: -0.4 },
        { id: "11d", text: "Calmly and logically gather evidence to clear your name.", emotion: "Confidence", dP: -0.1, dA: 0.0, dD: 0.5 },
      ] },
    { id: 12, text: "You find a wallet on the street containing a significant amount of cash and an ID.", options: [
        { id: "12a", text: "Feel excited by your luck and consider keeping it.", emotion: "Greed", dP: -0.2, dA: 0.4, dD: 0.3 },
        { id: "12b", text: "Feel anxious about the responsibility and worry about doing the right thing.", emotion: "Anxiety", dP: -0.2, dA: 0.3, dD: -0.2 },
        { id: "12c", text: "Feel empathy for the person who lost it and are determined to return it.", emotion: "Empathy", dP: 0.3, dA: 0.2, dD: 0.2 },
        { id: "12d", text: "Feel it's a minor inconvenience you have to deal with.", emotion: "NeutralAnnoyance", dP: -0.1, dA: 0.0, dD: 0.0 },
      ] },
    { id: 13, text: "You are about to step onto a stage to perform or give a speech to a large crowd.", options: [
        { id: "13a", text: "A rush of adrenaline and excitement.", emotion: "HappyExcitement", dP: 0.3, dA: 0.6, dD: 0.3 },
        { id: "13b", text: "Intense nervousness and dread.", emotion: "Anxiety", dP: -0.4, dA: 0.5, dD: -0.4 },
        { id: "13c", text: "Focused confidence and readiness.", emotion: "Confidence", dP: 0.2, dA: 0.2, dD: 0.5 },
        { id: "13d", text: "A desire to be anywhere else.", emotion: "SadnessAnxiety", dP: -0.4, dA: 0.1, dD: -0.5 },
      ] },
    { id: 14, text: "You witness a stranger spontaneously helping another stranger in need.", options: [
        { id: "14a", text: "A warm feeling of faith in humanity.", emotion: "TrustEmpathy", dP: 0.4, dA: 0.0, dD: 0.1 },
        { id: "14b", text: "Happy and inspired by their kindness.", emotion: "HappyJoy", dP: 0.5, dA: 0.2, dD: 0.1 },
        { id: "14c", text: "Indifferent; it doesn't really affect you.", emotion: "Neutral", dP: 0.0, dA: 0.0, dD: 0.0 },
        { id: "14d", text: "Slightly skeptical about their motives.", emotion: "Distrust", dP: -0.1, dA: 0.0, dD: 0.0 },
      ] },
    { id: 15, text: "You are learning a new, complex skill and you keep failing at the first few attempts.", options: [
        { id: "15a", text: "Frustrated and angry, wanting to give up.", emotion: "Anger", dP: -0.4, dA: 0.3, dD: -0.2 },
        { id: "15b", text: "Discouraged and sad, feeling like you're not good enough.", emotion: "Sadness", dP: -0.5, dA: -0.3, dD: -0.4 },
        { id: "15c", text: "Even more determined to figure it out and master it.", emotion: "Determination", dP: 0.1, dA: 0.4, dD: 0.5 },
        { id: "15d", text: "Anxious about the time you're wasting and the potential for future failure.", emotion: "Anxiety", dP: -0.3, dA: 0.4, dD: -0.3 },
      ] },
    { id: 16, text: "You are offered a leadership role for an important project.", options: [
        { id: "16a", text: "Eager and confident to take charge.", emotion: "Confidence", dP: 0.3, dA: 0.3, dD: 0.5 },
        { id: "16b", text: "Nervous about the responsibility but willing to try.", emotion: "Anxiety", dP: -0.1, dA: 0.4, dD: 0.1 },
        { id: "16c", text: "Prefer to let someone else lead; you'd rather just contribute.", emotion: "Submissive", dP: 0.0, dA: -0.2, dD: -0.3 },
        { id: "16d", text: "Excited about the recognition and opportunity for influence.", emotion: "GreedPride", dP: 0.3, dA: 0.4, dD: 0.4 },
      ] },
    { id: 17, text: "You hear a piece of music that you find incredibly moving.", options: [
        { id: "17a", text: "A surge of joy and energy.", emotion: "Happy", dP: 0.5, dA: 0.4, dD: 0.2 },
        { id: "17b", text: "A deep, peaceful, and reflective calm.", emotion: "Patience", dP: 0.4, dA: -0.3, dD: 0.0 },
        { id: "17c", text: "A sense of nostalgia and perhaps sadness.", emotion: "Sadness", dP: -0.2, dA: -0.1, dD: -0.2 },
        { id: "17d", text: "Feeling inspired and creative.", emotion: "Excitement", dP: 0.3, dA: 0.5, dD: 0.3 },
      ] },
    { id: 18, text: "You realize you have accidentally offended a friend with a careless comment.", options: [
        { id: "18a", text: "Immediate guilt and a need to apologize sincerely.", emotion: "Regret", dP: -0.5, dA: 0.2, dD: -0.4 },
        { id: "18b", text: "Defensiveness and frustration that they took it the wrong way.", emotion: "Anger", dP: -0.3, dA: 0.3, dD: 0.1 },
        { id: "18c", text: "Anxiety about the state of your friendship.", emotion: "Anxiety", dP: -0.4, dA: 0.4, dD: -0.3 },
        { id: "18d", text: "Empathy for their hurt feelings and a calm approach to discuss it.", emotion: "Empathy", dP: 0.0, dA: -0.1, dD: 0.1 },
      ] },
    { id: 19, text: "You are planning a detailed itinerary for a dream vacation.", options: [
        { id: "19a", text: "Thrilled and buzzing with excitement.", emotion: "Happy", dP: 0.6, dA: 0.5, dD: 0.2 },
        { id: "19b", text: "Stressed about getting all the details perfect and within budget.", emotion: "Anxiety", dP: -0.2, dA: 0.4, dD: -0.1 },
        { id: "19c", text: "Calm and methodical, enjoying the process of organization.", emotion: "Patience", dP: 0.2, dA: -0.2, dD: 0.3 },
        { id: "19d", text: "Worried that something will go wrong and ruin the plans.", emotion: "Anxiety", dP: -0.3, dA: 0.3, dD: -0.3 },
      ] },
    { id: 20, text: "You are in a competitive situation (sports, games, debate) and you are losing badly.", options: [
        { id: "20a", text: "Frustrated and angry, maybe wanting to quit.", emotion: "Anger", dP: -0.4, dA: 0.4, dD: -0.1 },
        { id: "20b", text: "Resigned and sad, accepting defeat.", emotion: "Sadness", dP: -0.5, dA: -0.4, dD: -0.4 },
        { id: "20c", text: "Even more competitive and determined to turn it around.", emotion: "Determination", dP: 0.0, dA: 0.5, dD: 0.5 },
        { id: "20d", text: "Anxious about looking foolish in front of others.", emotion: "Anxiety", dP: -0.4, dA: 0.3, dD: -0.5 },
      ] },
  ] };

/* ----------------------------- PAD Core Engine (JS) ----------------------------- */
class PADCoreEngineJS {
  constructor({ normalizationMethod = "question_based" } = {}) {
    this.normalizationMethod = normalizationMethod;

    this.emotionCoordinates = {
      Anger: [-0.7, 0.8, 0.6],
      Happy: [0.9, 0.6, 0.7],
      Joy: [0.9, 0.8, 0.9],
      Empathy: [0.7, 0.4, 0.3],
      Trust: [0.8, 0.3, 0.5],
      Grief_Loss: [-0.8, -0.6, -0.7],
      Sadness: [-0.6, -0.4, -0.5],
      Regret_Guilt: [-0.6, -0.2, -0.5],
      Anxiety: [-0.4, 0.7, -0.6],
      Fear: [-0.5, 0.8, -0.7],
      Greed: [-0.3, 0.6, 0.8],
      Patience_Calm: [0.6, -0.4, 0.4],
      Serenity: [0.7, -0.7, 0.2],
      Excitement: [0.8, 0.9, 0.6],
      Contempt: [-0.2, 0.3, 0.9],
      Disgust: [-0.8, 0.2, 0.4],
    };

    this.maxEuclidean = Math.sqrt(8); // sqrt((2)^2 * 3)
  }

  validateDeltas(deltas) {
    if (!deltas || !Array.isArray(deltas) || deltas.length === 0) {
      throw new Error("Input deltas must be a non-empty array");
    }
    // normalize tuples to objects
    return deltas.map((d, i) => {
      if (Array.isArray(d) && d.length === 3) {
        return { pleasure: +d[0], arousal: +d[1], dominance: +d[2], question_id: `q_${i+1}` };
      }
      if (d && typeof d === "object" && "pleasure" in d) return d;
      throw new Error(`Invalid delta at index ${i}`);
    });
  }

  sumRaw(deltas) {
    const raw = deltas.reduce((acc, d) => {
      acc.pleasure += d.pleasure; acc.arousal += d.arousal; acc.dominance += d.dominance; return acc;
    }, { pleasure: 0, arousal: 0, dominance: 0 });
    raw.num_questions = deltas.length;
    return raw;
  }

  normalizeQuestionBased(raw) {
    const maxPerQ = 0.5; const theoreticalMax = raw.num_questions * maxPerQ; const theoreticalMin = -theoreticalMax;
    function norm(v) {
      const cl = Math.max(theoreticalMin, Math.min(theoreticalMax, v));
      if (theoreticalMax === theoreticalMin) return 0;
      const t = (cl - theoreticalMin) / (theoreticalMax - theoreticalMin); // [0,1]
      return (t * 2) - 1; // [-1,1]
    }
    return { pleasure: norm(raw.pleasure), arousal: norm(raw.arousal), dominance: norm(raw.dominance), original_range: [theoreticalMin, theoreticalMax] };
  }

  normalizeTheoretical(raw) {
    const tr = 20; // ±20
    const norm = (v) => Math.max(-1, Math.min(1, v / tr));
    return { pleasure: norm(raw.pleasure), arousal: norm(raw.arousal), dominance: norm(raw.dominance), original_range: [-tr, tr] };
  }

  calculateProximities(coreTriad) {
    const user = [coreTriad.pleasure, coreTriad.arousal, coreTriad.dominance];
    const out = Object.entries(this.emotionCoordinates).map(([name, coords]) => {
      const dist = Math.sqrt(
        (user[0] - coords[0])**2 + (user[1] - coords[1])**2 + (user[2] - coords[2])**2
      );
      let prevalence = Math.round((1 - (dist / this.maxEuclidean)) * 100);
      prevalence = Math.max(0, Math.min(100, prevalence));
      return { name, prevalence, distance: +dist.toFixed(4), coords };
    });
    out.sort((a,b) => b.prevalence - a.prevalence);
    return out;
  }

  analyze(deltas, method = "question_based") {
    const validated = this.validateDeltas(deltas);
    const raw = this.sumRaw(validated);
    const core = method === "theoretical_range" ? this.normalizeTheoretical(raw) : this.normalizeQuestionBased(raw);
    const proximities = this.calculateProximities(core);
    return { raw, core, proximities, primary: proximities[0].name, secondary: proximities[1]?.name || null };
  }
}

/* ----------------------------- Utility: narrative ----------------------------- */
function generateNarrative(core, proximities) {
  const p = core.pleasure, a = core.arousal, d = core.dominance;
  const top = proximities.slice(0,3).map(x => `${x.name} (${x.prevalence}%)`).join(', ');
  const tone = p > 0.3 ? 'generally positive' : p < -0.3 ? 'generally negative' : 'mixed';
  const energy = a > 0.4 ? 'high-energy' : a < -0.4 ? 'calm/low-energy' : 'moderate-energy';
  const control = d > 0.3 ? 'confident/controlling' : d < -0.3 ? 'submissive/less in-control' : 'balanced-control';
  return `Your core PAD triad suggests a ${tone}, ${energy}, and ${control} profile. Top matching emotions: ${top}.`;
}

/* ----------------------------- React UI ----------------------------- */
export default function ETPFull() {
  const [index, setIndex] = useState(0);
  const [answers, setAnswers] = useState({}); // qid -> option
  const [submitted, setSubmitted] = useState(false);
  const [result, setResult] = useState(null);

  const engine = useMemo(() => new PADCoreEngineJS({}), []);

  const emotionsList = useMemo(() => {
    // extract unique emotion names from questionnaire for display order
    const set = new Set();
    QUESTIONNAIRE.questionnaire.forEach(q => q.options.forEach(o => set.add(o.emotion)));
    return Array.from(set);
  }, []);

  function pickOption(qid, opt) {
    setAnswers(prev => ({ ...prev, [qid]: opt }));
    // advance
    setIndex(i => Math.min(i + 1, QUESTIONNAIRE.questionnaire.length - 1));
  }

  function buildDeltasFromAnswers(ans) {
    // convert selected options to delta tuples
    const selected = Object.entries(ans).map(([qid, opt]) => [opt.dP, opt.dA, opt.dD]);
    return selected;
  }

  function submitAll() {
    // ensure all answered
    const total = QUESTIONNAIRE.questionnaire.length;
    const answered = Object.keys(answers).length;
    if (answered < total) {
      if (!confirm(`You answered ${answered}/${total}. Submit anyway?`)) return;
    }
    const deltas = buildDeltasFromAnswers(answers);
    const analysis = engine.analyze(deltas, 'question_based');
    setResult(analysis);
    setSubmitted(true);
  }

  function resetAll() {
    setIndex(0); setAnswers({}); setSubmitted(false); setResult(null);
  }

  // Prepare visual data from result
  const radarData = (result) ? Object.entries(engine.emotionCoordinates).map(([name, coords]) => {
    // find prevalence
    const p = result.proximities.find(x => x.name === name);
    return { emotion: name, value: p ? p.prevalence : 0 };
  }) : emotionsList.map(e => ({ emotion: e, value: 0 }));

  const barData = (result) ? result.proximities.slice(0,8).map(x => ({ name: x.name, value: x.prevalence })) : [];

  const padGauges = result ? [
    { name: 'Pleasure', value: Math.round((result.core.pleasure + 1) / 2 * 100) },
    { name: 'Arousal', value: Math.round((result.core.arousal + 1) / 2 * 100) },
    { name: 'Dominance', value: Math.round((result.core.dominance + 1) / 2 * 100) },
  ] : [];

  return (
    <div className="min-h-screen bg-slate-50 p-6">
      <div className="max-w-6xl mx-auto bg-white p-6 rounded-2xl shadow">
        <h1 className="text-2xl font-bold mb-2">Emotional Topography Profiler — Playtest</h1>
        <p className="text-sm text-slate-500 mb-4">Answer scenario questions. When you submit, the PAD engine runs and visualizes your profile.</p>

        {!submitted ? (
          <div className="grid md:grid-cols-2 gap-6">
            <div>
              <div className="space-y-4">
                {QUESTIONNAIRE.questionnaire.map((q, qi) => (
                  <div key={q.id} className="p-3 border rounded-lg bg-gray-50">
                    <div className="flex items-center justify-between">
                      <div><div className="text-sm text-slate-500">Question {q.id}</div>
                      <div className="font-semibold">{q.text}</div></div>
                      <div className="text-xs text-slate-400">{answers[q.id] ? "Answered" : "Not answered"}</div>
                    </div>
                    <div className="mt-3 grid gap-2">
                      {q.options.map(opt => (
                        <button key={opt.id} onClick={() => pickOption(q.id, opt)} className={`text-left p-2 rounded ${answers[q.id] && answers[q.id].id === opt.id ? 'bg-blue-50 border-blue-200' : 'bg-white'} border`}>
                          <div className="font-medium">{opt.text}</div>
                          <div className="text-xs text-slate-500 mt-1">Δ P: {opt.dP >=0 ? `+${opt.dP}` : opt.dP}, Δ A: {opt.dA >=0 ? `+${opt.dA}` : opt.dA}, Δ D: {opt.dD >=0 ? `+${opt.dD}` : opt.dD} ({opt.emotion})</div>
                        </button>
                      ))}
                    </div>
                  </div>
                ))}
              </div>

              <div className="mt-4 flex gap-2">
                <button onClick={submitAll} className="px-4 py-2 bg-emerald-600 text-white rounded">Submit & Analyze</button>
                <button onClick={resetAll} className="px-4 py-2 bg-red-50 text-red-600 rounded">Reset</button>
              </div>
            </div>

            <div>
              <div className="p-4 border rounded-lg bg-white h-full">
                <h3 className="font-semibold mb-2">Progress & Quick Preview</h3>
                <div className="text-sm text-slate-600 mb-3">Answered: {Object.keys(answers).length} / {QUESTIONNAIRE.questionnaire.length}</div>
                <div className="space-y-2">
                  {Object.keys(answers).length === 0 ? <div className="text-xs text-slate-400">No answers yet — pick options on the left or use reset.</div> : (
                    Object.entries(answers).slice(0,8).map(([qid,opt]) => (
                      <div key={qid} className="p-2 border rounded bg-slate-50">
                        <div className="text-xs font-semibold">Q{qid}: {opt.text}</div>
                        <div className="text-xs text-slate-500">{opt.emotion} • ΔP {opt.dP} ΔA {opt.dA} ΔD {opt.dD}</div>
                      </div>
                    ))
                  )}
                </div>

                <div className="mt-4">
                  <h4 className="font-medium">Engine preview</h4>
                  <div className="text-xs text-slate-500">Deltas will be summed and normalized by the question-based method.</div>
                </div>

                <div className="mt-4">
                  <h4 className="font-medium mb-2">Emotion list</h4>
                  <div className="grid grid-cols-2 gap-2 text-xs">
                    {emotionsList.map(e => <div key={e} className="p-2 border rounded">{e}</div>)}
                  </div>
                </div>

              </div>
            </div>
          </div>
        ) : (
          // Results view
          <div>
            <div className="grid md:grid-cols-2 gap-6">
              <div className="p-4 border rounded-lg bg-white">
                <h3 className="font-semibold">Core PAD Triad</h3>
                <div className="mt-2 grid grid-cols-3 gap-3">
                  {padGauges.map(g => (
                    <div key={g.name} className="p-3 border rounded text-center">
                      <div className="text-sm text-slate-500">{g.name}</div>
                      <div className="text-2xl font-bold">{g.value}%</div>
                      <div className="mt-2 h-2 bg-slate-100 rounded overflow-hidden">
                        <div style={{width: `${g.value}%`}} className="h-2 bg-gradient-to-r from-emerald-500 to-emerald-300" />
                      </div>
                    </div>
                  ))}
                </div>

                <div className="mt-4">
                  <h4 className="font-medium">Narrative Summary</h4>
                  <div className="text-sm text-slate-700 mt-2">{generateNarrative(result.core, result.proximities)}</div>
                </div>

              </div>

              <div className="p-4 border rounded-lg bg-white" style={{height: 420}}>
                <h3 className="font-semibold mb-2">Emotion Proximity (Radar)</h3>
                <div style={{height: 340}}>
                  <ResponsiveContainer width="100%" height="100%">
                    <RadarChart cx="50%" cy="50%" outerRadius={110} data={radarData}>
                      <PolarGrid />
                      <PolarAngleAxis dataKey="emotion" tick={{fontSize:10}} />
                      <PolarRadiusAxis angle={30} domain={[0,100]} />
                      <Radar name="You" dataKey="value" stroke="#0ea5a4" fill="#0ea5a4" fillOpacity={0.4} />
                    </RadarChart>
                  </ResponsiveContainer>
                </div>
              </div>
            </div>

            <div className="mt-6 p-4 border rounded-lg bg-white">
              <h3 className="font-semibold mb-2">Top Emotions (Bar)</h3>
              <div style={{height:260}}>
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={barData} layout="vertical">
                    <CartesianGrid strokeDasharray="3 3" />
                    <XAxis type="number" domain={[0, 100]} />
                    <YAxis dataKey="name" type="category" width={160} />
                    <Tooltip />
                    <Bar dataKey="value" fill="#2563EB" />
                  </BarChart>
                </ResponsiveContainer>
              </div>

              <div className="mt-4 grid md:grid-cols-2 gap-4">
                <div>
                  <h4 className="font-medium">Primary / Secondary</h4>
                  <div className="text-sm mt-2">Primary: <span className="font-semibold">{result.primary}</span></div>
                  <div className="text-sm mt-1">Secondary: <span className="font-semibold">{result.secondary || '—'}</span></div>
                </div>

                <div>
                  <h4 className="font-medium">Raw PAD Scores</h4>
                  <div className="text-sm mt-2">P: {result.raw.pleasure.toFixed(3)} • A: {result.raw.arousal.toFixed(3)} • D: {result.raw.dominance.toFixed(3)}</div>
                  <div className="text-xs text-slate-500 mt-1">Normalized by: question_based • Range: {result.core.original_range[0]} to {result.core.original_range[1]}</div>
                </div>
              </div>

              <div className="mt-4">
                <button onClick={() => { navigator.clipboard && navigator.clipboard.writeText(JSON.stringify({ raw: result.raw, core: result.core, proximities: result.proximities }, null, 2)); alert('Analysis copied to clipboard') }} className="px-3 py-1 bg-slate-100 rounded">Copy JSON</button>
                <button onClick={resetAll} className="ml-2 px-3 py-1 bg-red-50 text-red-600 rounded">Run Again</button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
