import React, { useState, useRef } from 'react';
import Papa from 'papaparse';
import * as XLSX from 'xlsx';
import { T, S, REQUIRED_FIELDS } from './theme';
import { generateSampleContacts } from './scoring';

export default function UploadPhase({ onComplete }) {
  const [dragOver, setDragOver] = useState(false);
  const [file, setFile] = useState(null);
  const [rawData, setRawData] = useState(null);
  const [csvHeaders, setCsvHeaders] = useState([]);
  const [mapping, setMapping] = useState({});
  const [step, setStep] = useState("upload");
  const [progress, setProgress] = useState(0);
  const [error, setError] = useState(null);
  const fileRef = useRef();

  const autoMapFields = (headers) => {
    const autoMap = {};
    REQUIRED_FIELDS.forEach(rf => {
      const match = headers.find(h => {
        const hl = h.toLowerCase().replace(/[_\-\s\/]/g, "");
        const rl = rf.key.replace(/[_\-\s]/g, "");
        return hl === rl || hl.includes(rl) || rl.includes(hl) ||
          (rf.key === "contact_id" && /\b(contact.*id|lead.*id|id)\b/i.test(h)) ||
          (rf.key === "company" && /\b(company|account|org|organization)\b/i.test(h)) ||
          (rf.key === "title" && /\b(title|role|position|jobtitle|job_title)\b/i.test(h)) ||
          (rf.key === "lead_source" && /^(lead source|contact.*source.*original|lead_source|source)$/i.test(h.trim())) ||
          (rf.key === "industry" && /\b(industry|vertical|sector)\b/i.test(h)) ||
          (rf.key === "company_size" && /\b(size|employees|headcount|employee|emp|eligible)\b/i.test(h)) ||
          (rf.key === "stage" && /\b(stage|status|pipeline|phase|contact.*stage)\b/i.test(h)) ||
          (rf.key === "owner" && /\b(owner|rep|alias|assigned)\b/i.test(h)) ||
          (rf.key === "total_activities" && /\b(total.*activit|activities|activity_count|touchpoints)\b/i.test(h)) ||
          (rf.key === "calls" && /^calls$/i.test(h.trim())) ||
          (rf.key === "emails_outbound" && /\b(outbound.*email|emails.*outbound)\b/i.test(h)) ||
          (rf.key === "emails_inbound" && /\b(inbound.*email|emails.*inbound)\b/i.test(h)) ||
          (rf.key === "meetings" && /^meetings$/i.test(h.trim())) ||
          (rf.key === "meetings_complete" && /\b(meeting.*complete|complete.*meeting)\b/i.test(h)) ||
          (rf.key === "linkedin" && /\b(linkedin)\b/i.test(h)) ||
          (rf.key === "actively_sequenced" && /\b(sequenc|actively)\b/i.test(h)) ||
          (rf.key === "resourcing" && /\b(resourc|budget)\b/i.test(h)) ||
          (rf.key === "authority" && /^authority$/i.test(h.trim())) ||
          (rf.key === "need" && /^need$/i.test(h.trim())) ||
          (rf.key === "timing" && /^timing$/i.test(h.trim())) ||
          (rf.key === "qualification_complete" && /\b(qualification.*complete|qual.*complete)\b/i.test(h));
      });
      if (match) autoMap[rf.key] = match;
    });
    setMapping(autoMap);
  };

  const handleFile = (f) => {
    if (!f) return;
    setError(null);
    const ext = f.name.split('.').pop().toLowerCase();
    if (!["csv", "tsv", "txt", "xls", "xlsx"].includes(ext)) {
      setError("Please upload a CSV or Excel file (.csv, .tsv, .xlsx, .xls)");
      return;
    }
    setFile(f);

    // Handle Excel files
    if (ext === "xls" || ext === "xlsx") {
      const reader = new FileReader();
      reader.onload = (e) => {
        try {
          const workbook = XLSX.read(e.target.result, { type: "array" });
          const sheetName = workbook.SheetNames[0];
          const sheet = workbook.Sheets[sheetName];
          const data = XLSX.utils.sheet_to_json(sheet, { defval: "" });
          if (!data || data.length === 0) {
            setError("No data found in the Excel file. Make sure it has headers and at least one row.");
            return;
          }
          const headers = Object.keys(data[0]);
          setCsvHeaders(headers);
          setRawData(data);
          autoMapFields(headers);
          setStep("map");
        } catch (err) {
          setError("Could not read the Excel file. Please check that it's not corrupted or password-protected.");
        }
      };
      reader.onerror = () => setError("Failed to read the file.");
      reader.readAsArrayBuffer(f);
      return;
    }

    // Handle CSV/TSV files
    Papa.parse(f, {
      header: true,
      skipEmptyLines: true,
      complete: (results) => {
        if (results.errors.length > 0 && results.data.length === 0) {
          setError("Could not parse CSV. Please check the file format.");
          return;
        }
        const headers = results.meta.fields || [];
        setCsvHeaders(headers);
        setRawData(results.data);
        autoMapFields(headers);
        setStep("map");
      },
      error: () => setError("Failed to parse file. Please check format."),
    });
  };

  const handleDrop = (e) => { e.preventDefault(); setDragOver(false); handleFile(e.dataTransfer.files[0]); };
  const requiredMapped = REQUIRED_FIELDS.filter(f => f.required).every(f => mapping[f.key]);

  const handleProcess = () => {
    setStep("processing");
    let p = 0;
    const interval = setInterval(() => {
      p += Math.random() * 12 + 3;
      if (p >= 100) { p = 100; clearInterval(interval); }
      setProgress(Math.min(100, Math.round(p)));
    }, 180);

    setTimeout(() => {
      clearInterval(interval);
      setProgress(100);
      const contacts = rawData.map((row, i) => {
        const c = {};
        REQUIRED_FIELDS.forEach(rf => {
          c[rf.key] = mapping[rf.key] ? row[mapping[rf.key]] : "";
        });
        if (!c.contact_id) c.contact_id = `AUTO-${i + 1}`;
        return c;
      }).filter(c => c.company || c.title);

      setTimeout(() => onComplete(contacts, mapping), 400);
    }, 3200);
  };

  const handleSampleData = () => {
    const sample = generateSampleContacts(9958);
    const identityMap = {};
    REQUIRED_FIELDS.forEach(f => { identityMap[f.key] = f.key; });
    onComplete(sample, identityMap);
  };

  // ─── UPLOAD STEP ──────────────────────────────────────────────────────────
  if (step === "upload") {
    return (
      <div style={{ maxWidth: 720, margin: "60px auto", padding: "0 24px" }}>
        <div style={{ textAlign: "center", marginBottom: 40 }}>
          <div style={{ fontSize: 40, marginBottom: 12 }}>📊</div>
          <h1 style={{ fontSize: 28, fontWeight: 800, letterSpacing: "-0.03em", marginBottom: 8 }}>
            Upload Your Contact List
          </h1>
          <p style={{ fontSize: 15, color: T.textMuted, maxWidth: 520, margin: "0 auto", lineHeight: 1.6 }}>
            Upload a CSV of your leads and contacts. The scoring model will rank every
            contact by conversion likelihood so your team knows exactly who to call first.
          </p>
        </div>

        {/* Drop zone */}
        <div
          onDrop={handleDrop}
          onDragOver={(e) => { e.preventDefault(); setDragOver(true); }}
          onDragLeave={() => setDragOver(false)}
          onClick={() => fileRef.current?.click()}
          style={{
            ...S.card,
            cursor: "pointer",
            textAlign: "center",
            padding: "56px 32px",
            borderStyle: "dashed",
            borderWidth: 2,
            borderColor: dragOver ? T.accent : T.border,
            background: dragOver ? `${T.accent}08` : T.surface,
            transition: "all 0.25s ease",
          }}
        >
          <input
            ref={fileRef}
            type="file"
            accept=".csv,.tsv,.txt,.xlsx,.xls"
            style={{ display: "none" }}
            onChange={(e) => handleFile(e.target.files[0])}
          />
          <div style={{ fontSize: 48, marginBottom: 16, opacity: 0.5 }}>⬆️</div>
          <div style={{ fontSize: 16, fontWeight: 700, marginBottom: 6 }}>
            {dragOver ? "Drop your file here" : "Drag & drop your file here"}
          </div>
          <div style={{ fontSize: 13, color: T.textMuted }}>
            or click to browse • Supports .csv, .tsv, .xlsx
          </div>
        </div>

        {error && (
          <div style={{
            marginTop: 16, padding: 14, borderRadius: 10,
            background: `${T.danger}15`, border: `1px solid ${T.danger}30`,
            color: T.danger, fontSize: 13,
          }}>
            ⚠️ {error}
          </div>
        )}

        {/* Required fields reference */}
        <div style={{ ...S.card, marginTop: 24 }}>
          <div style={S.cardTitle}>Minimum Required Fields</div>
          <p style={{ fontSize: 13, color: T.textMuted, marginBottom: 16, lineHeight: 1.5 }}>
            Only a Contact ID and Lead Source are required. A raw prospecting list with just a few basic fields works perfectly — the model scores with whatever data you have.
          </p>
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8 }}>
            {REQUIRED_FIELDS.filter(f => f.group === "core").map(f => (
              <div key={f.key} style={{
                display: "flex", alignItems: "center", gap: 8,
                padding: "8px 12px", borderRadius: 8, background: T.surface2,
              }}>
                <span style={{
                  fontSize: 10, fontWeight: 800,
                  color: f.required ? T.accent : T.textMuted,
                  background: f.required ? `${T.accent}20` : `${T.textMuted}20`,
                  padding: "2px 6px", borderRadius: 4,
                }}>
                  {f.required ? "REQ" : "OPT"}
                </span>
                <div>
                  <div style={{ fontSize: 13, fontWeight: 600 }}>{f.label}</div>
                  <div style={{ fontSize: 11, color: T.textMuted }}>{f.desc}</div>
                </div>
              </div>
            ))}
          </div>

          <div style={{ marginTop: 16, padding: "12px 16px", borderRadius: 10, background: `${T.accent}08`, border: `1px solid ${T.accent}20` }}>
            <div style={{ fontSize: 12, fontWeight: 700, color: T.accent, marginBottom: 6 }}>Have historical CRM data? Even better.</div>
            <p style={{ fontSize: 12, color: T.textMuted, lineHeight: 1.5, marginBottom: 8 }}>
              If your data includes activity history (calls, emails, meetings), pipeline stage, or RANT qualification data, the model will use those for much more accurate scoring. You'll map all available fields in the next step.
            </p>
            <div style={{ display: "flex", flexWrap: "wrap", gap: 6 }}>
              {REQUIRED_FIELDS.filter(f => f.group === "enrichment").map(f => (
                <span key={f.key} style={{ fontSize: 11, padding: "3px 8px", borderRadius: 6, background: T.surface2, color: T.textMuted }}>
                  {f.label}
                </span>
              ))}
            </div>
          </div>
        </div>

        {/* Sample data option */}
        <div style={{ ...S.card, marginTop: 24 }}>
          <div style={S.cardTitle}>Or Try with Sample Data</div>
          <p style={{ fontSize: 13, color: T.textMuted, marginBottom: 12 }}>
            No CSV ready? Load 9,958 sample contacts to explore the full platform.
          </p>
          <button onClick={handleSampleData} style={{ ...S.btn("default"), display: "flex", alignItems: "center", gap: 8 }}>
            🧪 Load Sample Data (9,958 contacts)
          </button>
        </div>
      </div>
    );
  }

  // ─── FIELD MAPPING STEP ───────────────────────────────────────────────────
  if (step === "map") {
    return (
      <div style={{ maxWidth: 860, margin: "40px auto", padding: "0 24px" }}>
        <div style={{ display: "flex", alignItems: "center", gap: 16, marginBottom: 32 }}>
          <button
            onClick={() => { setStep("upload"); setFile(null); setRawData(null); }}
            style={{ ...S.btn("default"), padding: "8px 14px" }}
          >
            ← Back
          </button>
          <div>
            <h2 style={{ fontSize: 22, fontWeight: 800, letterSpacing: "-0.02em" }}>
              Map Your Columns
            </h2>
            <p style={{ fontSize: 13, color: T.textMuted }}>
              {file?.name} • {rawData?.length.toLocaleString()} rows detected • {csvHeaders.length} columns
            </p>
          </div>
        </div>

        {/* CSV Preview */}
        <div style={{ ...S.card, marginBottom: 20 }}>
          <div style={S.cardTitle}>Preview (First 3 Rows)</div>
          <div style={{ overflowX: "auto", marginTop: 8 }}>
            <table style={{ width: "100%", borderCollapse: "collapse" }}>
              <thead>
                <tr>
                  {csvHeaders.slice(0, 8).map(h => (
                    <th key={h} style={{ ...S.th, fontSize: 10, padding: "8px 10px", whiteSpace: "nowrap" }}>{h}</th>
                  ))}
                  {csvHeaders.length > 8 && <th style={S.th}>+{csvHeaders.length - 8} more</th>}
                </tr>
              </thead>
              <tbody>
                {rawData?.slice(0, 3).map((row, i) => (
                  <tr key={i}>
                    {csvHeaders.slice(0, 8).map(h => (
                      <td key={h} style={{
                        ...S.td, fontSize: 11, padding: "6px 10px",
                        maxWidth: 120, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap",
                      }}>
                        {row[h]}
                      </td>
                    ))}
                    {csvHeaders.length > 8 && <td style={S.td}>…</td>}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* Field mapping */}
        <div style={S.card}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 16 }}>
            <div style={S.cardTitle}>Field Mapping</div>
            <div style={{ fontSize: 12, color: requiredMapped ? T.success : T.warning }}>
              {requiredMapped ? "✓ All required fields mapped" : "⚠ Map all required fields to continue"}
            </div>
          </div>
          <p style={{ fontSize: 13, color: T.textMuted, marginBottom: 20, lineHeight: 1.5 }}>
            Match each model field to a column in your CSV. We've auto-detected what we can — review and adjust.
          </p>

          {REQUIRED_FIELDS.map(rf => (
            <div key={rf.key} style={{
              display: "flex", alignItems: "center", gap: 12, marginBottom: 12,
              padding: "12px 16px", borderRadius: 10,
              background: mapping[rf.key] ? `${T.success}06` : rf.required ? `${T.warning}06` : T.surface2,
              border: `1px solid ${mapping[rf.key] ? `${T.success}20` : rf.required && !mapping[rf.key] ? `${T.warning}20` : T.border}`,
            }}>
              <div style={{ flex: 1, minWidth: 180 }}>
                <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
                  <span style={{ fontSize: 13, fontWeight: 700 }}>{rf.label}</span>
                  <span style={S.badge(rf.required ? T.accent : T.textMuted)}>
                    {rf.required ? "Required" : "Optional"}
                  </span>
                </div>
                <div style={{ fontSize: 11, color: T.textMuted, marginTop: 2 }}>{rf.desc}</div>
              </div>
              <div style={{ fontSize: 18, color: T.textMuted, margin: "0 4px" }}>→</div>
              <select
                value={mapping[rf.key] || ""}
                onChange={e => setMapping(prev => ({ ...prev, [rf.key]: e.target.value || undefined }))}
                style={{ ...S.select, minWidth: 200, borderColor: mapping[rf.key] ? `${T.success}50` : T.border }}
              >
                <option value="">— Not mapped —</option>
                {csvHeaders.map(h => <option key={h} value={h}>{h}</option>)}
              </select>
              {mapping[rf.key] && <span style={{ color: T.success, fontSize: 16 }}>✓</span>}
            </div>
          ))}

          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginTop: 24 }}>
            <div style={{ fontSize: 12, color: T.textMuted }}>
              {Object.keys(mapping).filter(k => mapping[k]).length}/{REQUIRED_FIELDS.length} fields mapped
            </div>
            <button
              onClick={handleProcess}
              disabled={!requiredMapped}
              style={{ ...S.btn("primary"), opacity: requiredMapped ? 1 : 0.4, padding: "12px 32px", fontSize: 14 }}
            >
              Run Scoring Model →
            </button>
          </div>
        </div>
      </div>
    );
  }

  // ─── PROCESSING STEP ──────────────────────────────────────────────────────
  if (step === "processing") {
    return (
      <div style={{ maxWidth: 520, margin: "120px auto", textAlign: "center", padding: "0 24px" }}>
        <div style={{ fontSize: 56, marginBottom: 20 }}>⚡</div>
        <h2 style={{ fontSize: 24, fontWeight: 800, marginBottom: 8 }}>
          Scoring {rawData?.length.toLocaleString()} Contacts
        </h2>
        <p style={{ fontSize: 14, color: T.textMuted, marginBottom: 32 }}>
          Analyzing profiles, calculating conversion likelihood, and generating rankings...
        </p>
        <div style={{ height: 8, borderRadius: 4, background: T.surface2, marginBottom: 12 }}>
          <div style={{
            height: 8, borderRadius: 4, background: T.gradient,
            width: `${progress}%`, transition: "width 0.3s ease",
          }} />
        </div>
        <div style={{ fontSize: 13, color: T.textMuted }}>
          {progress < 30 ? "Parsing contact data..." :
           progress < 60 ? "Running scoring algorithm..." :
           progress < 85 ? "Generating rankings..." :
           progress < 100 ? "Finalizing results..." : "Complete!"}
        </div>
      </div>
    );
  }

  return null;
}
