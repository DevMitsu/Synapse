import React, { useState, useEffect, useRef, useMemo } from "react";
import {
  Sparkles, Calendar as CalIcon, BarChart3, Target, Send,
  Play, Pause, RotateCcw, Plus, X, Clock, Zap, Moon, Flame,
  ChevronLeft, ChevronRight, CheckCircle2, Circle, Brain
} from "lucide-react";
import {
  AreaChart, Area, BarChart, Bar, XAxis, YAxis, Tooltip,
  ResponsiveContainer, CartesianGrid
} from "recharts";

/* ---------- Design tokens (from the Synapse brief) ---------- */
const C = {
  bg: "#09090B",
  panel: "#15171C",
  purple: "#6D4AFF",
  blue: "#3EA6FF",
  cyan: "#7AE7FF",
  mint: "#32D296",
  amber: "#FFC857",
  coral: "#FF6B6B",
  text: "#F2F2F5",
  dim: "rgba(242,242,245,0.55)",
  faint: "rgba(242,242,245,0.32)",
};

const CATS = {
  study:    { color: C.purple, label: "Study" },
  work:     { color: C.blue,   label: "Work / School" },
  health:   { color: C.mint,   label: "Health" },
  personal: { color: C.cyan,   label: "Personal" },
};

/* ---------- Date helpers ---------- */
const pad = (n) => String(n).padStart(2, "0");
const toISO = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const addDays = (d, n) => { const x = new Date(d); x.setDate(x.getDate() + n); return x; };
const TODAY = new Date();
const TODAY_ISO = toISO(TODAY);
const fmt12 = (hhmm) => {
  const [h, m] = hhmm.split(":").map(Number);
  const ap = h >= 12 ? "PM" : "AM";
  const hr = h % 12 === 0 ? 12 : h % 12;
  return `${hr}:${pad(m)} ${ap}`;
};
const DAY_NAMES = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
const MONTHS = ["Jan","Feb","Mar","Apr","May","Jun","Jul","Aug","Sep","Oct","Nov","Dec"];

/* ---------- Seed data ---------- */
let _id = 100;
const nid = () => ++_id;

const seedEvents = [
  { id: nid(), date: TODAY_ISO, start: "07:00", end: "07:40", title: "Morning routine", cat: "personal" },
  { id: nid(), date: TODAY_ISO, start: "08:30", end: "14:00", title: "School", cat: "work" },
  { id: nid(), date: TODAY_ISO, start: "16:00", end: "17:30", title: "Math — quadratic functions", cat: "study" },
  { id: nid(), date: TODAY_ISO, start: "18:30", end: "19:30", title: "Gym — push day", cat: "health" },
  { id: nid(), date: TODAY_ISO, start: "21:00", end: "21:30", title: "Flashcard review", cat: "study" },
  { id: nid(), date: toISO(addDays(TODAY, 1)), start: "08:30", end: "14:00", title: "School", cat: "work" },
  { id: nid(), date: toISO(addDays(TODAY, 1)), start: "16:30", end: "18:00", title: "Physics problem set", cat: "study" },
  { id: nid(), date: toISO(addDays(TODAY, 2)), start: "10:00", end: "12:00", title: "Mock test — full syllabus", cat: "study" },
  { id: nid(), date: toISO(addDays(TODAY, 2)), start: "17:00", end: "18:00", title: "Run 5K", cat: "health" },
];

const seedTasks = [
  { id: nid(), title: "Finish chemistry assignment", done: false, priority: "high", est: 45 },
  { id: nid(), title: "Outline history essay", done: false, priority: "medium", est: 30 },
  { id: nid(), title: "Email debate coordinator", done: true, priority: "low", est: 10 },
  { id: nid(), title: "Revise trig identities", done: false, priority: "high", est: 40 },
];

const seedGoals = [
  { id: nid(), title: "Qualify for math olympiad", progress: 62, color: C.purple },
  { id: nid(), title: "Read 30 books this year", progress: 43, color: C.blue },
  { id: nid(), title: "Run a sub-25 min 5K", progress: 78, color: C.mint },
];

const weekData = [
  { d: "Mon", focus: 2.5, sleep: 7.1, mood: 6 },
  { d: "Tue", focus: 3.2, sleep: 6.8, mood: 7 },
  { d: "Wed", focus: 1.8, sleep: 6.2, mood: 5 },
  { d: "Thu", focus: 4.1, sleep: 7.5, mood: 8 },
  { d: "Fri", focus: 3.6, sleep: 7.0, mood: 7 },
  { d: "Sat", focus: 2.2, sleep: 8.2, mood: 8 },
  { d: "Sun", focus: 3.0, sleep: 7.8, mood: 7 },
];

/* ---------- Glass tooltip for charts ---------- */
const GlassTip = ({ active, payload, label, unit }) => {
  if (!active || !payload || !payload.length) return null;
  return (
    <div style={{
      background: "rgba(21,23,28,0.92)", border: "1px solid rgba(255,255,255,0.1)",
      borderRadius: 14, padding: "8px 12px", backdropFilter: "blur(12px)",
      fontSize: 12, color: C.text,
    }}>
      <div style={{ color: C.dim, marginBottom: 2 }}>{label}</div>
      <div style={{ fontWeight: 600 }}>{payload[0].value}{unit}</div>
    </div>
  );
};

