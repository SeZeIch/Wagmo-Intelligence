// ─── MESSAGE ANGLE ENGINE ──────────────────────────────────────────────────
// Determines recommended outreach angle based on contact profile signals

export function getMessageAngle(contact) {
  const title = (contact.title || "").toLowerCase();
  const industry = (contact.industry || "").toLowerCase();
  const source = (contact.lead_source || "").toLowerCase();
  const size = parseInt(contact.company_size) || 0;
  const stage = (contact.stage || "").toLowerCase();
  const meetings = parseInt(contact.meetings) || 0;
  const engIn = parseInt(contact.emails_inbound) || 0;

  // Broker/referral → warm intro angle
  if (source.includes("referral") || source.includes("broker") || source.includes("partner")) {
    return {
      angle: "Broker / Referral Warm Intro",
      tag: "warm-intro",
      color: "#00B894",
      hypothesis: `Warm introductions from trusted partners convert at 30-50%. Lead with the referral relationship and schedule a brief intro call.`,
      strategy: "Reference the referrer by name. Keep the ask small — 15 min intro call. Let the relationship do the selling.",
      metric: "Meeting-set rate from referral outreach (target: 25%+)",
    };
  }

  // Healthcare + senior title → routine care reimbursement
  if (/health|medical|hospital|pharma|biotech|senior|care/.test(industry) && /vp|director|chief|chro|head|svp/.test(title)) {
    return {
      angle: "Routine Care Reimbursement",
      tag: "routine-care",
      color: "#6C5CE7",
      hypothesis: `For healthcare HR leaders, a routine-care reimbursement message drives higher meeting conversion because the value is immediate and easy for employees to understand.`,
      strategy: "Lead with the employee value prop — routine vet visits covered, no complicated claims. Position as a benefit employees actually use (unlike many wellness perks).",
      metric: "Reply rate + meeting-set rate vs. generic pet benefit messaging",
    };
  }

  // Large company → $0 employer cost / low HR lift
  if (size >= 5000 || /vp|director|chief|chro|head|svp/.test(title)) {
    return {
      angle: "$0 Employer Cost / Low HR Lift",
      tag: "zero-cost",
      color: "#00CEC9",
      hypothesis: `Large companies with complex benefit stacks prioritize low-lift additions. Framing Wagmo as $0 employer cost with minimal HR administration removes the two biggest objections.`,
      strategy: "Open with '5 minutes of HR setup, $0 employer cost.' Emphasize voluntary benefit model. Reference similar-size companies if possible.",
      metric: "Meeting-set rate for 5K+ employee companies",
    };
  }

  // Insurance/finance → existing benefit underutilization
  if (/insur|financ|bank|credit/.test(industry)) {
    return {
      angle: "Existing Pet Benefit Underutilization",
      tag: "underutilization",
      color: "#FD79A8",
      hypothesis: `Insurance and financial services companies often already offer some form of pet coverage that employees don't use. Positioning Wagmo as a replacement that employees actually engage with resonates with benefits leaders tracking utilization metrics.`,
      strategy: "Ask about current pet benefit utilization. Most won't know their numbers — that's the hook. Offer a utilization benchmark comparison.",
      metric: "Reply rate from insurance/finance segment",
    };
  }

  // Has had engagement but no meeting yet → benefits refresh
  if ((engIn > 0 || meetings > 0) && !stage.includes("open opp")) {
    return {
      angle: "Employee Engagement / Benefits Refresh",
      tag: "engagement",
      color: "#FDCB6E",
      hypothesis: `Contacts who have shown some engagement are primed for a benefits refresh message. Position Wagmo as a modern, high-engagement perk that differentiates their total rewards package.`,
      strategy: "Reference their prior engagement. Frame as 'new for open enrollment' or 'benefits refresh for next year.' Create urgency around enrollment timelines.",
      metric: "Meeting-set rate from re-engaged contacts",
    };
  }

  // Low engagement, early stage → nurture
  if (stage.includes("attempting") || stage === "") {
    return {
      angle: "Nurture / Not Ready Yet",
      tag: "nurture",
      color: "#636E72",
      hypothesis: `Low-engagement contacts in early stages need lightweight, value-first touches before a meeting ask. A nurture sequence with educational content warms them up for future outreach.`,
      strategy: "Don't ask for a meeting yet. Send a relevant case study or data point. Build familiarity. Re-score in 4-6 weeks and escalate if engagement increases.",
      metric: "Email open rate + click rate (meeting conversion measured on second touch)",
    };
  }

  // Default
  return {
    angle: "General Value Proposition",
    tag: "general",
    color: "#8892A8",
    hypothesis: `Standard Wagmo value prop for contacts without strong segment signals. Lead with the broadest message — pet benefits that employees love, employers don't pay for.`,
    strategy: "Use the standard sequence. Personalize with company name and title. Keep it short and direct.",
    metric: "Reply rate + meeting-set rate",
  };
}

