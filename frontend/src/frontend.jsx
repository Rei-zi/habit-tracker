import { useState, useEffect, useCallback } from "react";

// ─── Simulated Python Backend (mirrors the FastAPI logic) ───────────────────
// In production, replace these with fetch() calls to http://localhost:8000
const DB = {
  habits: [
    { id: "h1", name: "Morning Run", emoji: "🏃", color: "#f97316", frequency: "daily", target_days: 30, created_at: "2025-01-01" },
    { id: "h2", name: "Read 20 pages", emoji: "📚", color: "#8b5cf6", frequency: "daily", target_days: 30, created_at: "2025-01-01" },
    { id: "h3", name: "Meditate", emoji: "🧘", color: "#06b6d4", frequency: "daily", target_days: 21, created_at: "2025-01-01" },
    { id: "h4", name: "Drink water", emoji: "💧", color: "#10b981", frequency: "daily", target_days: 30, created_at: "2025-01-01" },
  ],
  completions: {},
};

// Pre-fill some historical data
const today = new Date();
["h1","h2","h3","h4"].forEach(id => {
  for (let i = 1; i <= 5; i++) {
    const d = new Date(today); d.setDate(d.getDate() - i);
    if (Math.random() > 0.3) DB.completions[`${id}::${d.toISOString().slice(0,10)}`] = true;
  }
});

function calcStreak(habitId) {
  let streak = 0;
  const d = new Date();
  for (let i = 0; i < 365; i++) {
    const key = `${habitId}::${d.toISOString().slice(0,10)}`;
    if (DB.completions[key]) { streak++; d.setDate(d.getDate() - 1); }
    else break;
  }
  return streak;
}

const API = "http://localhost:8000";

const api = {
  getHabits: async () => {
    const res = await fetch(`${API}/habits`);
    return await res.json();
  },

  createHabit: async (data) => {
    const res = await fetch(`${API}/habits`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(data),
    });
    return await res.json();
  },

  deleteHabit: async (id) => {
    await fetch(`${API}/habits/${id}`, { method: "DELETE" });
  },

  toggleCompletion: async (habitId, date) => {
    const res = await fetch(`${API}/completions/toggle`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ habit_id: habitId, date }),
    });
    return await res.json();
  },

  getHistory: async (habitId, days = 30) => {
    const res = await fetch(`${API}/habits/${habitId}/history?days=${days}`);
    return await res.json();
  },

  getStats: async () => {
    const res = await fetch(`${API}/stats`);
    return await res.json();
  },
};
// ─── Helpers ────────────────────────────────────────────────────────────────
const COLORS = ["#f97316","#8b5cf6","#06b6d4","#10b981","#f43f5e","#eab308","#3b82f6","#ec4899"];
const EMOJIS = ["⭐","🏃","📚","🧘","💧","🎯","🌿","💪","🎵","✍️","🧠","🌅","🍎","🛌","🚴"];
const DAYS = ["S","M","T","W","T","F","S"];

function getWeekDates() {
  const res = [];
  const d = new Date(today);
  d.setDate(d.getDate() - d.getDay());
  for (let i = 0; i < 7; i++) {
    const nd = new Date(d); nd.setDate(d.getDate() + i);
    res.push({ date: nd.toISOString().slice(0,10), label: DAYS[i], day: nd.getDate(), isToday: nd.toISOString().slice(0,10) === today.toISOString().slice(0,10) });
  }
  return res;
}

// ─── Components ─────────────────────────────────────────────────────────────

function RingProgress({ pct, size = 56, stroke = 5, color }) {
  const r = (size - stroke * 2) / 2;
  const circ = 2 * Math.PI * r;
  const dash = circ * (pct / 100);
  return (
    <svg width={size} height={size} style={{ transform: "rotate(-90deg)" }}>
      <circle cx={size/2} cy={size/2} r={r} fill="none" stroke="rgba(255,255,255,0.1)" strokeWidth={stroke} />
      <circle cx={size/2} cy={size/2} r={r} fill="none" stroke={color} strokeWidth={stroke}
        strokeDasharray={`${dash} ${circ}`} strokeLinecap="round"
        style={{ transition: "stroke-dasharray 0.6s cubic-bezier(.4,0,.2,1)" }} />
    </svg>
  );
}