/* ---------- AI plumbing ---------- */
function buildSystemPrompt(events, tasks, goals) {
  const evSummary = events
    .filter((e) => e.date >= TODAY_ISO && e.date <= toISO(addDays(TODAY, 6)))
    .map((e) => `${e.date} ${e.start}-${e.end} ${e.title} [${e.cat}]`)
    .join("\n");
  const taskSummary = tasks.map((t) => `${t.done ? "[done]" : "[open]"} ${t.title} (${t.priority}, ~${t.est}min)`).join("\n");
  const goalSummary = goals.map((g) => `${g.title} — ${g.progress}%`).join("\n");
  return `You are Synapse, an AI Life Operating System. You quietly manage the user's schedule, tasks and goals so they never have to manage software. Be warm, concise (2-4 sentences in "reply"), and concretely actionable. Today's date is ${TODAY_ISO} (${DAY_NAMES[TODAY.getDay()]}).

CURRENT SCHEDULE (next 7 days):
${evSummary || "(empty)"}

TASKS:
${taskSummary || "(none)"}

GOALS:
${goalSummary || "(none)"}

You can take actions on the user's behalf. Respond ONLY with a raw JSON object, no markdown fences, no preamble, in exactly this shape:
{"reply": "your conversational message", "actions": [ ... ]}

Allowed actions (the array may be empty):
{"type":"add_event","title":"...","date":"YYYY-MM-DD","start":"HH:MM","end":"HH:MM","cat":"study|work|health|personal"}
{"type":"add_task","title":"...","priority":"high|medium|low","est":30}
{"type":"add_goal","title":"...","progress":0}

Rules: dates must be within the next 30 days; avoid clashing with existing events (pick free slots); when the user asks you to plan something (exams, weekends, learning goals), create 2-6 concrete events/tasks rather than vague advice. Mention in your reply what you scheduled.`;
}

async function askSynapse(history, userText, events, tasks, goals) {
  const messages = [
    ...history.slice(-8).map((m) => ({
      role: m.role === "user" ? "user" : "assistant",
      content: m.raw || m.text,
    })),
    { role: "user", content: userText },
  ];
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 9000); // don't hang forever on a blocked network
  let res;
  try {
    res = await fetch("/api/chat", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        system: buildSystemPrompt(events, tasks, goals),
        messages,
      }),
      signal: controller.signal,
    });
  } finally {
    clearTimeout(timeout);
  }
  const data = await res.json();
  if (!res.ok) throw new Error(data.error || "Server error");
  const raw = (data.content || [])
    .filter((b) => b.type === "text")
    .map((b) => b.text)
    .join("\n");
  const clean = raw.replace(/```json|```/g, "").trim();
  try {
    const parsed = JSON.parse(clean);
    return { reply: parsed.reply || "Done.", actions: parsed.actions || [], raw };
  } catch {
    return { reply: raw || "Hmm, I lost my train of thought — try again?", actions: [], raw };
  }
}

/* ---------- Local fallback intelligence ----------
   If the network call to Gemini fails or times out (e.g. a restrictive venue
   network), Synapse still reasons locally so the demo never looks broken. */
const timeToMin = (t) => { const [h, m] = t.split(":").map(Number); return h * 60 + m; };
const minToTime = (m) => `${pad(Math.floor(m / 60))}:${pad(m % 60)}`;

function findFreeSlot(events, date, durationMin, startHour = 16, endHour = 21) {
  const dayEvents = events.filter((e) => e.date === date).map((e) => ({ s: timeToMin(e.start), e: timeToMin(e.end) }));
  for (let m = startHour * 60; m + durationMin <= endHour * 60; m += 30) {
    const clash = dayEvents.some((ev) => m < ev.e && m + durationMin > ev.s);
    if (!clash) return { start: minToTime(m), end: minToTime(m + durationMin) };
  }
  return null;
}

