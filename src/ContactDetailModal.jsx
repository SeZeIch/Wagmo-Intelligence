import React, { useState } from 'react';
import { T, S, tierColor } from './theme';
import { inferTitleLevel } from './scoring';
import { getMessageAngle, generateEmailVariants, getTestPlan, EMAIL_OUTCOME_FIELDS } from './messaging';

export default function ContactDetailModal({ contact, onClose, onDebrief }) {
  const [activeTab, setActiveTab] = useState("overview");
  const angle = getMessageAngle(contact);
  const emails = generateEmailVariants(contact, angle);
  const testPlan = getTestPlan(angle);

  const overlay = {
    position: "fixed", inset: 0, background: "rgba(0,0,0,0.7)",
    backdropFilter: "blur(8px)", display: "flex", alignItems: "center",
    justifyContent: "center", zIndex: 1000,
  };
  const modal = {
    background: T.surface, border: `1px solid ${T.border}`, borderRadius: 20,
    width: 720, maxHeight: "92vh", overflow: "auto",
    boxShadow: "0 24px 80px rgba(0,0,0,0.5)",
  };

  const tabBtn = (key, label) => ({
    padding: "8px 16px", borderRadius: 8, border: "none", cursor: "pointer",
    fontSize: 12, fontWeight: 600,
    background: activeTab === key ? T.accent : "transparent",
    color: activeTab === key ? "#fff" : T.textMuted,
  });

  const EmailCard = ({ variant, label }) => (
    <div style={{ ...S.card, marginBottom: 12 }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 12 }}>
        <span style={{ fontSize: 13, fontWeight: 700, color: T.accent }}>{label}</span>
        <span style={S.badge(T.accent)}>{variant.label}</span>
      </div>
      <div style={{ padding: "8px 12px", borderRadius: 8, background: T.surface2, marginBottom: 8 }}>
        <span style={{ fontSize: 11, color: T.textMuted }}>Subject: </span>
        <span style={{ fontSize: 13, fontWeight: 600 }}>{variant.subject}</span>
      </div>
      <div style={{ fontSize: 12, color: T.text, lineHeight: 1.6, whiteSpace: "pre-line", padding: "8px 12px", borderRadius: 8, background: `${T.bg}80` }}>
        {variant.body}
      </div>
    </div>
  );

  return (
    <div style={overlay} onClick={onClose}>
      <div style={modal} onClick={e => e.stopPropagation()}>
        {/* Header */}
        <div style={{ background: T.gradient, padding: "20px 28px", borderRadius: "20px 20px 0 0", display: "flex", justifyContent: "space-between", alignItems: "center" }}>
          <div>
            <div style={{ fontSize: 20, fontWeight: 800 }}>{contact.company || contact.contact_id}</div>
            <div style={{ fontSize: 13, opacity: 0.8 }}>{contact.title || "—"} • {contact.contact_id}</div>
          </div>
          <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
            <div style={{
              width: 56, height: 56, borderRadius: 14, background: `${tierColor(contact.score)}25`,
              display: "flex", alignItems: "center", justifyContent: "center",
              fontSize: 22, fontWeight: 800, color: tierColor(contact.score),
              border: `2px solid ${tierColor(contact.score)}`,
            }}>
              {contact.score}
            </div>
          </div>
        </div>

        {/* Tabs */}
        <div style={{ padding: "12px 28px 0", display: "flex", gap: 4, background: T.surface, borderBottom: `1px solid ${T.border}` }}>
          {[["overview", "Overview"], ["emails", "Email Variants"], ["testplan", "Test Plan"]].map(([k, l]) => (
            <button key={k} onClick={() => setActiveTab(k)} style={tabBtn(k, l)}>{l}</button>
          ))}
        </div>

        <div style={{ padding: "20px 28px 28px" }}>
          {/* OVERVIEW TAB */}
          {activeTab === "overview" && (
            <>
              {/* Score explanation */}
              <div style={{ ...S.card, marginBottom: 16 }}>
                <div style={{ fontSize: 13, fontWeight: 700, color: T.textMuted, marginBottom: 12 }}>WHY THIS SCORE</div>
                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8 }}>
                  {[
                    { l: "Lead Source", v: contact.lead_source || "—", q: /referral|broker|partner/i.test(contact.lead_source || "") ? "high" : "mid" },
                    { l: "Seniority", v: inferTitleLevel(contact.title), q: /C-Suite|VP/.test(inferTitleLevel(contact.title)) ? "high" : "mid" },
                    { l: "Industry", v: contact.industry || "—", q: /health|insur|medical/i.test(contact.industry || "") ? "high" : "mid" },
                    { l: "Company Size", v: contact.company_size ? parseInt(contact.company_size).toLocaleString() + " emp" : "—", q: (parseInt(contact.company_size) || 0) >= 5000 ? "high" : "mid" },
                    { l: "Stage", v: contact.stage || "New", q: /open opp|meeting set/i.test(contact.stage || "") ? "high" : "low" },
                    { l: "Activities", v: contact.total_activities || "0", q: (parseInt(contact.total_activities) || 0) > 10 ? "high" : "low" },
                  ].map(s => (
                    <div key={s.l} style={{ display: "flex", justifyContent: "space-between", padding: "8px 12px", borderRadius: 8, background: T.surface2 }}>
                      <span style={{ fontSize: 12, color: T.textMuted }}>{s.l}</span>
                      <span style={{ fontSize: 12, fontWeight: 700, color: s.q === "high" ? T.success : s.q === "mid" ? T.text : T.textMuted }}>{s.v}</span>
                    </div>
                  ))}
                </div>
              </div>

              {/* Message angle */}
              <div style={{ ...S.card, marginBottom: 16, borderLeft: `4px solid ${angle.color}` }}>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 8 }}>
                  <div style={{ fontSize: 13, fontWeight: 700, color: T.textMuted }}>RECOMMENDED MESSAGE ANGLE</div>
                  <span style={S.badge(angle.color)}>{angle.angle}</span>
                </div>
                <div style={{ fontSize: 13, color: T.text, lineHeight: 1.6, marginBottom: 12 }}>{angle.strategy}</div>
                <div style={{ padding: 12, borderRadius: 10, background: `${T.accent}08`, border: `1px solid ${T.accent}20` }}>
                  <div style={{ fontSize: 11, fontWeight: 700, color: T.accent, marginBottom: 4 }}>CONVERSION HYPOTHESIS</div>
                  <div style={{ fontSize: 12, color: T.text, lineHeight: 1.5, fontStyle: "italic" }}>{angle.hypothesis}</div>
                </div>
              </div>

              {/* Success metric */}
              <div style={{ ...S.card }}>
                <div style={{ fontSize: 13, fontWeight: 700, color: T.textMuted, marginBottom: 8 }}>SUCCESS METRIC</div>
                <div style={{ fontSize: 13, color: T.text }}>{angle.metric}</div>
              </div>

              <div style={{ display: "flex", gap: 12, marginTop: 16 }}>
                <button onClick={() => setActiveTab("emails")} style={{ ...S.btn("primary"), flex: 1 }}>View Email Variants →</button>
                <button onClick={() => { onDebrief?.(contact); onClose(); }} style={{ ...S.btn("default"), flex: 1 }}>Submit Debrief</button>
              </div>
            </>
          )}

          {/* EMAIL VARIANTS TAB */}
          {activeTab === "emails" && (
            <>
              <div style={{ marginBottom: 16 }}>
                <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 4 }}>
                  <span style={{ fontSize: 16, fontWeight: 800 }}>Email Variants</span>
                  <span style={S.badge(angle.color)}>{angle.angle}</span>
                </div>
                <div style={{ fontSize: 12, color: T.textMuted }}>Two outreach options — pick the one that fits this contact best.</div>
              </div>
              <EmailCard variant={emails.variantA} label="Variant A — Value-Focused" />
              <EmailCard variant={emails.variantB} label="Variant B — Friction-Reduction" />

              {/* Outcome tracking */}
              <div style={{ ...S.card, marginTop: 8 }}>
                <div style={{ fontSize: 13, fontWeight: 700, color: T.textMuted, marginBottom: 12 }}>OUTREACH OUTCOME TRACKING</div>
                <div style={{ fontSize: 12, color: T.textMuted, marginBottom: 12 }}>Track email outcomes to close the feedback loop. (In production, these sync from your email platform automatically.)</div>
                <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
                  {EMAIL_OUTCOME_FIELDS.map(f => (
                    <div key={f.key} style={{ padding: "8px 14px", borderRadius: 8, background: T.surface2, border: `1px solid ${T.border}`, display: "flex", alignItems: "center", gap: 6 }}>
                      <span>{f.icon}</span>
                      <span style={{ fontSize: 12, fontWeight: 600 }}>{f.label}</span>
                    </div>
                  ))}
                </div>
              </div>
            </>
          )}

          {/* TEST PLAN TAB */}
          {activeTab === "testplan" && (
            <>
              <div style={{ marginBottom: 16 }}>
                <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 4 }}>
                  <span style={{ fontSize: 16, fontWeight: 800 }}>Test Plan</span>
                  <span style={S.badge(angle.color)}>{angle.angle}</span>
                </div>
                <div style={{ fontSize: 12, color: T.textMuted }}>Structured experiment for this message angle.</div>
              </div>

              {[
                { label: "AUDIENCE", value: testPlan.audience, color: T.accent },
                { label: "CHANNEL", value: testPlan.channel, color: T.accent2 },
                { label: "HYPOTHESIS", value: testPlan.hypothesis, color: T.success },
                { label: "SUCCESS METRICS", value: testPlan.metric, color: T.warning },
                { label: "STOP / CONTINUE RULE", value: testPlan.stopRule, color: T.danger },
              ].map((item, i) => (
                <div key={i} style={{ ...S.card, marginBottom: 10, borderLeft: `4px solid ${item.color}` }}>
                  <div style={{ fontSize: 11, fontWeight: 700, color: item.color, marginBottom: 4 }}>{item.label}</div>
                  <div style={{ fontSize: 13, color: T.text, lineHeight: 1.5 }}>{item.value}</div>
                </div>
              ))}
            </>
          )}
        </div>
      </div>
    </div>
  );
}