function HabitCard({ habit, onToggle, onDelete, onSelect }) {
  const todayStr = today.toISOString().slice(0,10);
  const weekDates = getWeekDates();
  const [pressed, setPressed] = useState(false);

  return (
    <div className="habit-card" style={{ "--accent": habit.color }} onClick={() => onSelect(habit)}>
      <div className="habit-card-top">
        <div className="habit-emoji-ring">
          <span className="habit-emoji">{habit.emoji}</span>
          <div className="habit-ring-progress">
            <RingProgress pct={Math.min((habit.streak / habit.target_days) * 100, 100)} size={52} stroke={4} color={habit.color} />
          </div>
        </div>
        <div className="habit-info">
          <div className="habit-name">{habit.name}</div>
          <div className="habit-streak">{habit.streak > 0 ? `🔥 ${habit.streak} day streak` : "Start today!"}</div>
        </div>
        <button className={`habit-check ${habit.completed_today ? "checked" : ""}`}
          style={{ background: habit.completed_today ? habit.color : "transparent", borderColor: habit.color }}
          onClick={e => { e.stopPropagation(); onToggle(habit.id, todayStr); }}>
          {habit.completed_today ? "✓" : ""}
        </button>
      </div>

      <div className="habit-week">
        {weekDates.map(({ date, label, day, isToday }) => {
          const done = !!DB.completions[`${habit.id}::${date}`];
          const isFuture = date > todayStr;
          return (
            <div key={date} className={`week-dot-wrap ${isToday ? "today" : ""}`}>
              <div className={`week-dot ${done ? "done" : ""} ${isFuture ? "future" : ""}`}
                style={{ background: done ? habit.color : undefined }}
                onClick={e => { e.stopPropagation(); if (!isFuture) onToggle(habit.id, date); }} />
              <span className="week-label">{label}</span>
            </div>
          );
        })}
      </div>
    </div>
  );
}

function AddHabitSheet({ onClose, onAdd }) {
  const [name, setName] = useState("");
  const [emoji, setEmoji] = useState("⭐");
  const [color, setColor] = useState(COLORS[0]);
  const [target, setTarget] = useState(30);

  return (
    <div className="sheet-overlay" onClick={onClose}>
      <div className="sheet" onClick={e => e.stopPropagation()}>
        <div className="sheet-handle" />
        <h2 className="sheet-title">New Habit</h2>

        <div className="emoji-picker">
          {EMOJIS.map(e => (
            <button key={e} className={`emoji-btn ${emoji === e ? "active" : ""}`}
              style={emoji === e ? { background: color } : {}}
              onClick={() => setEmoji(e)}>{e}</button>
          ))}
        </div>

        <input className="sheet-input" placeholder="Habit name…" value={name}
          onChange={e => setName(e.target.value)} maxLength={30} />

        <div className="color-row">
          {COLORS.map(c => (
            <button key={c} className={`color-dot ${color === c ? "active" : ""}`}
              style={{ background: c, boxShadow: color === c ? `0 0 0 3px rgba(255,255,255,0.9), 0 0 0 5px ${c}` : "none" }}
              onClick={() => setColor(c)} />
          ))}
        </div>

        <div className="target-row">
          <span className="target-label">Goal</span>
          {[7,14,21,30,60,90].map(d => (
            <button key={d} className={`target-btn ${target === d ? "active" : ""}`}
              style={target === d ? { background: color, color: "#fff", borderColor: color } : {}}
              onClick={() => setTarget(d)}>{d}d</button>
          ))}
        </div>

        <button className="add-btn" style={{ background: color }}
          onClick={() => { if (name.trim()) { onAdd({ name: name.trim(), emoji, color, frequency: "daily", target_days: target }); onClose(); } }}>
          Add Habit
        </button>
      </div>
    </div>
  );
}