// ─── EMAIL VARIANT GENERATOR ───────────────────────────────────────────────
export function generateEmailVariants(contact, angle) {
  const firstName = "[First Name]";
  const company = contact.company || "[Company]";
  const title = contact.title || "Benefits Leader";

  const variants = {
    "warm-intro": {
      a: {
        subject: `${firstName} — intro via [Referrer Name]`,
        body: `Hi ${firstName},\n\n[Referrer Name] suggested I reach out — they thought Wagmo might be a fit for ${company}'s benefits lineup.\n\nWe help companies add pet health coverage as a voluntary benefit. No cost to ${company}, takes about 5 minutes to set up, and employees genuinely use it (our engagement rates are 4x typical voluntary benefits).\n\nWould a 15-minute intro call make sense this week or next?\n\nBest,\n[Your Name]`,
      },
      b: {
        subject: `Quick intro — [Referrer Name] thought this was worth 15 min`,
        body: `Hi ${firstName},\n\n[Referrer Name] and I were chatting about pet benefits trends and your name came up.\n\nI know adding new benefits can feel like more work for HR — so I'll be upfront: Wagmo is fully voluntary, zero employer cost, and our implementation is a single API call or a benefits page link. No payroll integration needed.\n\nHappy to walk through it in 15 minutes if you're curious.\n\n[Your Name]`,
      },
    },
    "routine-care": {
      a: {
        subject: `${company} — routine pet care coverage your team will actually use`,
        body: `Hi ${firstName},\n\nMost pet benefits cover emergencies employees hope never happen. Wagmo covers routine care — annual checkups, vaccines, dental cleanings — the stuff pet owners spend money on every year.\n\nThat's why our utilization rates are significantly higher than traditional pet insurance. Employees see the value immediately.\n\nFor ${company}, this could be a low-cost, high-visibility perk. Worth a quick conversation?\n\n[Your Name]`,
      },
      b: {
        subject: `One benefit that pays for itself on day one`,
        body: `Hi ${firstName},\n\nQuick question: does ${company} currently offer any pet-related benefits?\n\nI ask because most companies either don't, or they offer pet insurance that employees rarely use. Wagmo takes a different approach — we cover routine care (vet visits, grooming, dental) starting day one. No waiting periods, no deductibles on wellness.\n\nThe HR lift is minimal — 5 minutes of setup, no payroll changes. Employees enroll themselves.\n\nWould it be worth 15 minutes to see if this fits?\n\n[Your Name]`,
      },
    },
    "zero-cost": {
      a: {
        subject: `Add pet benefits to ${company} — $0 cost, 5-minute setup`,
        body: `Hi ${firstName},\n\n$0 employer cost. 5 minutes of HR setup. No payroll integration.\n\nThat's the pitch for Wagmo — voluntary pet health coverage that employees pay for themselves, but it's offered through ${company}'s benefits platform so it feels like a real company perk.\n\nCompanies your size are adding this because it's high-value with zero friction. Happy to walk through how it works.\n\n[Your Name]`,
      },
      b: {
        subject: `${firstName}, one fewer objection to deal with`,
        body: `Hi ${firstName},\n\nI know the last thing you need is another benefit that creates more work for your team.\n\nWagmo is designed to not be that. Voluntary enrollment, employees pay directly, no claims processing on your end, no payroll deduction headaches. We integrate with most benefits platforms in under an hour.\n\nThe only thing your team has to do is add us to your enrollment page. Would that be worth a short call?\n\n[Your Name]`,
      },
    },
    "underutilization": {
      a: {
        subject: `Is ${company}'s pet benefit actually getting used?`,
        body: `Hi ${firstName},\n\nQuick question — do you know the utilization rate on your current pet benefit (if you have one)?\n\nMost companies I talk to either don't offer pet coverage, or they offer pet insurance with single-digit utilization. Wagmo covers routine care instead of emergencies, which is why employees actually use it.\n\nI'd be happy to share benchmark data on pet benefit utilization if that'd be useful.\n\n[Your Name]`,
      },
      b: {
        subject: `Pet benefits with utilization you can actually report on`,
        body: `Hi ${firstName},\n\nBenefits leaders in insurance and financial services tell me the same thing: they want benefits that employees use, and they want data to prove it.\n\nWagmo gives you both. Our wellness plans cover the vet visits employees are already paying for, so adoption is organic. And we give you a dashboard showing exactly how many employees enrolled, how much they've claimed, and how it compares to industry averages.\n\nWorth 15 minutes?\n\n[Your Name]`,
      },
    },
    "engagement": {
      a: {
        subject: `${firstName} — something new for ${company}'s next enrollment`,
        body: `Hi ${firstName},\n\nAs you plan for the next enrollment cycle, wanted to flag something that's been picking up momentum: pet wellness benefits.\n\n67% of US households own a pet, and routine care costs $500-1,000/year. Wagmo covers exactly that — and because it's voluntary, it adds zero cost to ${company}'s benefits budget.\n\nWould it make sense to explore this before enrollment planning locks in?\n\n[Your Name]`,
      },
      b: {
        subject: `A benefits refresh idea that takes 5 minutes to implement`,
        body: `Hi ${firstName},\n\nI noticed ${company} might be in a benefits review cycle, and wanted to share something quick.\n\nWagmo is a voluntary pet wellness benefit — employees pay, you offer it. Setup is genuinely 5 minutes. The reason companies add it: it's a high-visibility, feel-good perk that costs nothing and makes the benefits package feel more modern.\n\nHappy to send over a one-pager if you're curious.\n\n[Your Name]`,
      },
    },
    "nurture": {
      a: {
        subject: `Pet benefits trend data — thought you'd find this useful`,
        body: `Hi ${firstName},\n\nNot reaching out to pitch anything today — just wanted to share a data point I thought you'd find interesting.\n\nCompanies offering pet benefits saw 3x higher engagement in voluntary benefit enrollment overall. Turns out adding one benefit employees are excited about lifts participation across the board.\n\nHappy to share the full report if you're interested.\n\n[Your Name]`,
      },
      b: {
        subject: `Quick read — why pet benefits are trending in 2026`,
        body: `Hi ${firstName},\n\nJust published a short piece on why pet wellness benefits are showing up on more employers' radar this year. The TL;DR: 67% pet ownership, $500+/yr routine costs, and voluntary = zero budget impact.\n\nThought it might be relevant for ${company}. Here's the link: [link]\n\nNo ask — just sharing in case it's useful.\n\n[Your Name]`,
      },
    },
  };

  const v = variants[angle.tag] || variants["nurture"];
  return {
    variantA: { label: "Value-Focused", ...v.a },
    variantB: { label: "Friction-Reduction", ...v.b },
  };
}

