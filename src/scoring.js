// ─── TITLE LEVEL INFERENCE ──────────────────────────────────────────────────
export function inferTitleLevel(title) {
  if (!title) return "Unknown";
  const t = title.toLowerCase();
  if (/\b(ceo|coo|cfo|cto|cmo|chro|chief|c-suite|csuite|cpo)\b/.test(t)) return "C-Suite";
  if (/\b(vp|vice president|svp|evp|head of)\b/.test(t)) return "VP";
  if (/\b(director|dir)\b/.test(t)) return "Director";
  if (/\b(manager|mgr|lead|supervisor)\b/.test(t)) return "Manager";
  if (/\b(partner|business partner)\b/.test(t)) return "Manager";
  return "Coordinator";
}

// ─── SCORING ALGORITHM ─────────────────────────────────────────────────────
export function scoreContact(c, debriefs, modelVersion) {
  // Lead Source scoring
  const src = (c.lead_source || "").toLowerCase();
  const sourceScore =
    src.includes("partner") || src.includes("referral") || src.includes("broker") ? 95 :
    src.includes("event") || src.includes("conference") || src.includes("trade show") ? 75 :
    src.includes("website") || src.includes("inbound") || src.includes("direct") ? 65 :
    src.includes("zoom") ? 55 :
    src.includes("demand") || src.includes("incendium") ? 50 :
    src.includes("linkedin") ? 45 :
    35; // Prospecting / cold outbound

  // Engagement scoring - weighted by activity quality
  const totalActs = parseInt(c.total_activities) || 0;
  const calls = parseInt(c.calls) || 0;
  const emailsOut = parseInt(c.emails_outbound) || 0;
  const emailsIn = parseInt(c.emails_inbound) || 0;
  const meetings = parseInt(c.meetings) || 0;
  const meetingsComplete = parseInt(c.meetings_complete) || 0;
  const linkedin = parseInt(c.linkedin) || 0;
  const hasActivityData = totalActs > 0 || calls > 0 || emailsOut > 0 || meetings > 0;

  const engScore = hasActivityData ? Math.min(100,
    meetingsComplete * 25 +
    meetings * 15 +
    emailsIn * 8 +
    calls * 3 +
    linkedin * 2 +
    emailsOut * 0.5
  ) : 0;

  // Seniority scoring
  const tl = inferTitleLevel(c.title);
  const senScore =
    tl === "C-Suite" ? 100 :
    tl === "VP" ? 85 :
    tl === "Director" ? 65 :
    tl === "Manager" ? 40 :
    tl === "Unknown" ? 30 :
    20;

  // Industry scoring
  const ind = (c.industry || "").toLowerCase();
  const indScore =
    /health|medical|hospital|pharma|biotech/.test(ind) ? 90 :
    /insurance|insur/.test(ind) ? 85 :
    /financial|banking|credit/.test(ind) ? 70 :
    /education|edu/.test(ind) ? 60 :
    /retail|food|hospitality/.test(ind) ? 50 :
    /tech|software|telecom/.test(ind) ? 45 :
    40;

  // Company size scoring (larger = more eligible employees = more revenue)
  const size = parseInt(c.company_size) || 0;
  const sizeScore =
    size >= 10000 ? 95 :
    size >= 5000 ? 85 :
    size >= 2000 ? 70 :
    size >= 500 ? 55 :
    size >= 100 ? 40 :
    size > 0 ? 25 :
    30; // unknown size gets neutral score

  // Stage scoring - further in pipeline = better
  const stage = (c.stage || "").toLowerCase();
  const stageScore =
    stage.includes("open opp") ? 95 :
    stage.includes("meeting set") ? 75 :
    stage.includes("targeted") ? 30 :
    stage.includes("attempting") ? 15 :
    10;

  const hasStageData = stage.length > 0;

  // Sequence status
  const seqBonus = (c.actively_sequenced === "1" || c.actively_sequenced === 1) ? 10 : 0;

  // v1: Adapt weights based on what data is available
  if (modelVersion <= 1) {
    if (hasActivityData) {
      // Full data: use engagement-heavy weights
      return Math.round(
        Math.min(100, Math.max(1,
          engScore * 0.30 +
          stageScore * 0.20 +
          sourceScore * 0.20 +
          senScore * 0.10 +
          indScore * 0.10 +
          sizeScore * 0.05 +
          seqBonus * 0.05
        )) * 10
      ) / 10;
    } else {
      // Raw prospecting list: score on profile signals only
      return Math.round(
        Math.min(100, Math.max(1,
          sourceScore * 0.30 +
          senScore * 0.25 +
          indScore * 0.25 +
          sizeScore * 0.20
        )) * 10
      ) / 10;
    }
  }

  // v2+: Incorporate RANT qualification data
  // Check if this contact has RANT data (from file or from debrief)
  const debrief = debriefs.find(d => d.contactId === c.contact_id);

  // RANT from the dataset itself
  const hasResourcing = c.resourcing && c.resourcing !== "" && c.resourcing !== "0";
  const hasAuthority = c.authority && c.authority !== "" && c.authority !== "0";
  const hasNeed = c.need && c.need !== "" && c.need !== "0";
  const hasTiming = c.timing && c.timing !== "" && c.timing !== "0";
  const dataRantScore = (hasResourcing ? 1 : 0) + (hasAuthority ? 1 : 0) + (hasNeed ? 1 : 0) + (hasTiming ? 1 : 0);

  let rantBoost, confBoost;

  if (debrief) {
    // Debrief submitted through the modal
    rantBoost = (debrief.rantScore / 4) * 100;
    confBoost = ((debrief.confidence || 3) / 5) * 100;
  } else if (dataRantScore > 0) {
    // RANT data from the uploaded dataset
    rantBoost = (dataRantScore / 4) * 100;
    // Authority level affects confidence
    const auth = (c.authority || "").toLowerCase();
    confBoost = auth.includes("decision") ? 90 : auth.includes("champion") ? 75 : auth.includes("influencer") ? 55 : 35;
  } else {
    // No RANT data - estimate from other signals
    rantBoost = engScore * 0.4 + stageScore * 0.3;
    confBoost = engScore * 0.5;
  }

  return Math.round(
    Math.min(100, Math.max(1,
      rantBoost * 0.35 +
      stageScore * 0.20 +
      engScore * 0.20 +
      confBoost * 0.10 +
      senScore * 0.10 +
      sourceScore * 0.05
    )) * 10
  ) / 10;
}