function DetailSheet({ habit, onClose, onDelete }) {
  const history = api.getHistory(habit.id, 35);
  const weeks = [];
  for (let i = 0; i < history.length; i += 7) weeks.push(history.slice(i, i + 7));
  const todayStr = today.toISOString().slice(0,10);

  return (
    <div className="sheet-overlay" onClick={onClose}>
      <div className="sheet detail-sheet" onClick={e => e.stopPropagation()}>
        <div className="sheet-handle" />
        <div className="detail-header">
          <span className="detail-emoji">{habit.emoji}</span>
          <div>
            <div className="detail-name">{habit.name}</div>
            <div className="habit-streak">{habit.streak > 0 ? `🔥 ${habit.streak} day streak` : "No streak yet"}</div>
          </div>
        </div>

        <div className="heatmap">
          {weeks.map((week, wi) => (
            <div key={wi} className="heatmap-row">
              {week.map(({ date, completed }) => (
                <div key={date} className={`heatmap-cell ${completed ? "on" : ""} ${date === todayStr ? "today-cell" : ""}`}
                  style={completed ? { background: habit.color, opacity: 0.85 } : {}} />
              ))}
            </div>
          ))}
        </div>

        <div className="stats-row">
          <div className="stat-box">
            <div className="stat-num" style={{ color: habit.color }}>{history.filter(d => d.completed).length}</div>
            <div className="stat-lbl">Completed</div>
          </div>
          <div className="stat-box">
            <div className="stat-num" style={{ color: habit.color }}>{habit.streak}</div>
            <div className="stat-lbl">Streak</div>
          </div>
          <div className="stat-box">
            <div className="stat-num" style={{ color: habit.color }}>{Math.round(history.filter(d => d.completed).length / history.length * 100)}%</div>
            <div className="stat-lbl">Rate</div>
          </div>
        </div>

        <button className="delete-btn" onClick={() => { onDelete(habit.id); onClose(); }}>
          Delete Habit
        </button>
      </div>
    </div>
  );
}