// ─── TEST PLAN GENERATOR ───────────────────────────────────────────────────
export function getTestPlan(angle) {
  const plans = {
    "warm-intro": {
      audience: "All broker/partner referral contacts",
      channel: "Personalized email + phone follow-up within 24hrs",
      hypothesis: "Warm introductions referencing the referrer by name will achieve 25%+ meeting-set rate",
      metric: "Reply rate, meeting-set rate, meeting-completed rate, qualified opportunity creation",
      stopRule: "Pause if meeting-set rate is below 15% after 50 contacts (smaller pool, lower threshold)",
    },
    "routine-care": {
      audience: "CHRO / VP Benefits / Director of HR at healthcare companies (500+ employees)",
      channel: "Email (2-touch sequence) + LinkedIn connection request",
      hypothesis: "Routine-care reimbursement messaging will increase meeting-set rate versus generic pet benefit messaging",
      metric: "Reply rate, meeting-set rate, meeting-completed rate, qualified opportunity creation",
      stopRule: "Pause if meeting-set rate is below baseline after 200 contacts",
    },
    "zero-cost": {
      audience: "VP/Director-level benefits leaders at companies with 5,000+ employees",
      channel: "Email (3-touch sequence) + LinkedIn support touch",
      hypothesis: "Leading with '$0 cost / 5-minute setup' will reduce objections and increase reply rate vs. feature-first messaging",
      metric: "Reply rate, meeting-set rate, time-to-first-reply",
      stopRule: "Pause if reply rate is below 5% after 300 sends",
    },
    "underutilization": {
      audience: "Benefits leaders at insurance and financial services companies",
      channel: "Email (2-touch) with utilization benchmark data attachment",
      hypothesis: "Asking about current pet benefit utilization will create a knowledge gap that drives meetings",
      metric: "Reply rate, meeting-set rate, benchmark report download rate",
      stopRule: "Pause if reply rate is below 3% after 200 contacts",
    },
    "engagement": {
      audience: "Contacts with prior engagement (inbound email, website visit, event attendance) not yet at Meeting Set stage",
      channel: "Email (enrollment-cycle-timed) + phone follow-up",
      hypothesis: "Re-engaging warm contacts with enrollment timing creates urgency and drives higher meeting-set rate than cold outreach",
      metric: "Reply rate, meeting-set rate, time-to-meeting-set",
      stopRule: "Pause if meeting-set rate is below baseline after 150 contacts",
    },
    "nurture": {
      audience: "Low-engagement contacts in Attempting stage with no prior meeting",
      channel: "Email (content-first, no meeting ask) + LinkedIn connection",
      hypothesis: "Educational, value-first content will warm contacts for future outreach and increase engagement rate",
      metric: "Email open rate, click rate, engagement score change after 30 days",
      stopRule: "Evaluate after 30 days. If open rate is below 15%, revise content. Do not measure meeting-set rate on first touch.",
    },
  };

  return plans[angle.tag] || plans["nurture"];
}

// ─── EMAIL OUTCOME FIELDS ──────────────────────────────────────────────────
export const EMAIL_OUTCOME_FIELDS = [
  { key: "sent", label: "Sent", icon: "📤" },
  { key: "opened", label: "Opened", icon: "👁" },
  { key: "clicked", label: "Clicked", icon: "🔗" },
  { key: "replied", label: "Replied", icon: "💬" },
  { key: "meeting_set", label: "Meeting Set", icon: "📅" },
  { key: "meeting_completed", label: "Meeting Completed", icon: "✅" },
  { key: "qualified_opp", label: "Qualified Opp", icon: "🎯" },
];
