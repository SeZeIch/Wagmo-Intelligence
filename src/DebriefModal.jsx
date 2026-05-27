import React, { useState } from 'react';
import { T, S } from './theme';

export default function DebriefModal({ contact, onClose, onSubmit }) {
  const [rant, setRant] = useState({ budget: null, authority: null, need: null, timing: null });
  const [extended, setExtended] = useState(false);
  const [duration, setDuration] = useState(30);
  const [seniority, setSeniority] = useState("");
  const [clarity, setClarity] = useState("");
  const [signals, setSignals] = useState({ pricing: false, implementation: false, roi: false });
  const [confidence, setConfidence] = useState(3);
  const [notes, setNotes] = useState("");
  const [submitted, setSubmitted] = useState(false);
  const [analyzing, setAnalyzing] = useState(false);
  const [result, setResult] = useState(null);

  const rantCount = Object.values(rant).filter(v => v === "yes").length;
  const rantTotal = Object.values(rant).filter(v => v !== null).length;

  const overlay = {
    position: "fixed", inset: 0, background: "rgba(0,0,0,0.7)",
    backdropFilter: "blur(8px)", display: "flex", alignItems: "center",
    justifyContent: "center", zIndex: 1000,
  };
  const modal = {
    background: T.surface, border: `1px solid ${T.border}`, borderRadius: 20,
    width: 520, maxHeight: "90vh", overflow: "auto",
    boxShadow: "0 24px 80px rgba(0,0,0,0.5)",
  };

  const handleSubmit = () => {
    setAnalyzing(true);
    setTimeout(() => {
      const rantScore = rantCount;
      let level = "NOT QUALIFIED", levelColor = T.danger;
      if (rantScore === 4) { level = "FULLY QUALIFIED"; levelColor = T.success; }
      else if (rantScore === 3) { level = "MOSTLY QUALIFIED"; levelColor = T.accent2; }
      else if (rantScore === 2) { level = "PARTIALLY QUALIFIED"; levelColor = T.warning; }

      const gaps = [];
      if (rant.budget !== "yes") gaps.push("Budget not confirmed");
      if (rant.authority !== "yes") gaps.push("Decision-maker not identified");
      if (rant.need !== "yes") gaps.push("Problem not clearly articulated");
      if (rant.timing !== "yes") gaps.push("No specific timeline established");

      const nextSteps = [];
      if (rant.timing !== "yes") nextSteps.push("Schedule follow-up in 4-6 weeks to revisit timeline");
      if (rant.authority !== "yes") nextSteps.push("Request intro to budget holder or decision-maker");
      if (rant.need !== "yes") nextSteps.push("Send case study to help clarify problem fit");
      if (rant.budget !== "yes") nextSteps.push("Share ROI calculator to build budget case");
      if (rantScore >= 3) nextSteps.push("Move to AE handoff for demo scheduling");

      setResult({ level, levelColor, rantScore, gaps, nextSteps });
      setAnalyzing(false);
      setSubmitted(true);

      onSubmit?.({
        contactId: contact.contact_id,
        company: contact.company,
        rant, duration, seniority, clarity, signals, confidence, notes,
        rantScore, level, date: new Date().toISOString(),
      });
    }, 1800);
  };

  const RadioGroup = ({ label, value, onChange, num }) => (
    <div style={{ marginBottom: 20 }}>
      <div style={{ fontSize: 14, fontWeight: 600, marginBottom: 8, display: "flex", alignItems: "center", gap: 8 }}>
        <span style={{
          background: `${T.accent}30`, color: T.accent, width: 24, height: 24,
          borderRadius: 6, display: "inline-flex", alignItems: "center",
          justifyContent: "center", fontSize: 12, fontWeight: 800,
        }}>
          {num}
        </span>
        {label}
      </div>
      <div style={{ display: "flex", gap: 8 }}>
        {["yes", "no", "unknown"].map(opt => (
          <button
            key={opt}
            onClick={() => onChange(opt)}
            style={{
              flex: 1, padding: "10px 0", borderRadius: 10,
              border: `2px solid ${value === opt ? (opt === "yes" ? T.success : opt === "no" ? T.danger : T.warning) : T.border}`,
              background: value === opt ? `${opt === "yes" ? T.success : opt === "no" ? T.danger : T.warning}15` : "transparent",
              color: value === opt ? (opt === "yes" ? T.success : opt === "no" ? T.danger : T.warning) : T.textMuted,
              fontSize: 13, fontWeight: 700, cursor: "pointer", textTransform: "capitalize",
              transition: "all 0.2s",
            }}
          >
            {opt === "yes" ? "✓ Yes" : opt === "no" ? "✗ No" : "? Unknown"}
          </button>
        ))}
      </div>
    </div>
  );

  // ─── RESULT VIEW ──────────────────────────────────────────────────────────
  if (submitted && result) {
    return (
      <div style={overlay} onClick={onClose}>
        <div style={modal} onClick={e => e.stopPropagation()}>
          <div style={{ padding: 28 }}>
            <div style={{ textAlign: "center", marginBottom: 24 }}>
              <div style={{ fontSize: 40, marginBottom: 8 }}>
                {result.rantScore >= 3 ? "✅" : result.rantScore >= 2 ? "⚠️" : "❌"}
              </div>
              <div style={{ fontSize: 22, fontWeight: 800, marginBottom: 4 }}>Qualification Assessment</div>
              <div style={{
                display: "inline-block", padding: "6px 20px", borderRadius: 20,
                background: `${result.levelColor}20`, color: result.levelColor,
                fontSize: 14, fontWeight: 800,
              }}>
                {result.level}
              </div>
            </div>

            <div style={{ ...S.card, marginBottom: 16 }}>
              <div style={{ fontSize: 13, fontWeight: 700, color: T.textMuted, marginBottom: 12 }}>
                RANT SIGNALS: {result.rantScore}/4
              </div>
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8 }}>
                {[["Budget", rant.budget], ["Authority", rant.authority], ["Need", rant.need], ["Timing", rant.timing]].map(([l, v]) => (
                  <div key={l} style={{
                    display: "flex", alignItems: "center", gap: 8,
                    padding: "8px 12px", borderRadius: 8,
                    background: v === "yes" ? `${T.success}15` : `${T.danger}15`,
                  }}>
                    <span style={{ color: v === "yes" ? T.success : T.danger, fontWeight: 800 }}>
                      {v === "yes" ? "✓" : "✗"}
                    </span>
                    <span style={{ fontSize: 13, fontWeight: 600 }}>{l}</span>
                  </div>
                ))}
              </div>
            </div>

            {result.gaps.length > 0 && (
              <div style={{ ...S.card, marginBottom: 16 }}>
                <div style={{ fontSize: 13, fontWeight: 700, color: T.warning, marginBottom: 8 }}>GAPS TO ADDRESS</div>
                {result.gaps.map((g, i) => (
                  <div key={i} style={{ fontSize: 13, color: T.textMuted, padding: "4px 0" }}>→ {g}</div>
                ))}
              </div>
            )}

            <div style={{ ...S.card, marginBottom: 20 }}>
              <div style={{ fontSize: 13, fontWeight: 700, color: T.accent2, marginBottom: 8 }}>RECOMMENDED NEXT STEPS</div>
              {result.nextSteps.slice(0, 3).map((s, i) => (
                <div key={i} style={{ fontSize: 13, color: T.text, padding: "6px 0" }}>
                  <span style={{ color: T.accent2, fontWeight: 800 }}>{i + 1}.</span> {s}
                </div>
              ))}
            </div>

            <button onClick={onClose} style={{ ...S.btn("primary"), width: "100%" }}>Done</button>
          </div>
        </div>
      </div>
    );
  }

  // ─── ANALYZING VIEW ───────────────────────────────────────────────────────
  if (analyzing) {
    return (
      <div style={overlay}>
        <div style={{ ...modal, padding: 60, textAlign: "center" }}>
          <div style={{ fontSize: 40, marginBottom: 16 }}>⚡</div>
          <div style={{ fontSize: 18, fontWeight: 700, marginBottom: 8 }}>Analyzing with Claude AI...</div>
          <div style={{ fontSize: 13, color: T.textMuted }}>Generating qualification assessment and next steps</div>
        </div>
      </div>
    );
  }

  // ─── INPUT FORM ───────────────────────────────────────────────────────────
  return (
    <div style={overlay} onClick={onClose}>
      <div style={modal} onClick={e => e.stopPropagation()}>
        {/* Header */}
        <div style={{ background: T.gradient, padding: "20px 28px", borderRadius: "20px 20px 0 0" }}>
          <div style={{ fontSize: 11, fontWeight: 700, textTransform: "uppercase", letterSpacing: "0.1em", opacity: 0.8, marginBottom: 4 }}>
            📞 Meeting Debrief
          </div>
          <div style={{ fontSize: 18, fontWeight: 800 }}>{contact?.company || "Contact"}</div>
          <div style={{ fontSize: 13, opacity: 0.8 }}>{contact?.title} • {contact?.contact_id}</div>
        </div>

        {/* Form */}
        <div style={{ padding: "24px 28px" }}>
          <div style={{
            fontSize: 12, fontWeight: 700, textTransform: "uppercase",
            letterSpacing: "0.1em", color: T.accent, marginBottom: 16,
            display: "flex", alignItems: "center", gap: 8,
          }}>
            <span style={{ width: 20, height: 3, borderRadius: 2, background: T.accent }} />
            Quick Qualification Check
            <span style={{ marginLeft: "auto", color: T.textMuted, fontSize: 11 }}>{rantTotal}/4 answered</span>
          </div>

          <RadioGroup label="Do they have BUDGET?" value={rant.budget} onChange={v => setRant(p => ({ ...p, budget: v }))} num="1" />
          <RadioGroup label="Are they the DECISION-MAKER?" value={rant.authority} onChange={v => setRant(p => ({ ...p, authority: v }))} num="2" />
          <RadioGroup label="Do they have a CLEAR PROBLEM?" value={rant.need} onChange={v => setRant(p => ({ ...p, need: v }))} num="3" />
          <RadioGroup label="Is there a SPECIFIC TIMELINE?" value={rant.timing} onChange={v => setRant(p => ({ ...p, timing: v }))} num="4" />

          {/* Expandable optional section */}
          <button
            onClick={() => setExtended(!extended)}
            style={{
              width: "100%", padding: "12px 16px", borderRadius: 10,
              border: `1px solid ${T.border}`,
              background: extended ? `${T.accent}10` : "transparent",
              color: T.textMuted, fontSize: 13, fontWeight: 600,
              cursor: "pointer", marginBottom: 16,
              display: "flex", justifyContent: "space-between",
            }}
          >
            <span>Optional Context (improves model accuracy)</span>
            <span style={{ transform: extended ? "rotate(180deg)" : "rotate(0deg)", transition: "transform 0.2s" }}>▼</span>
          </button>

          {extended && (
            <div style={{ marginBottom: 16, padding: 16, borderRadius: 12, background: T.surface2, border: `1px solid ${T.border}` }}>
              <div style={{ marginBottom: 16 }}>
                <label style={{ fontSize: 12, fontWeight: 600, color: T.textMuted, display: "block", marginBottom: 6 }}>
                  Meeting Duration: {duration} min
                </label>
                <input type="range" min={5} max={120} value={duration} onChange={e => setDuration(+e.target.value)} style={{ width: "100%", accentColor: T.accent }} />
              </div>
              <div style={{ marginBottom: 16 }}>
                <label style={{ fontSize: 12, fontWeight: 600, color: T.textMuted, display: "block", marginBottom: 6 }}>Highest Seniority</label>
                <select value={seniority} onChange={e => setSeniority(e.target.value)} style={S.select}>
                  <option value="">Select...</option>
                  <option>C-Suite</option><option>VP</option><option>Director</option><option>Manager</option><option>IC</option>
                </select>
              </div>
              <div style={{ marginBottom: 16 }}>
                <label style={{ fontSize: 12, fontWeight: 600, color: T.textMuted, display: "block", marginBottom: 6 }}>Problem Clarity</label>
                <div style={{ display: "flex", gap: 8 }}>
                  {["Clear", "Vague", "Not Discussed"].map(o => (
                    <button key={o} onClick={() => setClarity(o)} style={{
                      flex: 1, padding: "8px", borderRadius: 8,
                      border: `1px solid ${clarity === o ? T.accent : T.border}`,
                      background: clarity === o ? `${T.accent}20` : "transparent",
                      color: clarity === o ? T.accent : T.textMuted,
                      fontSize: 12, fontWeight: 600, cursor: "pointer",
                    }}>
                      {o}
                    </button>
                  ))}
                </div>
              </div>
              <div style={{ marginBottom: 16 }}>
                <label style={{ fontSize: 12, fontWeight: 600, color: T.textMuted, display: "block", marginBottom: 6 }}>Buying Signals</label>
                {["pricing", "implementation", "roi"].map(s => (
                  <label key={s} style={{ display: "flex", alignItems: "center", gap: 8, padding: "4px 0", fontSize: 13, cursor: "pointer" }}>
                    <input type="checkbox" checked={signals[s]} onChange={() => setSignals(p => ({ ...p, [s]: !p[s] }))} style={{ accentColor: T.accent }} />
                    Asked about {s.charAt(0).toUpperCase() + s.slice(1)}?
                  </label>
                ))}
              </div>
              <div>
                <label style={{ fontSize: 12, fontWeight: 600, color: T.textMuted, display: "block", marginBottom: 6 }}>
                  Confidence: {confidence}/5
                </label>
                <input type="range" min={1} max={5} value={confidence} onChange={e => setConfidence(+e.target.value)} style={{ width: "100%", accentColor: T.accent }} />
              </div>
            </div>
          )}

          {/* Submit */}
          <div style={{ display: "flex", gap: 12 }}>
            <button
              onClick={handleSubmit}
              disabled={rantTotal < 4}
              style={{ ...S.btn("primary"), flex: 1, opacity: rantTotal < 4 ? 0.5 : 1 }}
            >
              Submit Debrief
            </button>
            <button onClick={onClose} style={S.btn("default")}>Skip</button>
          </div>
        </div>
      </div>
    </div>
  );
}
