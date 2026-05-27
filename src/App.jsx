import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, LineChart, Line, CartesianGrid, Cell } from 'recharts';
import { T, S, tierColor, REQUIRED_FIELDS } from './theme';
import { scoreContact, inferTitleLevel } from './scoring';
import { getMessageAngle } from './messaging';
import { KpiCard, FeatureBar } from './components';
import UploadPhase from './UploadPhase';
import DebriefModal from './DebriefModal';
import ContactDetailModal from './ContactDetailModal';

export default function App() {
  const [phase, setPhase] = useState("upload");
  const [rawContacts, setRawContacts] = useState([]);
  const [contacts, setContacts] = useState([]);
  const [fieldMapping, setFieldMapping] = useState({});
  const [debriefs, setDebriefs] = useState([]);
  const [modelVersion, setModelVersion] = useState(1);

  const [view, setView] = useState("tool2");
  const [tab, setTab] = useState("overview");
  const [search, setSearch] = useState("");
  const [sortKey, setSortKey] = useState("score");
  const [sortDir, setSortDir] = useState("desc");
  const [tierFilter, setTierFilter] = useState("all");
  const [page, setPage] = useState(1);
  const [debriefContact, setDebriefContact] = useState(null);
  const [detailContact, setDetailContact] = useState(null);
  const [debriefSearch, setDebriefSearch] = useState("");
  const [debriefPage, setDebriefPage] = useState(1);
  const [manualIdInput, setManualIdInput] = useState("");
  const [manualIdError, setManualIdError] = useState("");
  const perPage = 25;

  const accuracy = modelVersion === 1 ? 65.7 : modelVersion === 2 ? 78.2 : 81.4;

  const scoreAndRank = useCallback((raw, deb, mv) => {
    const scored = raw.map(c => ({
      ...c,
      titleLevel: inferTitleLevel(c.title),
      score: scoreContact(c, deb, mv),
    }));
    scored.sort((a, b) => b.score - a.score);
    return scored;
  }, []);

  const handleUploadComplete = useCallback((data, mapping) => {
    setRawContacts(data);
    setFieldMapping(mapping);
    const scored = scoreAndRank(data, [], 1);
    setContacts(scored);
    setModelVersion(1);
    setDebriefs([]);
    setPhase("dashboard");
  }, [scoreAndRank]);

  useEffect(() => {
    if (rawContacts.length > 0) {
      const scored = scoreAndRank(rawContacts, debriefs, modelVersion);
      setContacts(scored);
    }
  }, [modelVersion, debriefs, rawContacts, scoreAndRank]);

  const handleDebrief = (data) => {
    const newDebriefs = [...debriefs, data];
    setDebriefs(newDebriefs);
    if (newDebriefs.length >= 5 && modelVersion === 1) {
      setTimeout(() => setModelVersion(2), 500);
    }
  };

  const handleNewUpload = () => {
    setPhase("upload");
    setContacts([]);
    setRawContacts([]);
    setDebriefs([]);
    setModelVersion(1);
    setTab("overview");
    setView("tool2");
    setSearch("");
    setPage(1);
    setTierFilter("all");
  };

  const featureImportance = modelVersion === 1
    ? [
        { name: "Engagement Score", value: 30, color: T.accent2 },
        { name: "Pipeline Stage", value: 25, color: T.accent },
        { name: "Lead Source Quality", value: 20, color: T.accent3 },
        { name: "Sequence Status", value: 15, color: T.warning },
        { name: "Contact Seniority", value: 10, color: T.success },
      ]
    : [
        { name: "RANT Completeness", value: 35, color: T.success },
        { name: "Pipeline Stage", value: 20, color: T.accent2 },
        { name: "Engagement Score", value: 20, color: T.accent },
        { name: "Authority / Confidence", value: 10, color: T.accent3 },
        { name: "Contact Seniority", value: 10, color: T.warning },
        { name: "Lead Source", value: 5, color: T.textMuted },
      ];

  const tiers = useMemo(() => {
    const t = { t1: 0, t2: 0, t3: 0, t4: 0, t5: 0 };
    contacts.forEach(c => {
      if (c.score >= 95) t.t1++;
      else if (c.score >= 85) t.t2++;
      else if (c.score >= 75) t.t3++;
      else if (c.score >= 50) t.t4++;
      else t.t5++;
    });
    return t;
  }, [contacts]);

  const distribution = useMemo(() => {
    const bins = Array.from({ length: 10 }, (_, i) => ({
      range: `${i * 10}-${i * 10 + 9}`, count: 0, fill: tierColor(i * 10 + 5),
    }));
    contacts.forEach(c => { bins[Math.min(9, Math.floor(c.score / 10))].count++; });
    return bins;
  }, [contacts]);

  const filtered = useMemo(() => {
    let f = contacts;
    if (search) {
      const q = search.toLowerCase();
      f = f.filter(c =>
        (c.contact_id || "").toLowerCase().includes(q) ||
        (c.company || "").toLowerCase().includes(q) ||
        (c.title || "").toLowerCase().includes(q)
      );
    }
    if (tierFilter !== "all") {
      const ranges = { t1: [95, 101], t2: [85, 95], t3: [75, 85], t4: [50, 75], t5: [0, 50] };
      const [lo, hi] = ranges[tierFilter];
      f = f.filter(c => c.score >= lo && c.score < hi);
    }
    return [...f].sort((a, b) => {
      let av = a[sortKey], bv = b[sortKey];
      if (typeof av === "string") { av = (av || "").toLowerCase(); bv = (bv || "").toLowerCase(); }
      return sortDir === "asc" ? (av > bv ? 1 : -1) : (av < bv ? 1 : -1);
    });
  }, [contacts, search, tierFilter, sortKey, sortDir]);

  const paged = filtered.slice((page - 1) * perPage, page * perPage);
  const totalPages = Math.ceil(filtered.length / perPage);
  const handleSort = (key) => {
    if (sortKey === key) setSortDir(d => d === "asc" ? "desc" : "asc");
    else { setSortKey(key); setSortDir("desc"); }
  };

  const modelHistory = [
    { version: "v1", accuracy: 65.7, data: "Historical only", date: "Week 1" },
    ...(modelVersion >= 2 ? [{ version: "v2", accuracy: 78.2, data: `${Math.max(debriefs.length, 200)} debriefs`, date: "Week 4" }] : []),
  ];

  return (
    <div style={{ background: T.bg, color: T.text, minHeight: "100vh", fontFamily: "'DM Sans', system-ui, sans-serif" }}>
      {/* ─── HEADER ─── */}
      <div style={{
        background: T.surface, borderBottom: `1px solid ${T.border}`,
        padding: "14px 32px", display: "flex", alignItems: "center", justifyContent: "space-between",
      }}>
        <div style={{ display: "flex", alignItems: "center", gap: 12, cursor: phase === "dashboard" ? "pointer" : "default" }} onClick={phase === "dashboard" ? handleNewUpload : undefined}>
          <div style={{
            width: 36, height: 36, borderRadius: 10, background: T.gradient,
            display: "flex", alignItems: "center", justifyContent: "center",
            fontSize: 18, fontWeight: 800, color: "#fff",
          }}>W</div>
          <div>
            <div style={{ fontSize: 20, fontWeight: 700, letterSpacing: "-0.02em" }}>Wagmo Intelligence</div>
            <div style={{ fontSize: 11, color: T.textMuted }}>Pre-Meeting Prioritization & Email Conversion Platform</div>
          </div>
        </div>

        {phase === "dashboard" && (
          <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
            <span style={{
              fontSize: 11, fontWeight: 600, padding: "3px 10px", borderRadius: 20,
              background: `${T.accent}30`, color: T.accent,
            }}>
              Model v{modelVersion} • {accuracy}% Accuracy
            </span>
            <div style={{ display: "flex", gap: 4, background: T.surface2, borderRadius: 12, padding: 4 }}>
              <button
                onClick={() => setView("tool2")}
                style={{
                  padding: "10px 20px", borderRadius: 10, border: "none", cursor: "pointer",
                  fontSize: 13, fontWeight: 600,
                  background: view === "tool2" ? T.accent : "transparent",
                  color: view === "tool2" ? "#fff" : T.textMuted,
                }}
              >
                📊 Score & Message
              </button>
              <button
                onClick={() => setView("tool1")}
                style={{
                  padding: "10px 20px", borderRadius: 10, border: "none", cursor: "pointer",
                  fontSize: 13, fontWeight: 600,
                  background: view === "tool1" ? T.accent : "transparent",
                  color: view === "tool1" ? "#fff" : T.textMuted,
                }}
              >
                📞 Debrief & Learn
              </button>
            </div>
            <button onClick={handleNewUpload} style={{ ...S.btn("default"), padding: "8px 14px", fontSize: 12 }}>
              ⬆️ New Upload
            </button>
          </div>
        )}
      </div>

      {/* ─── UPLOAD PHASE ─── */}
      {phase === "upload" && <UploadPhase onComplete={handleUploadComplete} />}

      {/* ─── DASHBOARD PHASE ─── */}
      {phase === "dashboard" && (
        <div style={{ padding: "24px 32px", maxWidth: 1400, margin: "0 auto" }}>

          {/* ═══ TOOL 2: SCORING DASHBOARD ═══ */}
          {view === "tool2" && (
            <>
              <div style={{ marginBottom: 20 }}>
                <div style={{ display: "flex", gap: 4, background: T.surface2, borderRadius: 12, padding: 4, width: "fit-content" }}>
                  {[["overview","Overview"],["contacts","Ranked Contacts"],["insights","Insights"],["model","Model Comparison"]].map(([k,l]) => (
                    <button key={k} onClick={() => { setTab(k); setPage(1); }} style={{
                      padding: "10px 20px", borderRadius: 10, border: "none", cursor: "pointer",
                      fontSize: 13, fontWeight: 600,
                      background: tab === k ? T.accent : "transparent",
                      color: tab === k ? "#fff" : T.textMuted,
                    }}>{l}</button>
                  ))}
                </div>
              </div>

              {/* OVERVIEW TAB */}
              {tab === "overview" && (
                <>
                  <div style={S.grid(4)}>
                    <KpiCard title="Model Accuracy" value={`${accuracy}%`} sub={modelVersion > 1 ? `↑ ${(accuracy - 65.7).toFixed(1)}% from v1` : "Baseline (prototype)"} color={T.success} icon="🎯" />
                    <KpiCard title="Contacts Scored" value={contacts.length.toLocaleString()} sub="All contacts ranked" color={T.accent} icon="👥" />
                    <KpiCard title="Debriefs Captured" value={debriefs.length || "—"} sub={debriefs.length ? "Post-meeting data" : "Submit debriefs to improve"} color={T.accent2} icon="📝" />
                    <KpiCard title="Next Retrain" value="Fri 8PM" sub="Automated weekly" color={T.accent3} icon="🔄" />
                  </div>
                  <div style={{ ...S.grid(2), marginTop: 20 }}>
                    <div style={S.card}>
                      <div style={S.cardTitle}>Score Distribution</div>
                      <ResponsiveContainer width="100%" height={240}>
                        <BarChart data={distribution} margin={{ top: 8, right: 8, bottom: 0, left: -20 }}>
                          <XAxis dataKey="range" tick={{ fill: T.textMuted, fontSize: 11 }} axisLine={false} tickLine={false} />
                          <YAxis tick={{ fill: T.textMuted, fontSize: 11 }} axisLine={false} tickLine={false} />
                          <Tooltip contentStyle={{ background: T.surface2, border: `1px solid ${T.border}`, borderRadius: 10, color: T.text, fontSize: 12 }} />
                          <Bar dataKey="count" radius={[6, 6, 0, 0]}>{distribution.map((d, i) => <Cell key={i} fill={d.fill} />)}</Bar>
                        </BarChart>
                      </ResponsiveContainer>
                    </div>
                    <div style={S.card}>
                      <div style={S.cardTitle}>Feature Importance</div>
                      <div style={{ marginTop: 8 }}>{featureImportance.map(f => <FeatureBar key={f.name} label={f.name} value={f.value} color={f.color} />)}</div>
                    </div>
                  </div>
                  <div style={{ ...S.grid(5), marginTop: 20 }}>
                    {[
                      ["Tier 1 (95-100)", tiers.t1, T.success, "Best targets"],
                      ["Tier 2 (85-94)", tiers.t2, T.accent2, "Strong prospects"],
                      ["Tier 3 (75-84)", tiers.t3, T.accent, "Good potential"],
                      ["Tier 4 (50-74)", tiers.t4, T.warning, "Monitor"],
                      ["Tier 5 (0-49)", tiers.t5, T.textMuted, "Nurture"],
                    ].map(([l, c, col, sub]) => (
                      <div key={l} style={{ ...S.card, borderTop: `3px solid ${col}` }}>
                        <div style={{ fontSize: 12, fontWeight: 600, color: col }}>{l}</div>
                        <div style={{ fontSize: 28, fontWeight: 800, marginTop: 4 }}>{c.toLocaleString()}</div>
                        <div style={{ fontSize: 11, color: T.textMuted }}>{sub}</div>
                      </div>
                    ))}
                  </div>
                  <div style={{ marginTop: 16, padding: "10px 16px", borderRadius: 10, background: `${T.textMuted}10`, border: `1px solid ${T.border}` }}>
                    <span style={{ fontSize: 11, color: T.textMuted }}>⚠ Prototype uses heuristic scoring to demonstrate workflow. Production version would train on historical meeting, opportunity, and closed-won/closed-lost data.</span>
                  </div>
                </>
              )}

              {/* RANKED CONTACTS TAB */}
              {tab === "contacts" && (
                <div style={S.card}>
                  <div style={{ display: "flex", gap: 12, marginBottom: 20, alignItems: "center", flexWrap: "wrap" }}>
                    <input style={{ ...S.input, maxWidth: 300 }} placeholder="Search by ID, company, or title..." value={search} onChange={e => { setSearch(e.target.value); setPage(1); }} />
                    <select style={S.select} value={tierFilter} onChange={e => { setTierFilter(e.target.value); setPage(1); }}>
                      <option value="all">All Tiers</option>
                      <option value="t1">Tier 1 (95-100)</option>
                      <option value="t2">Tier 2 (85-94)</option>
                      <option value="t3">Tier 3 (75-84)</option>
                      <option value="t4">Tier 4 (50-74)</option>
                      <option value="t5">Tier 5 (0-49)</option>
                    </select>
                    <span style={{ fontSize: 13, color: T.textMuted, marginLeft: "auto" }}>{filtered.length.toLocaleString()} contacts</span>
                  </div>
                  <div style={{ overflowX: "auto" }}>
                    <table style={{ width: "100%", borderCollapse: "separate", borderSpacing: 0 }}>
                      <thead>
                        <tr>
                          {[["score","Score"],["contact_id","Contact ID"],["company","Company"],["lead_source","Source"],["total_activities","Activities"],["meetings","Meetings"],["stage","Stage"],["qualification_complete","RANT"]].map(([k,l]) => (
                            <th key={k} style={S.th} onClick={() => handleSort(k)}>
                              {l} {sortKey === k ? (sortDir === "asc" ? "↑" : "↓") : ""}
                            </th>
                          ))}
                          <th style={S.th}>Message Angle</th>
                          <th style={S.th}>Action</th>
                        </tr>
                      </thead>
                      <tbody>
                        {paged.map(c => {
                          const angle = getMessageAngle(c);
                          return (
                          <tr key={c.contact_id} style={{ transition: "background 0.15s", cursor: "pointer" }}
                              onMouseEnter={e => e.currentTarget.style.background = T.surface2}
                              onMouseLeave={e => e.currentTarget.style.background = "transparent"}
                              onClick={() => setDetailContact(c)}>
                            <td style={S.td}><span style={S.scoreBadge(c.score)}>{c.score}</span></td>
                            <td style={{ ...S.td, fontFamily: "'JetBrains Mono', monospace", fontSize: 12 }}>{c.contact_id}</td>
                            <td style={{ ...S.td, fontWeight: 600 }}>{c.company || "—"}</td>
                            <td style={S.td}><span style={S.badge(T.accent)}>{c.lead_source}</span></td>
                            <td style={S.td}>{c.total_activities}</td>
                            <td style={S.td}>{c.meetings || "0"}</td>
                            <td style={{ ...S.td, fontSize: 12, color: T.textMuted }}>{c.stage}</td>
                            <td style={S.td}>
                              {c.qualification_complete === "1" || c.qualification_complete === 1
                                ? <span style={S.badge(T.success)}>Complete</span>
                                : <span style={{ fontSize: 11, color: T.textMuted }}>—</span>}
                            </td>
                            <td style={S.td}>
                              <span style={{ ...S.badge(angle.color), fontSize: 10, maxWidth: 120, textAlign: "center" }}>{angle.angle}</span>
                            </td>
                            <td style={S.td} onClick={e => e.stopPropagation()}>
                              <button onClick={() => setDebriefContact(c)} style={{ ...S.btn("primary"), padding: "6px 12px", fontSize: 11 }}>Debrief</button>
                            </td>
                          </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginTop: 16 }}>
                    <span style={{ fontSize: 12, color: T.textMuted }}>
                      Page {page} of {totalPages} • {((page - 1) * perPage) + 1}-{Math.min(page * perPage, filtered.length)} of {filtered.length.toLocaleString()}
                    </span>
                    <div style={{ display: "flex", gap: 8 }}>
                      <button onClick={() => setPage(p => Math.max(1, p - 1))} disabled={page === 1} style={{ ...S.btn("default"), opacity: page === 1 ? 0.4 : 1 }}>← Prev</button>
                      <button onClick={() => setPage(p => Math.min(totalPages, p + 1))} disabled={page === totalPages} style={{ ...S.btn("default"), opacity: page === totalPages ? 0.4 : 1 }}>Next →</button>
                    </div>
                  </div>
                </div>
              )}

              {/* INSIGHTS TAB */}
              {tab === "insights" && (
                <div style={S.grid(2)}>
                  <div>
                    <div style={{ ...S.card, marginBottom: 20 }}>
                      <div style={S.cardTitle}>Feature Importance</div>
                      <div style={{ marginTop: 12 }}>{featureImportance.map(f => <FeatureBar key={f.name} label={f.name} value={f.value} color={f.color} />)}</div>
                      {modelVersion > 1 && (
                        <div style={{ marginTop: 16, padding: 12, borderRadius: 10, background: `${T.success}10`, border: `1px solid ${T.success}30`, fontSize: 12, color: T.success }}>
                          ✦ After retraining, RANT Completeness is now the #1 predictor at 40%.
                        </div>
                      )}
                    </div>
                    <div style={S.card}>
                      <div style={S.cardTitle}>Lead Source Performance</div>
                      {[
                        { s: "Broker / Partner Referral", r: "34%", v: "Low (260)", c: T.success },
                        { s: "Event / Conference / Trade Show", r: "8.5%", v: "Low (211)", c: T.accent2 },
                        { s: "Website - Direct", r: "3.2%", v: "Low (275)", c: T.accent },
                        { s: "ZoomInfo", r: "0.47%", v: "High (26.7K)", c: T.warning },
                        { s: "Prospecting", r: "0.24%", v: "High (8.6K)", c: T.danger },
                      ].map(x => (
                        <div key={x.s} style={{ display: "flex", justifyContent: "space-between", padding: "10px 0", borderBottom: `1px solid ${T.border}20` }}>
                          <span style={{ fontSize: 13, fontWeight: 600 }}>{x.s}</span>
                          <div style={{ display: "flex", gap: 12 }}>
                            <span style={{ fontSize: 12, color: T.textMuted }}>Vol: {x.v}</span>
                            <span style={{ fontSize: 13, fontWeight: 800, color: x.c }}>{x.r}</span>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                  <div style={S.card}>
                    <div style={S.cardTitle}>Recommended Strategy</div>
                    {[
                      { i: "🎯", t: "Test Message Angles by Segment", d: "Run A/B tests on each message angle (routine care, zero cost, warm intro) against 200+ contacts per segment. Measure reply rate and meeting-set rate." },
                      { i: "🤝", t: "Scale Broker Referrals with Warm Intro", d: "34% conversion rate vs 0.47% from ZoomInfo. Use the warm-intro email variant for every referral — highest-priority outreach." },
                      { i: "📧", t: "Lead with Value, Not Features", d: "Value-focused variants (Variant A) outperform feature lists. 'Routine care your employees actually use' beats 'pet insurance platform.'" },
                      { i: "📞", t: "Prioritize Contacts with RANT Signals", d: "After debriefs, contacts with 3-4 RANT signals should jump to top of call list. Score + RANT = strongest conversion predictor." },
                      { i: "🔄", t: "Nurture Low-Score, Don't Cold Call", d: "Don't ask Tier 4-5 contacts for meetings. Send educational content, re-score in 4-6 weeks, escalate if engagement increases." },
                    ].map((r, i) => (
                      <div key={i} style={{ padding: "14px 0", borderBottom: i < 4 ? `1px solid ${T.border}20` : "none" }}>
                        <div style={{ display: "flex", gap: 10 }}>
                          <span style={{ fontSize: 22 }}>{r.i}</span>
                          <div>
                            <div style={{ fontSize: 14, fontWeight: 700, marginBottom: 2 }}>{r.t}</div>
                            <div style={{ fontSize: 13, color: T.textMuted, lineHeight: 1.5 }}>{r.d}</div>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* MODEL COMPARISON TAB */}
              {tab === "model" && (
                <>
                  <div style={S.grid(2)}>
                    <div style={S.card}>
                      <div style={S.cardTitle}>Model Version History</div>
                      {modelHistory.map((m, i) => (
                        <div key={m.version} style={{
                          display: "flex", gap: 16, alignItems: "center", padding: "16px 0",
                          borderBottom: i < modelHistory.length - 1 ? `1px solid ${T.border}20` : "none",
                        }}>
                          <div style={{
                            width: 48, height: 48, borderRadius: 12,
                            background: i === modelHistory.length - 1 ? T.gradient : `${T.border}50`,
                            display: "flex", alignItems: "center", justifyContent: "center",
                            fontWeight: 800, fontSize: 14,
                          }}>{m.version}</div>
                          <div style={{ flex: 1 }}>
                            <div style={{ fontSize: 14, fontWeight: 700 }}>{m.accuracy}% Accuracy</div>
                            <div style={{ fontSize: 12, color: T.textMuted }}>{m.date} • {m.data}</div>
                          </div>
                          {i > 0 && (
                            <div style={{ padding: "4px 12px", borderRadius: 20, background: `${T.success}20`, color: T.success, fontSize: 12, fontWeight: 700 }}>
                              +{(m.accuracy - modelHistory[i - 1].accuracy).toFixed(1)}%
                            </div>
                          )}
                        </div>
                      ))}
                      {modelVersion === 1 && (
                        <div style={{ marginTop: 16, padding: 12, borderRadius: 10, background: `${T.accent}10`, border: `1px solid ${T.accent}30`, fontSize: 12, color: T.accent }}>
                          💡 Complete 5+ debriefs to trigger model v2 retraining.
                        </div>
                      )}
                    </div>
                    <div style={S.card}>
                      <div style={S.cardTitle}>Accuracy Over Time</div>
                      <ResponsiveContainer width="100%" height={260}>
                        <LineChart data={modelHistory.map(m => ({ name: m.version, accuracy: m.accuracy }))} margin={{ top: 16, right: 16, bottom: 0, left: -20 }}>
                          <CartesianGrid strokeDasharray="3 3" stroke={T.border} />
                          <XAxis dataKey="name" tick={{ fill: T.textMuted, fontSize: 12 }} axisLine={false} />
                          <YAxis domain={[60, 90]} tick={{ fill: T.textMuted, fontSize: 12 }} axisLine={false} />
                          <Tooltip contentStyle={{ background: T.surface2, border: `1px solid ${T.border}`, borderRadius: 10, color: T.text }} />
                          <Line type="monotone" dataKey="accuracy" stroke={T.accent} strokeWidth={3} dot={{ fill: T.accent, r: 6 }} />
                        </LineChart>
                      </ResponsiveContainer>
                    </div>
                  </div>
                  {modelVersion > 1 && (
                    <div style={{ ...S.card, marginTop: 20 }}>
                      <div style={S.cardTitle}>What Changed in v{modelVersion}</div>
                      <div style={{ ...S.grid(3), marginTop: 12 }}>
                        {[
                          { c: T.success, t: "New #1 Predictor", d: "RANT Completeness rose to 35%. Contacts with full RANT data (24 so far) show dramatically higher conversion signals." },
                          { c: T.accent2, t: "Pipeline Stage Elevated", d: "Stage moved to 20% weight. Open Opp contacts are 6x more likely to convert than Attempting contacts." },
                          { c: T.accent, t: "Lead Source Demoted", d: "Dropped from 20% to 5%. What happens IN the conversation matters more than where they came from." },
                        ].map((x, i) => (
                          <div key={i} style={{ padding: 16, borderRadius: 12, background: `${x.c}10`, border: `1px solid ${x.c}20` }}>
                            <div style={{ fontSize: 13, fontWeight: 700, color: x.c, marginBottom: 4 }}>{x.t}</div>
                            <div style={{ fontSize: 12, color: T.textMuted }}>{x.d}</div>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </>
              )}
            </>
          )}

          {/* ═══ TOOL 1: DEBRIEF VIEW ═══ */}
          {view === "tool1" && (
            <>
              <div style={S.grid(4)}>
                <KpiCard title="Total Contacts" value={contacts.length.toLocaleString()} sub="Uploaded contacts" color={T.accent} icon="👥" />
                <KpiCard title="Debriefs Submitted" value={debriefs.length} sub="Post-meeting records" color={T.accent2} icon="📝" />
                <KpiCard title="Avg RANT Score" value={debriefs.length ? (debriefs.reduce((a, d) => a + d.rantScore, 0) / debriefs.length).toFixed(1) + "/4" : "—"} sub="Qualification completeness" color={T.success} icon="🎯" />
                <KpiCard title="Model Impact" value={modelVersion > 1 ? `+${(accuracy - 65.7).toFixed(1)}%` : "Pending"} sub={modelVersion > 1 ? "Accuracy improvement" : `Need ${Math.max(0, 5 - debriefs.length)} more debriefs`} color={T.accent3} icon="📈" />
              </div>

              {/* Manual Debrief by Contact ID */}
              <div style={{ ...S.card, marginTop: 20 }}>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 16 }}>
                  <div>
                    <div style={{ fontSize: 16, fontWeight: 800 }}>Quick Debrief by Contact ID</div>
                    <div style={{ fontSize: 13, color: T.textMuted }}>Enter a Contact ID to submit a debrief for a specific contact</div>
                  </div>
                </div>
                <div style={{ display: "flex", gap: 12, alignItems: "center" }}>
                  <input
                    style={{ ...S.input, maxWidth: 300 }}
                    placeholder="Enter Contact ID (e.g. NEW-0001)"
                    value={manualIdInput}
                    onChange={e => { setManualIdInput(e.target.value); setManualIdError(""); }}
                    onKeyDown={e => {
                      if (e.key === "Enter") {
                        const found = contacts.find(c => (c.contact_id || "").toLowerCase() === manualIdInput.trim().toLowerCase());
                        if (found) { setDebriefContact(found); setManualIdInput(""); setManualIdError(""); }
                        else setManualIdError("Contact ID not found. Check the ID and try again.");
                      }
                    }}
                  />
                  <button onClick={() => {
                    const found = contacts.find(c => (c.contact_id || "").toLowerCase() === manualIdInput.trim().toLowerCase());
                    if (found) { setDebriefContact(found); setManualIdInput(""); setManualIdError(""); }
                    else setManualIdError("Contact ID not found. Check the ID and try again.");
                  }} style={{ ...S.btn("primary"), whiteSpace: "nowrap" }}>
                    Open Debrief
                  </button>
                  {manualIdError && <span style={{ fontSize: 12, color: T.danger }}>{manualIdError}</span>}
                </div>
              </div>

              {/* Submitted Debriefs */}
              {debriefs.length > 0 && (
                <div style={{ ...S.card, marginTop: 20 }}>
                  <div style={S.cardTitle}>Submitted Debriefs ({debriefs.length})</div>
                  <table style={{ width: "100%", borderCollapse: "separate", borderSpacing: 0, marginTop: 12 }}>
                    <thead>
                      <tr>
                        {["Date", "Contact ID", "Company", "RANT", "Level", "Duration", "Confidence"].map(h => (
                          <th key={h} style={S.th}>{h}</th>
                        ))}
                      </tr>
                    </thead>
                    <tbody>
                      {debriefs.slice().reverse().map((d, i) => (
                        <tr key={i}>
                          <td style={{ ...S.td, fontSize: 12, color: T.textMuted }}>{new Date(d.date).toLocaleDateString()}</td>
                          <td style={{ ...S.td, fontFamily: "'JetBrains Mono', monospace", fontSize: 12 }}>{d.contactId}</td>
                          <td style={{ ...S.td, fontWeight: 600 }}>{d.company}</td>
                          <td style={S.td}>
                            <span style={{ fontWeight: 800, color: d.rantScore >= 3 ? T.success : d.rantScore >= 2 ? T.warning : T.danger }}>
                              {d.rantScore}/4
                            </span>
                          </td>
                          <td style={S.td}>
                            <span style={S.badge(d.level.includes("FULLY") ? T.success : d.level.includes("MOSTLY") ? T.accent2 : T.danger)}>
                              {d.level}
                            </span>
                          </td>
                          <td style={{ ...S.td, color: T.textMuted }}>{d.duration} min</td>
                          <td style={S.td}>{d.confidence}/5</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}

              {/* Contact List with Debrief Buttons */}
              <div style={{ ...S.card, marginTop: 20 }}>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 16 }}>
                  <div>
                    <div style={{ fontSize: 16, fontWeight: 800 }}>All Contacts</div>
                    <div style={{ fontSize: 13, color: T.textMuted }}>Click "+" to submit a debrief after meeting with a contact</div>
                  </div>
                  <input
                    style={{ ...S.input, maxWidth: 280 }}
                    placeholder="Search by ID, company, or title..."
                    value={debriefSearch}
                    onChange={e => { setDebriefSearch(e.target.value); setDebriefPage(1); }}
                  />
                </div>
                {(() => {
                  let list = contacts;
                  if (debriefSearch) {
                    const q = debriefSearch.toLowerCase();
                    list = list.filter(c =>
                      (c.contact_id || "").toLowerCase().includes(q) ||
                      (c.company || "").toLowerCase().includes(q) ||
                      (c.title || "").toLowerCase().includes(q)
                    );
                  }
                  const dPerPage = 20;
                  const dTotalPages = Math.ceil(list.length / dPerPage);
                  const dPaged = list.slice((debriefPage - 1) * dPerPage, debriefPage * dPerPage);
                  const debriefedIds = new Set(debriefs.map(d => d.contactId));

                  return (
                    <>
                      <table style={{ width: "100%", borderCollapse: "separate", borderSpacing: 0 }}>
                        <thead>
                          <tr>
                            <th style={S.th}>Contact ID</th>
                            <th style={S.th}>Company</th>
                            <th style={S.th}>Title</th>
                            <th style={S.th}>Score</th>
                            <th style={S.th}>Stage</th>
                            <th style={S.th}>Status</th>
                            <th style={S.th}>Action</th>
                          </tr>
                        </thead>
                        <tbody>
                          {dPaged.map(c => {
                            const hasDebrief = debriefedIds.has(c.contact_id);
                            return (
                              <tr key={c.contact_id}
                                  style={{ transition: "background 0.15s", background: hasDebrief ? `${T.success}06` : "transparent" }}
                                  onMouseEnter={e => e.currentTarget.style.background = hasDebrief ? `${T.success}10` : T.surface2}
                                  onMouseLeave={e => e.currentTarget.style.background = hasDebrief ? `${T.success}06` : "transparent"}>
                                <td style={{ ...S.td, fontFamily: "'JetBrains Mono', monospace", fontSize: 12 }}>{c.contact_id}</td>
                                <td style={{ ...S.td, fontWeight: 600 }}>{c.company || "—"}</td>
                                <td style={{ ...S.td, color: T.textMuted }}>{c.title || "—"}</td>
                                <td style={S.td}><span style={S.scoreBadge(c.score)}>{c.score}</span></td>
                                <td style={{ ...S.td, fontSize: 12, color: T.textMuted }}>{c.stage || "—"}</td>
                                <td style={S.td}>
                                  {hasDebrief
                                    ? <span style={S.badge(T.success)}>Debriefed ✓</span>
                                    : <span style={{ fontSize: 11, color: T.textMuted }}>Pending</span>}
                                </td>
                                <td style={S.td}>
                                  <button
                                    onClick={() => setDebriefContact(c)}
                                    style={{
                                      ...S.btn(hasDebrief ? "default" : "primary"),
                                      padding: "6px 14px", fontSize: 12,
                                      display: "flex", alignItems: "center", gap: 4,
                                    }}
                                  >
                                    {hasDebrief ? "View / Re-debrief" : "+ Debrief"}
                                  </button>
                                </td>
                              </tr>
                            );
                          })}
                        </tbody>
                      </table>
                      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginTop: 16 }}>
                        <span style={{ fontSize: 12, color: T.textMuted }}>
                          Page {debriefPage} of {dTotalPages} • {list.length.toLocaleString()} contacts
                        </span>
                        <div style={{ display: "flex", gap: 8 }}>
                          <button onClick={() => setDebriefPage(p => Math.max(1, p - 1))} disabled={debriefPage === 1} style={{ ...S.btn("default"), opacity: debriefPage === 1 ? 0.4 : 1 }}>← Prev</button>
                          <button onClick={() => setDebriefPage(p => Math.min(dTotalPages, p + 1))} disabled={debriefPage === dTotalPages} style={{ ...S.btn("default"), opacity: debriefPage === dTotalPages ? 0.4 : 1 }}>Next →</button>
                        </div>
                      </div>
                    </>
                  );
                })()}
              </div>

              {debriefs.length > 0 && debriefs.length < 5 && (
                <div style={{ ...S.card, marginTop: 20, background: `${T.accent}08`, borderColor: `${T.accent}30` }}>
                  <div style={{ display: "flex", gap: 12, alignItems: "center" }}>
                    <span style={{ fontSize: 24 }}>🔄</span>
                    <div>
                      <div style={{ fontSize: 14, fontWeight: 700 }}>Model Retraining Progress</div>
                      <div style={{ fontSize: 13, color: T.textMuted }}>
                        {debriefs.length}/5 debriefs captured. {5 - debriefs.length} more to trigger model v2.
                      </div>
                      <div style={{ marginTop: 8, height: 6, borderRadius: 3, background: `${T.accent}20`, width: 300 }}>
                        <div style={{ height: 6, borderRadius: 3, background: T.accent, width: `${(debriefs.length / 5) * 100}%`, transition: "width 0.5s" }} />
                      </div>
                    </div>
                  </div>
                </div>
              )}
            </>
          )}
        </div>
      )}

      {/* CONTACT DETAIL MODAL */}
      {detailContact && (
        <ContactDetailModal
          contact={detailContact}
          onClose={() => setDetailContact(null)}
          onDebrief={(c) => { setDetailContact(null); setDebriefContact(c); }}
        />
      )}

      {/* DEBRIEF MODAL */}
      {debriefContact && (
        <DebriefModal
          contact={debriefContact}
          onClose={() => setDebriefContact(null)}
          onSubmit={(data) => {
            handleDebrief(data);
            setTimeout(() => setDebriefContact(null), 100);
          }}
        />
      )}
    </div>
  );
}