// ─── SAMPLE DATA GENERATOR (fallback) ──────────────────────────────────────
export function generateSampleContacts(count = 9958) {
  const rand = (() => { let s = 42; return () => { s = (s * 16807) % 2147483647; return (s - 1) / 2147483646; }; })();
  const SRC = ["Zoominfo", "Prospecting", "Partner Referral", "Website - Direct", "Event", "Broker Referral", "LinkedIn", "Demand Inc"];
  const STG = ["Attempting", "Attempting", "Attempting", "Attempting", "Meeting Set", "Open Opp"]; // weighted
  const TTL = ["VP of Benefits", "Director of HR", "Benefits Manager", "CHRO", "HR Coordinator", "Head of People", "Total Rewards Director", "CEO", "COO", "CFO"];
  const CMP = ["Acme Health", "Beta Corp", "Gamma Inc", "Delta LLC", "Epsilon Co", "Zeta Group", "Eta Medical", "Theta Retail", "Iota Tech", "Kappa Mfg", "Lambda Ins", "Mu Finance", "Nu Edu", "Xi Systems", "Omicron Health"];
  const OWNERS = ["Rep 1", "Rep 2", "Rep 3", "Rep 4", "Rep 5"];

  const contacts = [];
  for (let i = 0; i < count; i++) {
    const totalActs = Math.floor(rand() * 40) + 1;
    const calls = Math.floor(rand() * Math.min(totalActs, 10));
    const emailsOut = Math.floor(rand() * Math.min(totalActs, 20));
    const emailsIn = Math.floor(rand() * Math.min(totalActs / 3, 5));
    const meetings = Math.floor(rand() * 3);

    contacts.push({
      contact_id: `003TQ-${String.fromCharCode(65 + Math.floor(rand() * 26))}${String.fromCharCode(65 + Math.floor(rand() * 26))}${Math.floor(rand() * 900 + 100)}`,
      company: CMP[Math.floor(rand() * CMP.length)] + (i > 15 ? ` #${i}` : ""),
      title: TTL[Math.floor(rand() * TTL.length)],
      lead_source: SRC[Math.floor(rand() * SRC.length)],
      stage: STG[Math.floor(rand() * STG.length)],
      owner: OWNERS[Math.floor(rand() * OWNERS.length)],
      total_activities: String(totalActs),
      calls: String(calls),
      emails_outbound: String(emailsOut),
      emails_inbound: String(emailsIn),
      meetings: String(meetings),
      meetings_complete: String(Math.floor(rand() * 2)),
      linkedin: String(Math.floor(rand() * 5)),
      actively_sequenced: String(Math.floor(rand() * 2)),
      resourcing: "", authority: "", need: "", timing: "",
      qualification_complete: "0",
    });
  }
  return contacts;
}
