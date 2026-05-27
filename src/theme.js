// ─── COLOR THEME ────────────────────────────────────────────────────────────
export const T = {
  bg: "#0B0F1A",
  surface: "#131825",
  surface2: "#1A2035",
  border: "#252D44",
  accent: "#6C5CE7",
  accent2: "#00CEC9",
  accent3: "#FD79A8",
  text: "#E8ECF4",
  textMuted: "#8892A8",
  success: "#00B894",
  warning: "#FDCB6E",
  danger: "#E17055",
  gradient: "linear-gradient(135deg, #6C5CE7 0%, #00CEC9 100%)",
};

export const tierColor = (s) =>
  s >= 95 ? "#00B894" : s >= 85 ? "#00CEC9" : s >= 75 ? "#6C5CE7" : s >= 50 ? "#FDCB6E" : "#636E72";

// ─── SHARED STYLE HELPERS ───────────────────────────────────────────────────
export const S = {
  card: {
    background: T.surface,
    border: `1px solid ${T.border}`,
    borderRadius: 16,
    padding: 24,
  },
  cardTitle: {
    fontSize: 13,
    fontWeight: 600,
    color: T.textMuted,
    textTransform: "uppercase",
    letterSpacing: "0.06em",
    marginBottom: 8,
  },
  btn: (v) => ({
    padding: "10px 20px",
    borderRadius: 10,
    border: "none",
    cursor: "pointer",
    fontSize: 13,
    fontWeight: 700,
    transition: "all 0.2s",
    ...(v === "primary"
      ? { background: T.accent, color: "#fff" }
      : v === "success"
      ? { background: T.success, color: "#fff" }
      : v === "danger"
      ? { background: T.danger, color: "#fff" }
      : { background: T.surface2, color: T.textMuted, border: `1px solid ${T.border}` }),
  }),
  input: {
    background: T.surface2,
    border: `1px solid ${T.border}`,
    borderRadius: 10,
    padding: "10px 16px",
    color: T.text,
    fontSize: 13,
    outline: "none",
    width: "100%",
  },
  select: {
    background: T.surface2,
    border: `1px solid ${T.border}`,
    borderRadius: 10,
    padding: "10px 16px",
    color: T.text,
    fontSize: 13,
    outline: "none",
    cursor: "pointer",
  },
  th: {
    textAlign: "left",
    padding: "12px 16px",
    fontSize: 11,
    fontWeight: 700,
    textTransform: "uppercase",
    letterSpacing: "0.08em",
    color: T.textMuted,
    borderBottom: `1px solid ${T.border}`,
    cursor: "pointer",
    userSelect: "none",
  },
  td: {
    padding: "12px 16px",
    fontSize: 13,
    borderBottom: `1px solid ${T.border}20`,
  },
  grid: (c) => ({
    display: "grid",
    gridTemplateColumns: `repeat(${c}, 1fr)`,
    gap: 20,
  }),
  badge: (color) => ({
    display: "inline-flex",
    alignItems: "center",
    justifyContent: "center",
    padding: "3px 10px",
    borderRadius: 8,
    fontSize: 11,
    fontWeight: 700,
    background: `${color}20`,
    color,
  }),
  scoreBadge: (sc) => ({
    display: "inline-flex",
    alignItems: "center",
    justifyContent: "center",
    width: 52,
    height: 28,
    borderRadius: 8,
    fontSize: 13,
    fontWeight: 800,
    background: `${tierColor(sc)}20`,
    color: tierColor(sc),
  }),
};

// ─── FIELD DEFINITIONS ──────────────────────────────────────────────────────
// "core" = what a raw prospecting list would have (BDR-level)
// "enrichment" = what historical/CRM data would include
export const REQUIRED_FIELDS = [
  { key: "contact_id", label: "Contact / Lead ID", desc: "Unique identifier for each contact", required: true, group: "core" },
  { key: "company", label: "Company Name", desc: "Organization name", required: false, group: "core" },
  { key: "title", label: "Job Title", desc: "Contact's role (e.g. VP of Benefits)", required: false, group: "core" },
  { key: "lead_source", label: "Lead Source", desc: "Where the lead came from (ZoomInfo, Referral, etc.)", required: true, group: "core" },
  { key: "industry", label: "Industry", desc: "Company's industry vertical", required: false, group: "core" },
  { key: "company_size", label: "Company Size", desc: "Number of employees", required: false, group: "core" },
  { key: "stage", label: "Pipeline Stage", desc: "Current stage (Attempting, Meeting Set, Open Opp, etc.)", required: false, group: "enrichment" },
  { key: "owner", label: "Owner / Rep", desc: "Assigned sales rep", required: false, group: "enrichment" },
  { key: "total_activities", label: "Total Activities", desc: "Count of all interactions (calls, emails, etc.)", required: false, group: "enrichment" },
  { key: "calls", label: "Calls", desc: "Number of call activities", required: false, group: "enrichment" },
  { key: "emails_outbound", label: "Outbound Emails", desc: "Number of outbound emails sent", required: false, group: "enrichment" },
  { key: "emails_inbound", label: "Inbound Emails", desc: "Number of inbound emails received", required: false, group: "enrichment" },
  { key: "meetings", label: "Meetings", desc: "Number of meeting activities", required: false, group: "enrichment" },
  { key: "meetings_complete", label: "Meetings Complete", desc: "Number of completed meetings", required: false, group: "enrichment" },
  { key: "linkedin", label: "LinkedIn Touches", desc: "LinkedIn messages or connection requests", required: false, group: "enrichment" },
  { key: "actively_sequenced", label: "Actively Sequenced", desc: "Currently in an outreach sequence (0/1)", required: false, group: "enrichment" },
  { key: "resourcing", label: "Resourcing (RANT)", desc: "Budget/resourcing confirmed", required: false, group: "enrichment" },
  { key: "authority", label: "Authority (RANT)", desc: "Decision-maker level identified", required: false, group: "enrichment" },
  { key: "need", label: "Need (RANT)", desc: "Problem or initiative identified", required: false, group: "enrichment" },
  { key: "timing", label: "Timing (RANT)", desc: "Timeline or launch date", required: false, group: "enrichment" },
  { key: "qualification_complete", label: "Qualification Complete", desc: "All RANT fields captured (0/1)", required: false, group: "enrichment" },
];