// ─── Main App ────────────────────────────────────────────────────────────────
export default function App() {
  const [habits, setHabits] = useState([]);
  const [stats, setStats] = useState({});
  const [showAdd, setShowAdd] = useState(false);
  const [selectedHabit, setSelectedHabit] = useState(null);
  const [activeTab, setActiveTab] = useState("today");

  const refresh = useCallback(async () => {
  const [habitsData, statsData] = await Promise.all([
    api.getHabits(),
    api.getStats(),
  ]);
  setHabits(habitsData);
  setStats(statsData);
}, []);

  useEffect(() => { refresh(); }, [refresh]);

  const handleToggle = async (habitId, date) => {
  await api.toggleCompletion(habitId, date);
  refresh();
};

const handleAdd = async (data) => {
  await api.createHabit(data);
  refresh();
};

const handleDelete = async (id) => {
  await api.deleteHabit(id);
  refresh();
};

  const completedHabits = habits.filter(h => h.completed_today);
  const pendingHabits = habits.filter(h => !h.completed_today);
  const todayLabel = today.toLocaleDateString("en-US", { weekday: "long", month: "long", day: "numeric" });

  return (
    <>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Syne:wght@400;600;700;800&family=DM+Sans:wght@300;400;500&display=swap');

        *, *::before, *::after { box-sizing: border-box; margin: 0; padding: 0; }

        :root {
          --bg: #0c0c10;
          --surface: #16161d;
          --surface2: #1e1e28;
          --border: rgba(255,255,255,0.07);
          --text: #f0f0f5;
          --muted: #6b6b80;
          --accent: #8b5cf6;
        }

        html, body { height: 100%; background: var(--bg); }

        .app {
          font-family: 'DM Sans', sans-serif;
          background: var(--bg);
          min-height: 100vh;
          max-width: 430px;
          margin: 0 auto;
          color: var(--text);
          position: relative;
          overflow-x: hidden;
        }

        /* ── Header ── */
        .header {
          padding: 52px 24px 20px;
          position: relative;
        }
        .header-date {
          font-size: 12px;
          color: var(--muted);
          letter-spacing: 0.12em;
          text-transform: uppercase;
          font-weight: 500;
          margin-bottom: 4px;
        }
        .header-title {
          font-family: 'Syne', sans-serif;
          font-size: 28px;
          font-weight: 800;
          letter-spacing: -0.02em;
        }
        .header-sub { font-size: 13px; color: var(--muted); margin-top: 2px; }

        /* ── Progress Banner ── */
        .progress-banner {
          margin: 0 20px 20px;
          background: linear-gradient(135deg, #1a1a2e 0%, #16213e 100%);
          border: 1px solid var(--border);
          border-radius: 20px;
          padding: 18px 20px;
          display: flex;
          align-items: center;
          gap: 16px;
          position: relative;
          overflow: hidden;
        }
        .progress-banner::before {
          content: '';
          position: absolute;
          top: -30px; right: -30px;
          width: 100px; height: 100px;
          background: radial-gradient(circle, rgba(139,92,246,0.15) 0%, transparent 70%);
        }
        .progress-ring { flex-shrink: 0; position: relative; }
        .progress-ring-label {
          position: absolute; inset: 0;
          display: flex; align-items: center; justify-content: center;
          font-family: 'Syne', sans-serif;
          font-size: 14px; font-weight: 800;
        }
        .progress-info { flex: 1; }
        .progress-pct {
          font-family: 'Syne', sans-serif;
          font-size: 32px; font-weight: 800;
          line-height: 1;
          background: linear-gradient(135deg, #c084fc, #818cf8);
          -webkit-background-clip: text; -webkit-text-fill-color: transparent;
        }
        .progress-lbl { font-size: 13px; color: var(--muted); margin-top: 3px; }
        .progress-streak {
          font-size: 12px; color: #f97316; margin-top: 4px; font-weight: 500;
        }

        /* ── Section ── */
        .section-label {
          font-size: 11px; font-weight: 600; letter-spacing: 0.1em;
          text-transform: uppercase; color: var(--muted);
          padding: 0 24px; margin-bottom: 10px;
        }

        /* ── Habit Card ── */
        .habit-card {
          background: var(--surface);
          border: 1px solid var(--border);
          border-radius: 18px;
          padding: 16px;
          margin: 0 16px 10px;
          cursor: pointer;
          transition: transform 0.15s ease, background 0.15s ease;
          position: relative;
          overflow: hidden;
        }
        .habit-card::before {
          content: '';
          position: absolute; left: 0; top: 0; bottom: 0; width: 3px;
          background: var(--accent);
          border-radius: 3px 0 0 3px;
        }
        .habit-card:active { transform: scale(0.98); background: var(--surface2); }

        .habit-card-top { display: flex; align-items: center; gap: 12px; }
        .habit-emoji-ring { position: relative; width: 52px; height: 52px; flex-shrink: 0; }
        .habit-emoji {
          position: absolute; inset: 0; display: flex; align-items: center; justify-content: center;
          font-size: 22px; z-index: 1;
        }
        .habit-ring-progress { position: absolute; inset: 0; }
        .habit-info { flex: 1; min-width: 0; }
        .habit-name { font-family: 'Syne', sans-serif; font-size: 15px; font-weight: 700; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
        .habit-streak { font-size: 12px; color: var(--muted); margin-top: 2px; }

        .habit-check {
          width: 32px; height: 32px; border-radius: 50%;
          border: 2px solid; flex-shrink: 0;
          display: flex; align-items: center; justify-content: center;
          font-size: 16px; font-weight: 700; color: #fff;
          cursor: pointer; transition: all 0.2s ease;
        }
        .habit-check:active { transform: scale(0.88); }

        .habit-week {
          display: flex; justify-content: space-between;
          margin-top: 14px; padding-top: 12px;
          border-top: 1px solid var(--border);
        }
        .week-dot-wrap { display: flex; flex-direction: column; align-items: center; gap: 4px; }
        .week-dot {
          width: 24px; height: 24px; border-radius: 8px;
          background: var(--surface2); cursor: pointer;
          transition: all 0.2s ease;
          border: 1px solid var(--border);
        }
        .week-dot.done { border-color: transparent; }
        .week-dot.future { opacity: 0.3; cursor: default; }
        .week-dot-wrap.today .week-dot { border-color: rgba(255,255,255,0.3); }
        .week-label { font-size: 10px; color: var(--muted); font-weight: 500; }
        .week-dot-wrap.today .week-label { color: var(--text); font-weight: 700; }

        /* ── Tabs ── */
        .tabs {
          display: flex; margin: 4px 20px 16px;
          background: var(--surface); border-radius: 14px; padding: 4px;
          border: 1px solid var(--border);
        }
        .tab {
          flex: 1; padding: 8px; border-radius: 10px; border: none;
          background: transparent; color: var(--muted);
          font-family: 'DM Sans', sans-serif; font-size: 13px; font-weight: 500;
          cursor: pointer; transition: all 0.2s ease;
        }
        .tab.active { background: var(--surface2); color: var(--text); }

        /* ── Stats Tab ── */
        .stats-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 10px; margin: 0 16px 16px; }
        .stat-card {
          background: var(--surface); border: 1px solid var(--border);
          border-radius: 18px; padding: 18px;
        }
        .stat-card-num {
          font-family: 'Syne', sans-serif; font-size: 36px; font-weight: 800; line-height: 1;
        }
        .stat-card-lbl { font-size: 12px; color: var(--muted); margin-top: 4px; }

        /* ── FAB ── */
        .fab {
          position: fixed; bottom: 88px; right: 24px;
          width: 58px; height: 58px; border-radius: 18px;
          background: linear-gradient(135deg, #8b5cf6, #6366f1);
          border: none; color: white; font-size: 26px;
          display: flex; align-items: center; justify-content: center;
          cursor: pointer; box-shadow: 0 8px 24px rgba(99,102,241,0.45);
          transition: transform 0.2s ease, box-shadow 0.2s ease;
          z-index: 10;
        }
        .fab:active { transform: scale(0.92); box-shadow: 0 4px 12px rgba(99,102,241,0.3); }

        /* ── Nav ── */
        .nav {
          position: fixed; bottom: 0; left: 50%; transform: translateX(-50%);
          width: 100%; max-width: 430px;
          background: rgba(12,12,16,0.85); backdrop-filter: blur(20px);
          border-top: 1px solid var(--border);
          display: flex; padding: 12px 0 28px;
        }
        .nav-btn {
          flex: 1; display: flex; flex-direction: column; align-items: center; gap: 3px;
          background: none; border: none; cursor: pointer; color: var(--muted);
          font-size: 10px; font-family: 'DM Sans', sans-serif; font-weight: 500;
          transition: color 0.2s ease;
        }
        .nav-btn.active { color: #8b5cf6; }
        .nav-icon { font-size: 22px; }

        /* ── Sheet ── */
        .sheet-overlay {
          position: fixed; inset: 0; background: rgba(0,0,0,0.7);
          backdrop-filter: blur(6px); z-index: 100;
          display: flex; align-items: flex-end; justify-content: center;
        }
        .sheet {
          background: #131318; border-radius: 28px 28px 0 0;
          padding: 12px 20px 36px; width: 100%; max-width: 430px;
          border-top: 1px solid var(--border);
          animation: slideUp 0.3s cubic-bezier(.16,1,.3,1);
        }
        @keyframes slideUp { from { transform: translateY(100%); } to { transform: translateY(0); } }
        .sheet-handle { width: 36px; height: 4px; background: var(--border); border-radius: 2px; margin: 0 auto 20px; }
        .sheet-title { font-family: 'Syne', sans-serif; font-size: 20px; font-weight: 800; margin-bottom: 16px; }

        .emoji-picker { display: flex; flex-wrap: wrap; gap: 8px; margin-bottom: 16px; }
        .emoji-btn {
          width: 40px; height: 40px; border-radius: 12px;
          background: var(--surface2); border: 1px solid var(--border);
          font-size: 18px; cursor: pointer; transition: all 0.15s ease;
        }
        .emoji-btn.active { border-color: transparent; }

        .sheet-input {
          width: 100%; background: var(--surface2); border: 1px solid var(--border);
          border-radius: 14px; padding: 14px 16px;
          color: var(--text); font-family: 'DM Sans', sans-serif; font-size: 15px;
          margin-bottom: 16px; outline: none;
        }
        .sheet-input:focus { border-color: rgba(139,92,246,0.5); }
        .sheet-input::placeholder { color: var(--muted); }

        .color-row { display: flex; gap: 10px; margin-bottom: 16px; }
        .color-dot { width: 32px; height: 32px; border-radius: 50%; border: none; cursor: pointer; transition: all 0.2s ease; }

        .target-row { display: flex; align-items: center; gap: 8px; margin-bottom: 20px; flex-wrap: wrap; }
        .target-label { font-size: 13px; color: var(--muted); font-weight: 500; margin-right: 4px; }
        .target-btn {
          padding: 6px 12px; border-radius: 10px;
          background: var(--surface2); border: 1px solid var(--border);
          color: var(--muted); font-family: 'DM Sans', sans-serif; font-size: 13px;
          cursor: pointer; transition: all 0.15s ease;
        }

        .add-btn {
          width: 100%; padding: 16px; border-radius: 16px; border: none;
          color: white; font-family: 'Syne', sans-serif; font-size: 15px; font-weight: 700;
          cursor: pointer; transition: opacity 0.15s ease;
        }
        .add-btn:active { opacity: 0.85; }

        /* ── Detail Sheet ── */
        .detail-sheet { max-height: 80vh; }
        .detail-header { display: flex; align-items: center; gap: 14px; margin-bottom: 20px; }
        .detail-emoji { font-size: 44px; }
        .detail-name { font-family: 'Syne', sans-serif; font-size: 20px; font-weight: 800; }

        .heatmap { display: flex; flex-direction: column; gap: 4px; margin-bottom: 20px; }
        .heatmap-row { display: flex; gap: 4px; }
        .heatmap-cell {
          width: 32px; height: 32px; border-radius: 8px;
          background: var(--surface2); border: 1px solid var(--border);
          transition: all 0.2s ease; flex-shrink: 0;
        }
        .heatmap-cell.on { border-color: transparent; }
        .heatmap-cell.today-cell { border-color: rgba(255,255,255,0.3); }

        .stats-row { display: flex; gap: 10px; margin-bottom: 20px; }
        .stat-box {
          flex: 1; background: var(--surface2); border-radius: 14px;
          padding: 14px; text-align: center; border: 1px solid var(--border);
        }
        .stat-num { font-family: 'Syne', sans-serif; font-size: 26px; font-weight: 800; }
        .stat-lbl { font-size: 11px; color: var(--muted); margin-top: 2px; }

        .delete-btn {
          width: 100%; padding: 14px; border-radius: 14px;
          background: rgba(244,63,94,0.1); border: 1px solid rgba(244,63,94,0.25);
          color: #f43f5e; font-family: 'DM Sans', sans-serif; font-size: 14px; font-weight: 500;
          cursor: pointer; transition: all 0.15s ease;
        }
        .delete-btn:active { background: rgba(244,63,94,0.2); }

        .scroll-area { overflow-y: auto; padding-bottom: 140px; }

        .empty-state {
          text-align: center; padding: 40px 20px;
          color: var(--muted); font-size: 14px;
        }
        .empty-icon { font-size: 40px; margin-bottom: 10px; }
      `}</style>

      <div className="app">
        <div className="header">
          <div className="header-date">{todayLabel}</div>
          <div className="header-title">My Habits</div>
          <div className="header-sub">
            {stats.completed_today || 0} of {stats.total_habits || 0} done today
          </div>
        </div>

        {/* ── Progress Banner ── */}
        <div className="progress-banner">
          <div className="progress-ring">
            <RingProgress pct={stats.completion_rate_today || 0} size={72} stroke={6} color="#8b5cf6" />
            <div className="progress-ring-label">{stats.completion_rate_today || 0}%</div>
          </div>
          <div className="progress-info">
            <div className="progress-pct">{stats.completed_today || 0}/{stats.total_habits || 0}</div>
            <div className="progress-lbl">Habits completed</div>
            {stats.best_streak > 0 && (
              <div className="progress-streak">🔥 Best streak: {stats.best_streak} days</div>
            )}
          </div>
        </div>

        {/* ── Tabs ── */}
        <div className="tabs">
          <button className={`tab ${activeTab === "today" ? "active" : ""}`} onClick={() => setActiveTab("today")}>Today</button>
          <button className={`tab ${activeTab === "all" ? "active" : ""}`} onClick={() => setActiveTab("all")}>All Habits</button>
          <button className={`tab ${activeTab === "stats" ? "active" : ""}`} onClick={() => setActiveTab("stats")}>Stats</button>
        </div>

        <div className="scroll-area">
          {activeTab === "today" && (
            <>
              {pendingHabits.length > 0 && (
                <>
                  <div className="section-label">Remaining · {pendingHabits.length}</div>
                  {pendingHabits.map(h => (
                    <HabitCard key={h.id} habit={h} onToggle={handleToggle} onDelete={handleDelete} onSelect={setSelectedHabit} />
                  ))}
                </>
              )}
              {completedHabits.length > 0 && (
                <>
                  <div className="section-label" style={{ marginTop: 16 }}>Done · {completedHabits.length}</div>
                  {completedHabits.map(h => (
                    <HabitCard key={h.id} habit={h} onToggle={handleToggle} onDelete={handleDelete} onSelect={setSelectedHabit} />
                  ))}
                </>
              )}
              {habits.length === 0 && (
                <div className="empty-state">
                  <div className="empty-icon">✨</div>
                  <div>No habits yet.</div>
                  <div>Tap + to create your first one!</div>
                </div>
              )}
            </>
          )}

          {activeTab === "all" && habits.map(h => (
            <HabitCard key={h.id} habit={h} onToggle={handleToggle} onDelete={handleDelete} onSelect={setSelectedHabit} />
          ))}

          {activeTab === "stats" && (
            <>
              <div className="stats-grid">
                {[
                  { num: stats.total_habits || 0, lbl: "Total Habits", color: "#8b5cf6" },
                  { num: stats.best_streak || 0, lbl: "Best Streak 🔥", color: "#f97316" },
                  { num: stats.completed_today || 0, lbl: "Done Today", color: "#10b981" },
                  { num: `${stats.completion_rate_today || 0}%`, lbl: "Today's Rate", color: "#06b6d4" },
                ].map(({ num, lbl, color }) => (
                  <div className="stat-card" key={lbl}>
                    <div className="stat-card-num" style={{ color }}>{num}</div>
                    <div className="stat-card-lbl">{lbl}</div>
                  </div>
                ))}
              </div>
              <div className="section-label">Habit Streaks</div>
              {habits.sort((a,b) => b.streak - a.streak).map(h => (
                <HabitCard key={h.id} habit={h} onToggle={handleToggle} onDelete={handleDelete} onSelect={setSelectedHabit} />
              ))}
            </>
          )}
        </div>

        {/* ── FAB ── */}
        <button className="fab" onClick={() => setShowAdd(true)}>+</button>

        {/* ── Nav ── */}
        <nav className="nav">
          {[
            { id: "today", icon: "☀️", label: "Today" },
            { id: "all", icon: "📋", label: "Habits" },
            { id: "stats", icon: "📊", label: "Stats" },
          ].map(({ id, icon, label }) => (
            <button key={id} className={`nav-btn ${activeTab === id ? "active" : ""}`} onClick={() => setActiveTab(id)}>
              <span className="nav-icon">{icon}</span>
              {label}
            </button>
          ))}
        </nav>

        {/* ── Sheets ── */}
        {showAdd && <AddHabitSheet onClose={() => setShowAdd(false)} onAdd={handleAdd} />}
        {selectedHabit && (
          <DetailSheet
            habit={{ ...selectedHabit, streak: calcStreak(selectedHabit.id) }}
            onClose={() => setSelectedHabit(null)}
            onDelete={(id) => { handleDelete(id); refresh(); }}
          />
        )}
      </div>
    </>
  );
}