function localFallback(userText, events, tasks, goals) {
  const lower = userText.toLowerCase();
  const actions = [];
  let reply;

  if (/exam|test|mock/.test(lower)) {
    [1, 2, 3].forEach((n, i) => {
      const date = toISO(addDays(TODAY, n));
      const slot = findFreeSlot([...events, ...actions.filter((a) => a.type === "add_event")], date, 60);
      if (slot) actions.push({ type: "add_event", title: `Exam prep — focused session ${i + 1}`, date, start: slot.start, end: slot.end, cat: "study" });
    });
    actions.push({ type: "add_task", title: "List weak topics to prioritize first", priority: "high", est: 20 });
    reply = "I've blocked focused revision sessions over the next few days in your free evening slots, plus a task to flag your weak spots first. Move anything that clashes.";
  } else if (/weekend/.test(lower)) {
    const sat = toISO(addDays(TODAY, (6 - TODAY.getDay() + 7) % 7 || 7));
    const sun = toISO(addDays(TODAY, ((6 - TODAY.getDay() + 7) % 7 || 7) + 1));
    const s1 = findFreeSlot(events, sat, 90, 9, 21);
    const s2 = findFreeSlot(events, sun, 60, 9, 21);
    if (s1) actions.push({ type: "add_event", title: "Deep work block", date: sat, start: s1.start, end: s1.end, cat: "study" });
    if (s2) actions.push({ type: "add_event", title: "Recharge — outdoors or hobby time", date: sun, start: s2.start, end: s2.end, cat: "personal" });
    reply = "Weekend's planned: a solid deep-work block on Saturday and dedicated downtime Sunday so you come back Monday recovered, not drained.";
  } else if (/learn\s+([a-z+#.]+)/i.test(lower)) {
    const m = lower.match(/learn\s+([a-z+#.]+)/i);
    const subject = m ? m[1] : "this";
    actions.push({ type: "add_goal", title: `Learn ${subject}`, progress: 0 });
    actions.push({ type: "add_task", title: `${subject} — first lesson`, priority: "medium", est: 30 });
    reply = `Added "Learn ${subject}" as a goal and queued a first lesson task so you start with momentum instead of just intent.`;
  } else if (/sleep/.test(lower)) {
    actions.push({ type: "add_event", title: "Wind-down routine", date: TODAY_ISO, start: "22:00", end: "22:20", cat: "health" });
    reply = "Sleep is worth protecting. I've added a short wind-down block tonight at 10 PM — dim lights, no screens — to help you shift earlier.";
  } else {
    const nbm = nextBestMove(events, tasks);
    reply = `Here's what I'd focus on right now: ${nbm.title}. ${nbm.why}`;
  }
  return { reply, actions };
}

/* ---------- Small building blocks ---------- */
const Glass = ({ children, style, className = "", onClick }) => (
  <div className={`glass ${className}`} style={style} onClick={onClick}>
    {children}
  </div>
);

const SectionLabel = ({ children }) => (
  <div style={{
    fontSize: 11, letterSpacing: "0.14em", textTransform: "uppercase",
    color: C.faint, fontWeight: 600, margin: "26px 4px 10px",
  }}>{children}</div>
);

const CatDot = ({ cat }) => (
  <span style={{
    width: 8, height: 8, borderRadius: 99, background: CATS[cat]?.color || C.cyan,
    boxShadow: `0 0 10px ${CATS[cat]?.color || C.cyan}66`, flexShrink: 0,
  }} />
);

const EventRow = ({ e }) => (
  <Glass style={{ padding: "14px 16px", display: "flex", alignItems: "center", gap: 12, marginBottom: 10 }}>
    <CatDot cat={e.cat} />
    <div style={{ flex: 1, minWidth: 0 }}>
      <div style={{ fontWeight: 600, fontSize: 14.5, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{e.title}</div>
      <div style={{ fontSize: 12, color: C.dim, marginTop: 2 }}>{fmt12(e.start)} – {fmt12(e.end)} · {CATS[e.cat]?.label}</div>
    </div>
  </Glass>
);

/* ---------- Next best move (local heuristic) ---------- */
function nextBestMove(events, tasks) {
  const now = new Date();
  const nowMin = now.getHours() * 60 + now.getMinutes();
  const toMin = (t) => { const [h, m] = t.split(":").map(Number); return h * 60 + m; };
  const todays = events.filter((e) => e.date === TODAY_ISO).sort((a, b) => toMin(a.start) - toMin(b.start));
  const current = todays.find((e) => toMin(e.start) <= nowMin && toMin(e.end) > nowMin);
  if (current) return { title: current.title, why: `In progress until ${fmt12(current.end)} — stay with it.`, tag: "Now" };
  const next = todays.find((e) => toMin(e.start) > nowMin);
  const openTasks = tasks.filter((t) => !t.done).sort((a, b) => (a.priority === "high" ? -1 : 1));
  if (next) {
    const gap = toMin(next.start) - nowMin;
    const fit = openTasks.find((t) => t.est <= gap - 10);
    if (gap >= 40 && fit) return { title: fit.title, why: `You have ${gap} free minutes before ${next.title} at ${fmt12(next.start)} — enough to finish this.`, tag: "Smart fit" };
    return { title: `Prepare for ${next.title}`, why: `Starts at ${fmt12(next.start)}. Wind up what you're doing and get set.`, tag: "Up next" };
  }
  if (openTasks.length) return { title: openTasks[0].title, why: "Your calendar is clear — this is your highest-priority open task.", tag: "Priority" };
  return { title: "Wind down", why: "Everything's handled. Protect your sleep — tomorrow compounds on tonight.", tag: "Rest" };
}

/* ================================================================ */
export default function App() {
  const [tab, setTab] = useState("today");
  const [events, setEvents] = useState(seedEvents);
  const [tasks, setTasks] = useState(seedTasks);
  const [goals, setGoals] = useState(seedGoals);

  /* chat state */
  const [msgs, setMsgs] = useState([]);
  const [typing, setTyping] = useState(false);
  const [input, setInput] = useState("");
  const chatEndRef = useRef(null);
  useEffect(() => { chatEndRef.current?.scrollIntoView({ behavior: "smooth" }); }, [msgs, typing]);

  /* calendar state */
  const [selDate, setSelDate] = useState(TODAY_ISO);
  const [weekOffset, setWeekOffset] = useState(0);
  const [showAdd, setShowAdd] = useState(false);
  const [nlText, setNlText] = useState("");
  const [nlBusy, setNlBusy] = useState(false);

  /* focus state */
  const FOCUS_LEN = 25 * 60;
  const [focusTaskId, setFocusTaskId] = useState(null);
  const [secsLeft, setSecsLeft] = useState(FOCUS_LEN);
  const [running, setRunning] = useState(false);
  useEffect(() => {
    if (!running) return;
    const t = setInterval(() => setSecsLeft((s) => (s <= 1 ? (setRunning(false), 0) : s - 1)), 1000);
    return () => clearInterval(t);
  }, [running]);

  const applyActions = (actions) => {
    const notes = [];
    for (const a of actions || []) {
      if (a.type === "add_event" && a.title && a.date && a.start) {
        const ev = { id: nid(), date: a.date, start: a.start, end: a.end || a.start, title: a.title, cat: CATS[a.cat] ? a.cat : "personal" };
        setEvents((p) => [...p, ev]);
        notes.push(`📅 ${a.title} — ${a.date} ${fmt12(a.start)}`);
      } else if (a.type === "add_task" && a.title) {
        setTasks((p) => [...p, { id: nid(), title: a.title, done: false, priority: a.priority || "medium", est: a.est || 30 }]);
        notes.push(`✓ Task: ${a.title}`);
      } else if (a.type === "add_goal" && a.title) {
        setGoals((p) => [...p, { id: nid(), title: a.title, progress: a.progress || 0, color: C.blue }]);
        notes.push(`🎯 Goal: ${a.title}`);
      }
    }
    return notes;
  };

  const send = async (textArg) => {
    const text = (textArg ?? input).trim();
    if (!text || typing) return;
    setInput("");
    setMsgs((m) => [...m, { role: "user", text }]);
    setTyping(true);
    try {
      const { reply, actions, raw } = await askSynapse(msgs, text, events, tasks, goals);
      const notes = applyActions(actions);
      setMsgs((m) => [...m, { role: "ai", text: reply, raw, notes }]);
    } catch (err) {
      // Network blocked or timed out — reason locally instead of showing an error.
      const { reply, actions } = localFallback(text, events, tasks, goals);
      const notes = applyActions(actions);
      setMsgs((m) => [...m, { role: "ai", text: reply, notes }]);
    }
    setTyping(false);
  };

  const nlAdd = async () => {
    const text = nlText.trim();
    if (!text || nlBusy) return;
    setNlBusy(true);
    try {
      const { actions } = await askSynapse([], `Create this on my calendar: "${text}". Use add_event actions only.`, events, tasks, goals);
      const notes = applyActions(actions);
      if (!notes.length) {
        const slot = findFreeSlot(events, selDate, 60) || { start: "17:00", end: "18:00" };
        setEvents((p) => [...p, { id: nid(), date: selDate, start: slot.start, end: slot.end, title: text, cat: "personal" }]);
      }
    } catch {
      const slot = findFreeSlot(events, selDate, 60) || { start: "17:00", end: "18:00" };
      setEvents((p) => [...p, { id: nid(), date: selDate, start: slot.start, end: slot.end, title: text, cat: "personal" }]);
    }
    setNlText(""); setShowAdd(false); setNlBusy(false);
  };

  const nbm = useMemo(() => nextBestMove(events, tasks), [events, tasks]);
  const focusTask = tasks.find((t) => t.id === focusTaskId) || tasks.find((t) => !t.done);
  const openCount = tasks.filter((t) => !t.done).length;
  const burnout = 34; // demo score from workload/sleep balance

  /* ---------- week strip ---------- */
  const weekStart = addDays(TODAY, -TODAY.getDay() + weekOffset * 7);
  const weekDays = Array.from({ length: 7 }, (_, i) => addDays(weekStart, i));
  const dayEvents = events.filter((e) => e.date === selDate).sort((a, b) => a.start.localeCompare(b.start));

  const greeting = () => {
    const h = new Date().getHours();
    return h < 12 ? "Good morning" : h < 17 ? "Good afternoon" : "Good evening";
  };

  /* ================================================================ */
  return (
    <div style={{ minHeight: "100vh", background: C.bg, color: C.text, fontFamily: "'Inter', -apple-system, 'SF Pro Display', sans-serif", position: "relative", overflow: "hidden" }}>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700;800&display=swap');
        * { box-sizing: border-box; margin: 0; }
        ::selection { background: ${C.purple}55; }
        .glass {
          background: linear-gradient(150deg, rgba(30,32,41,0.72), rgba(17,18,23,0.58));
          backdrop-filter: blur(18px); -webkit-backdrop-filter: blur(18px);
          border: 1px solid rgba(255,255,255,0.07);
          border-radius: 22px;
          box-shadow: 0 18px 40px rgba(0,0,0,0.42), inset 0 1px 0 rgba(255,255,255,0.06);
        }
        .orb { position: fixed; border-radius: 50%; filter: blur(100px); pointer-events: none; z-index: 0; }
        @keyframes drift1 { 0%,100% { transform: translate(0,0) } 50% { transform: translate(40px,-30px) } }
        @keyframes drift2 { 0%,100% { transform: translate(0,0) } 50% { transform: translate(-35px,25px) } }
        @keyframes pulse { 0%,100% { opacity: .55; transform: scale(1) } 50% { opacity: 1; transform: scale(1.06) } }
        @keyframes rise { from { opacity: 0; transform: translateY(14px) } to { opacity: 1; transform: translateY(0) } }
        @keyframes dotB { 0%,80%,100% { transform: translateY(0); opacity:.4 } 40% { transform: translateY(-5px); opacity:1 } }
        .rise { animation: rise .45s cubic-bezier(.22,1,.36,1) both }
        .tabBtn { transition: all .25s cubic-bezier(.34,1.56,.64,1) }
        .tabBtn:active { transform: scale(.88) }
        .press { transition: transform .2s cubic-bezier(.34,1.56,.64,1) }
        .press:active { transform: scale(.96) }
        input, textarea { font-family: inherit }
        input:focus-visible, button:focus-visible { outline: 2px solid ${C.purple}; outline-offset: 2px; border-radius: 12px }
        @media (prefers-reduced-motion: reduce) {
          .orb, .rise { animation: none !important }
          * { transition: none !important }
        }
      `}</style>

      {/* Ambient orbs */}
      <div className="orb" style={{ width: 420, height: 420, top: -140, right: -120, background: `radial-gradient(circle, ${C.purple}40, transparent 70%)`, animation: "drift1 16s ease-in-out infinite" }} />
      <div className="orb" style={{ width: 360, height: 360, bottom: -100, left: -120, background: `radial-gradient(circle, ${C.blue}30, transparent 70%)`, animation: "drift2 20s ease-in-out infinite" }} />

      <div style={{ position: "relative", zIndex: 1, maxWidth: 640, margin: "0 auto", padding: "26px 18px 120px" }}>

        {/* ============ TODAY ============ */}
        {tab === "today" && (
          <div className="rise">
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start" }}>
              <div>
                <div style={{ fontSize: 13, color: C.dim }}>{DAY_NAMES[TODAY.getDay()]}, {MONTHS[TODAY.getMonth()]} {TODAY.getDate()}</div>
                <h1 style={{ fontSize: 27, fontWeight: 800, letterSpacing: "-0.02em", marginTop: 4 }}>{greeting()}.</h1>
              </div>
              <div style={{ width: 42, height: 42, borderRadius: 99, background: `linear-gradient(135deg, ${C.purple}, ${C.blue})`, display: "grid", placeItems: "center", boxShadow: `0 0 24px ${C.purple}55` }}>
                <Brain size={20} />
              </div>
            </div>

            {/* Signature: the Synapse pulse card */}
            <Glass style={{ marginTop: 22, padding: 22, position: "relative", overflow: "hidden" }}>
              <div style={{ position: "absolute", top: -60, right: -60, width: 190, height: 190, borderRadius: "50%", background: `radial-gradient(circle, ${C.purple}45, transparent 70%)`, animation: "pulse 4s ease-in-out infinite" }} />
              <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 12 }}>
                <Sparkles size={14} color={C.cyan} />
                <span style={{ fontSize: 11, letterSpacing: "0.14em", textTransform: "uppercase", color: C.cyan, fontWeight: 700 }}>Smartest next move · {nbm.tag}</span>
              </div>
              <div style={{ fontSize: 21, fontWeight: 700, letterSpacing: "-0.01em", lineHeight: 1.25 }}>{nbm.title}</div>
              <div style={{ fontSize: 13.5, color: C.dim, marginTop: 8, lineHeight: 1.5 }}>{nbm.why}</div>
              <button className="press" onClick={() => { setTab("focus"); }} style={{
                marginTop: 16, border: "none", cursor: "pointer", color: "#fff",
                background: `linear-gradient(135deg, ${C.purple}, ${C.blue})`,
                padding: "10px 18px", borderRadius: 14, fontSize: 13.5, fontWeight: 600,
                boxShadow: `0 8px 24px ${C.purple}50`, display: "inline-flex", alignItems: "center", gap: 7,
              }}>
                <Zap size={15} /> Start focus session
              </button>
            </Glass>

            {/* Stats row */}
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: 10, marginTop: 14 }}>
              {[
                { icon: <Flame size={15} color={C.amber} />, v: "3.0h", l: "Focus today" },
                { icon: <Moon size={15} color={C.blue} />, v: "7.8h", l: "Sleep" },
                { icon: <CheckCircle2 size={15} color={C.mint} />, v: `${openCount}`, l: "Open tasks" },
              ].map((s, i) => (
                <Glass key={i} style={{ padding: "13px 14px" }}>
                  {s.icon}
                  <div style={{ fontSize: 17, fontWeight: 700, marginTop: 6 }}>{s.v}</div>
                  <div style={{ fontSize: 11, color: C.dim, marginTop: 1 }}>{s.l}</div>
                </Glass>
              ))}
            </div>

            <SectionLabel>Today's timeline</SectionLabel>
            {events.filter((e) => e.date === TODAY_ISO).sort((a, b) => a.start.localeCompare(b.start)).map((e) => <EventRow key={e.id} e={e} />)}

            <SectionLabel>Tasks</SectionLabel>
            {tasks.map((t) => (
              <Glass key={t.id} className="press" style={{ padding: "13px 16px", display: "flex", alignItems: "center", gap: 12, marginBottom: 9, cursor: "pointer", opacity: t.done ? 0.5 : 1 }}
                onClick={() => setTasks((p) => p.map((x) => x.id === t.id ? { ...x, done: !x.done } : x))}>
                {t.done ? <CheckCircle2 size={19} color={C.mint} /> : <Circle size={19} color={t.priority === "high" ? C.coral : C.faint} />}
                <div style={{ flex: 1, fontSize: 14, fontWeight: 500, textDecoration: t.done ? "line-through" : "none" }}>{t.title}</div>
                <div style={{ fontSize: 11.5, color: C.faint }}>{t.est}m</div>
              </Glass>
            ))}

            <SectionLabel>Goals</SectionLabel>
            {goals.map((g) => (
              <Glass key={g.id} style={{ padding: "14px 16px", marginBottom: 9 }}>
                <div style={{ display: "flex", justifyContent: "space-between", fontSize: 13.5, fontWeight: 600 }}>
                  <span>{g.title}</span><span style={{ color: g.color }}>{g.progress}%</span>
                </div>
                <div style={{ height: 5, borderRadius: 99, background: "rgba(255,255,255,0.07)", marginTop: 10, overflow: "hidden" }}>
                  <div style={{ height: "100%", width: `${g.progress}%`, borderRadius: 99, background: `linear-gradient(90deg, ${g.color}, ${C.cyan})`, boxShadow: `0 0 12px ${g.color}66`, transition: "width .8s cubic-bezier(.22,1,.36,1)" }} />
                </div>
              </Glass>
            ))}
          </div>
        )}

        {/* ============ ASSISTANT ============ */}
        {tab === "ai" && (
          <div className="rise" style={{ display: "flex", flexDirection: "column", height: "calc(100vh - 160px)" }}>
            <h1 style={{ fontSize: 24, fontWeight: 800, letterSpacing: "-0.02em" }}>Assistant</h1>
            <div style={{ fontSize: 13, color: C.dim, marginTop: 4 }}>Tell Synapse what you need — it acts on your calendar directly.</div>

            <div style={{ flex: 1, overflowY: "auto", marginTop: 18, paddingBottom: 8 }}>
              {msgs.length === 0 && (
                <Glass style={{ padding: 22, textAlign: "center" }}>
                  <div style={{ width: 52, height: 52, margin: "0 auto 12px", borderRadius: 99, background: `linear-gradient(135deg, ${C.purple}, ${C.blue})`, display: "grid", placeItems: "center", animation: "pulse 4s ease-in-out infinite" }}>
                    <Sparkles size={22} />
                  </div>
                  <div style={{ fontWeight: 700, fontSize: 15 }}>What should we plan?</div>
                  <div style={{ display: "flex", flexWrap: "wrap", gap: 8, justifyContent: "center", marginTop: 16 }}>
                    {["I have exams in 10 days", "Plan my weekend", "I want to learn Python", "I need to sleep earlier"].map((s) => (
                      <button key={s} className="press" onClick={() => send(s)} style={{
                        background: "rgba(255,255,255,0.06)", border: "1px solid rgba(255,255,255,0.1)",
                        color: C.text, borderRadius: 99, padding: "8px 14px", fontSize: 12.5, cursor: "pointer",
                      }}>{s}</button>
                    ))}
                  </div>
                </Glass>
              )}
              {msgs.map((m, i) => (
                <div key={i} className="rise" style={{ display: "flex", justifyContent: m.role === "user" ? "flex-end" : "flex-start", marginBottom: 12 }}>
                  <div style={{
                    maxWidth: "82%", padding: "12px 15px", fontSize: 14, lineHeight: 1.55,
                    borderRadius: m.role === "user" ? "18px 18px 6px 18px" : "18px 18px 18px 6px",
                    background: m.role === "user" ? `linear-gradient(135deg, ${C.purple}, #5a3ce0)` : "rgba(30,32,41,0.75)",
                    border: m.role === "user" ? "none" : "1px solid rgba(255,255,255,0.08)",
                    backdropFilter: "blur(14px)",
                    boxShadow: m.role === "user" ? `0 8px 24px ${C.purple}40` : "0 10px 26px rgba(0,0,0,0.35)",
                  }}>
                    {m.text}
                    {m.notes?.length > 0 && (
                      <div style={{ marginTop: 10, paddingTop: 10, borderTop: "1px solid rgba(255,255,255,0.1)" }}>
                        {m.notes.map((n, j) => (
                          <div key={j} style={{ fontSize: 12, color: C.mint, marginTop: 4 }}>{n}</div>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              ))}
              {typing && (
                <div style={{ display: "inline-flex", gap: 5, padding: "14px 18px", borderRadius: "18px 18px 18px 6px", background: "rgba(30,32,41,0.75)", border: "1px solid rgba(255,255,255,0.08)" }}>
                  {[0, 1, 2].map((i) => (
                    <span key={i} style={{ width: 7, height: 7, borderRadius: 99, background: C.cyan, animation: `dotB 1.2s ${i * 0.18}s infinite` }} />
                  ))}
                </div>
              )}
              <div ref={chatEndRef} />
            </div>

            <Glass style={{ display: "flex", gap: 8, padding: 8, alignItems: "center", borderRadius: 999 }}>
              <input
                value={input}
                onChange={(e) => setInput(e.target.value)}
                onKeyDown={(e) => e.key === "Enter" && send()}
                placeholder="Ask Synapse anything…"
                style={{ flex: 1, background: "transparent", border: "none", outline: "none", color: C.text, fontSize: 14, padding: "8px 12px" }}
              />
              <button className="press" onClick={() => send()} disabled={typing} style={{
                width: 40, height: 40, borderRadius: 99, border: "none", cursor: "pointer",
                background: `linear-gradient(135deg, ${C.purple}, ${C.blue})`, display: "grid", placeItems: "center",
                boxShadow: `0 6px 18px ${C.purple}50`, opacity: typing ? 0.5 : 1,
              }}><Send size={16} color="#fff" /></button>
            </Glass>
          </div>
        )}

        {/* ============ CALENDAR ============ */}
        {tab === "cal" && (
          <div className="rise">
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
              <h1 style={{ fontSize: 24, fontWeight: 800, letterSpacing: "-0.02em" }}>Calendar</h1>
              <div style={{ display: "flex", gap: 6 }}>
                <button className="press" onClick={() => setWeekOffset((w) => w - 1)} style={{ background: "rgba(255,255,255,0.06)", border: "1px solid rgba(255,255,255,0.1)", borderRadius: 12, width: 34, height: 34, display: "grid", placeItems: "center", cursor: "pointer" }}><ChevronLeft size={16} color={C.text} /></button>
                <button className="press" onClick={() => setWeekOffset((w) => w + 1)} style={{ background: "rgba(255,255,255,0.06)", border: "1px solid rgba(255,255,255,0.1)", borderRadius: 12, width: 34, height: 34, display: "grid", placeItems: "center", cursor: "pointer" }}><ChevronRight size={16} color={C.text} /></button>
              </div>
            </div>
            <div style={{ fontSize: 13, color: C.dim, marginTop: 4 }}>{MONTHS[weekDays[3].getMonth()]} {weekDays[3].getFullYear()}</div>

            {/* Week strip */}
            <div style={{ display: "grid", gridTemplateColumns: "repeat(7,1fr)", gap: 6, marginTop: 18 }}>
              {weekDays.map((d) => {
                const iso = toISO(d);
                const sel = iso === selDate;
                const isToday = iso === TODAY_ISO;
                const has = events.some((e) => e.date === iso);
                return (
                  <button key={iso} className="press" onClick={() => setSelDate(iso)} style={{
                    border: sel ? "1px solid transparent" : "1px solid rgba(255,255,255,0.07)",
                    background: sel ? `linear-gradient(160deg, ${C.purple}, #5136c9)` : "rgba(255,255,255,0.04)",
                    borderRadius: 16, padding: "10px 0 8px", cursor: "pointer", color: C.text,
                    boxShadow: sel ? `0 8px 22px ${C.purple}55` : "none",
                  }}>
                    <div style={{ fontSize: 10.5, color: sel ? "rgba(255,255,255,0.75)" : C.faint }}>{DAY_NAMES[d.getDay()]}</div>
                    <div style={{ fontSize: 16, fontWeight: 700, marginTop: 3, color: isToday && !sel ? C.cyan : undefined }}>{d.getDate()}</div>
                    <div style={{ width: 4, height: 4, borderRadius: 99, background: has ? (sel ? "#fff" : C.cyan) : "transparent", margin: "5px auto 0" }} />
                  </button>
                );
              })}
            </div>

            <SectionLabel>
              {selDate === TODAY_ISO ? "Today" : `${DAY_NAMES[new Date(selDate + "T00:00").getDay()]}, ${MONTHS[new Date(selDate + "T00:00").getMonth()]} ${new Date(selDate + "T00:00").getDate()}`}
            </SectionLabel>
            {dayEvents.length === 0 ? (
              <Glass style={{ padding: 26, textAlign: "center" }}>
                <CalIcon size={26} color={C.faint} style={{ margin: "0 auto" }} />
                <div style={{ fontSize: 14, color: C.dim, marginTop: 10 }}>Nothing scheduled. Add something below — plain English works.</div>
              </Glass>
            ) : dayEvents.map((e) => <EventRow key={e.id} e={e} />)}

            {/* Add via natural language */}
            {showAdd ? (
              <Glass style={{ marginTop: 14, padding: 14 }}>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 10 }}>
                  <div style={{ fontSize: 13, fontWeight: 600, display: "flex", alignItems: "center", gap: 6 }}><Sparkles size={13} color={C.cyan} /> Describe the event</div>
                  <button onClick={() => setShowAdd(false)} style={{ background: "none", border: "none", cursor: "pointer" }}><X size={16} color={C.faint} /></button>
                </div>
                <input
                  value={nlText} autoFocus
                  onChange={(e) => setNlText(e.target.value)}
                  onKeyDown={(e) => e.key === "Enter" && nlAdd()}
                  placeholder='e.g. "Dentist tomorrow at 4pm" or "Gym Mon Wed Fri 6:30pm"'
                  style={{ width: "100%", background: "rgba(255,255,255,0.05)", border: "1px solid rgba(255,255,255,0.1)", borderRadius: 13, padding: "11px 13px", color: C.text, fontSize: 13.5, outline: "none" }}
                />
                <button className="press" onClick={nlAdd} disabled={nlBusy} style={{
                  marginTop: 10, width: "100%", border: "none", cursor: "pointer", color: "#fff",
                  background: `linear-gradient(135deg, ${C.purple}, ${C.blue})`, borderRadius: 13,
                  padding: "11px 0", fontSize: 13.5, fontWeight: 600, opacity: nlBusy ? 0.6 : 1,
                }}>{nlBusy ? "Synapse is scheduling…" : "Add with AI"}</button>
              </Glass>
            ) : (
              <button className="press" onClick={() => setShowAdd(true)} style={{
                marginTop: 14, width: "100%", border: "1px dashed rgba(255,255,255,0.18)", cursor: "pointer",
                background: "rgba(255,255,255,0.03)", borderRadius: 18, padding: "13px 0",
                color: C.dim, fontSize: 13.5, fontWeight: 500, display: "flex", alignItems: "center", justifyContent: "center", gap: 7,
              }}><Plus size={15} /> New event in plain English</button>
            )}
          </div>
        )}

        {/* ============ ANALYTICS ============ */}
        {tab === "stats" && (
          <div className="rise">
            <h1 style={{ fontSize: 24, fontWeight: 800, letterSpacing: "-0.02em" }}>Life analytics</h1>
            <div style={{ fontSize: 13, color: C.dim, marginTop: 4 }}>This week, at a glance.</div>

            <SectionLabel>Deep focus hours</SectionLabel>
            <Glass style={{ padding: "18px 10px 8px 0" }}>
              <ResponsiveContainer width="100%" height={170}>
                <AreaChart data={weekData}>
                  <defs>
                    <linearGradient id="gFocus" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor={C.purple} stopOpacity={0.55} />
                      <stop offset="100%" stopColor={C.purple} stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid stroke="rgba(255,255,255,0.05)" vertical={false} />
                  <XAxis dataKey="d" tick={{ fill: C.faint, fontSize: 11 }} axisLine={false} tickLine={false} />
                  <YAxis tick={{ fill: C.faint, fontSize: 11 }} axisLine={false} tickLine={false} width={28} />
                  <Tooltip content={<GlassTip unit="h" />} />
                  <Area type="monotone" dataKey="focus" stroke={C.purple} strokeWidth={2.5} fill="url(#gFocus)" animationDuration={900} />
                </AreaChart>
              </ResponsiveContainer>
            </Glass>

            <SectionLabel>Sleep</SectionLabel>
            <Glass style={{ padding: "18px 10px 8px 0" }}>
              <ResponsiveContainer width="100%" height={150}>
                <BarChart data={weekData}>
                  <CartesianGrid stroke="rgba(255,255,255,0.05)" vertical={false} />
                  <XAxis dataKey="d" tick={{ fill: C.faint, fontSize: 11 }} axisLine={false} tickLine={false} />
                  <YAxis tick={{ fill: C.faint, fontSize: 11 }} axisLine={false} tickLine={false} width={28} domain={[0, 10]} />
                  <Tooltip content={<GlassTip unit="h" />} cursor={{ fill: "rgba(255,255,255,0.04)" }} />
                  <Bar dataKey="sleep" fill={C.blue} radius={[8, 8, 3, 3]} animationDuration={900} />
                </BarChart>
              </ResponsiveContainer>
            </Glass>

            <SectionLabel>Burnout radar</SectionLabel>
            <Glass style={{ padding: 18 }}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline" }}>
                <div style={{ fontSize: 14.5, fontWeight: 700 }}>Risk: Low</div>
                <div style={{ fontSize: 13, color: C.mint, fontWeight: 600 }}>{burnout}/100</div>
              </div>
              <div style={{ height: 7, borderRadius: 99, background: "rgba(255,255,255,0.07)", marginTop: 12, overflow: "hidden" }}>
                <div style={{ height: "100%", width: `${burnout}%`, borderRadius: 99, background: `linear-gradient(90deg, ${C.mint}, ${C.amber})`, boxShadow: `0 0 14px ${C.mint}66` }} />
              </div>
              <div style={{ fontSize: 12.5, color: C.dim, marginTop: 12, lineHeight: 1.55 }}>
                Wednesday's short sleep pulled focus down 40%. Synapse protected Thursday morning as recovery — keep tonight's bedtime before 10:30 PM to hold this trend.
              </div>
            </Glass>
          </div>
        )}

        {/* ============ FOCUS ============ */}
        {tab === "focus" && (
          <div className="rise" style={{ textAlign: "center", paddingTop: 30 }}>
            <div style={{ fontSize: 11, letterSpacing: "0.16em", textTransform: "uppercase", color: C.faint, fontWeight: 700 }}>Focus mode</div>
            <h1 style={{ fontSize: 21, fontWeight: 700, marginTop: 10, letterSpacing: "-0.01em", padding: "0 20px" }}>
              {focusTask ? focusTask.title : "Pick a task to begin"}
            </h1>

            {/* Progress ring */}
            <div style={{ position: "relative", width: 240, height: 240, margin: "36px auto 0" }}>
              <svg width="240" height="240" style={{ transform: "rotate(-90deg)" }}>
                <circle cx="120" cy="120" r="104" fill="none" stroke="rgba(255,255,255,0.07)" strokeWidth="10" />
                <circle cx="120" cy="120" r="104" fill="none" stroke="url(#ringGrad)" strokeWidth="10" strokeLinecap="round"
                  strokeDasharray={2 * Math.PI * 104}
                  strokeDashoffset={2 * Math.PI * 104 * (secsLeft / FOCUS_LEN)}
                  style={{ transition: "stroke-dashoffset 1s linear", filter: `drop-shadow(0 0 10px ${C.purple}88)` }} />
                <defs>
                  <linearGradient id="ringGrad" x1="0" y1="0" x2="1" y2="1">
                    <stop offset="0%" stopColor={C.purple} />
                    <stop offset="100%" stopColor={C.cyan} />
                  </linearGradient>
                </defs>
              </svg>
              <div style={{ position: "absolute", inset: 0, display: "grid", placeItems: "center" }}>
                <div>
                  <div style={{ fontSize: 46, fontWeight: 800, letterSpacing: "-0.02em", fontVariantNumeric: "tabular-nums" }}>
                    {pad(Math.floor(secsLeft / 60))}:{pad(secsLeft % 60)}
                  </div>
                  <div style={{ fontSize: 12, color: C.dim, marginTop: 2 }}>{running ? "In deep work" : secsLeft === 0 ? "Session complete ✦" : "Ready when you are"}</div>
                </div>
              </div>
            </div>

            <div style={{ display: "flex", gap: 12, justifyContent: "center", marginTop: 34 }}>
              <button className="press" onClick={() => setRunning((r) => !r)} style={{
                width: 64, height: 64, borderRadius: 99, border: "none", cursor: "pointer",
                background: `linear-gradient(135deg, ${C.purple}, ${C.blue})`, display: "grid", placeItems: "center",
                boxShadow: `0 12px 32px ${C.purple}55`,
              }}>{running ? <Pause size={24} color="#fff" /> : <Play size={24} color="#fff" style={{ marginLeft: 3 }} />}</button>
              <button className="press" onClick={() => { setRunning(false); setSecsLeft(FOCUS_LEN); }} style={{
                width: 64, height: 64, borderRadius: 99, cursor: "pointer",
                background: "rgba(255,255,255,0.05)", border: "1px solid rgba(255,255,255,0.1)", display: "grid", placeItems: "center",
              }}><RotateCcw size={20} color={C.dim} /></button>
            </div>

            <SectionLabel>Choose task</SectionLabel>
            <div style={{ textAlign: "left" }}>
              {tasks.filter((t) => !t.done).map((t) => (
                <Glass key={t.id} className="press" onClick={() => { setFocusTaskId(t.id); setSecsLeft(FOCUS_LEN); setRunning(false); }}
                  style={{ padding: "13px 16px", display: "flex", alignItems: "center", gap: 12, marginBottom: 9, cursor: "pointer", border: focusTask?.id === t.id ? `1px solid ${C.purple}` : undefined }}>
                  <Clock size={16} color={focusTask?.id === t.id ? C.purple : C.faint} />
                  <div style={{ flex: 1, fontSize: 14, fontWeight: 500 }}>{t.title}</div>
                  <div style={{ fontSize: 11.5, color: C.faint }}>{t.est}m</div>
                </Glass>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* ============ Bottom nav ============ */}
      <div style={{ position: "fixed", bottom: 16, left: 0, right: 0, display: "flex", justifyContent: "center", zIndex: 10 }}>
        <div className="glass" style={{ display: "flex", gap: 4, padding: 7, borderRadius: 999 }}>
          {[
            { k: "today", icon: Sparkles, l: "Today" },
            { k: "ai", icon: Brain, l: "AI" },
            { k: "cal", icon: CalIcon, l: "Plan" },
            { k: "stats", icon: BarChart3, l: "Stats" },
            { k: "focus", icon: Target, l: "Focus" },
          ].map(({ k, icon: Icon, l }) => (
            <button key={k} className="tabBtn" onClick={() => setTab(k)} aria-label={l} style={{
              border: "none", cursor: "pointer", borderRadius: 999, padding: "10px 15px",
              background: tab === k ? `linear-gradient(135deg, ${C.purple}, ${C.blue})` : "transparent",
              boxShadow: tab === k ? `0 6px 20px ${C.purple}55` : "none",
              display: "flex", alignItems: "center", gap: 7,
            }}>
              <Icon size={17} color={tab === k ? "#fff" : C.faint} />
              {tab === k && <span style={{ fontSize: 12.5, fontWeight: 600, color: "#fff" }}>{l}</span>}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
