'use client';
import React, { useEffect, useState } from "react";
import { noorgenxHub } from "./noorgenxHubClient.js";

const HEALTHY_TISSUES = [
  {
    tissue_name: "Healthy CD34+ Hematopoietic Stem Cell",
    cell_sentence: "CD34 HLF MECOM GATA2 RUNX1 TAL1 MLLT3 MPL KIT HOXA9 GAPDH ACTB",
    toxicity_sentinels: ["BAX", "CASP3", "CDKN1A", "DDIT3", "BBC3"],
  },
  {
    tissue_name: "Healthy Human Cardiomyocyte",
    cell_sentence: "TNNT2 MYH6 MYH7 RYR2 SCN5A KCNH2 ATP2A2 ACTC1 TTN NPPB GAPDH",
    toxicity_sentinels: ["NPPB", "TNNI3", "BAX", "CASP3", "GDF15"],
  },
  {
    tissue_name: "Healthy Human Hepatocyte",
    cell_sentence: "ALB APOB CYP3A4 CYP2D6 HNF4A ASS1 SERPINA1 FGB TAT UGT1A1",
    toxicity_sentinels: ["HMOX1", "DDIT3", "ATF3", "GDF15", "CASP3"],
  },
];

const cardStyle = {
  background: "#262b35",
  borderRadius: 16,
  padding: 20,
  border: "1px solid rgba(86,204,242,0.24)",
  boxShadow: "8px 8px 18px #1a1e26, -6px -6px 16px rgba(72,96,138,0.2)",
};

const inputStyle = {
  width: "100%",
  boxSizing: "border-box",
  background: "#161b24",
  color: "#f1f5f9",
  border: "1px solid rgba(148,163,184,0.25)",
  borderRadius: 10,
  padding: "9px 12px",
  fontFamily: "monospace",
  fontSize: 12,
};

export default function NoorGenXHubTab({ config }) {
  const [subTab, setSubTab] = useState("HUB_360");
  const [gene, setGene] = useState(config.defaultGene || "KRAS");
  const [condition, setCondition] = useState(config.defaultCondition || "cancer");
  const [drug, setDrug] = useState(config.defaultDrug || "");
  const [loading360, setLoading360] = useState(false);
  const [bundle, setBundle] = useState(null);
  const [err360, setErr360] = useState(null);

  const [cgStatus, setCgStatus] = useState(null);
  const [adapterId, setAdapterId] = useState(config.defaultAdapter || "base");
  const [loadingCg, setLoadingCg] = useState(false);
  const [cgRes, setCgRes] = useState(null);
  const [errCg, setErrCg] = useState(null);

  useEffect(() => {
    noorgenxHub.cellgemma.status().then(setCgStatus).catch(() => {});
  }, []);

  const runTarget360 = async () => {
    setLoading360(true);
    setErr360(null);
    try {
      const data = await noorgenxHub.getTarget360(gene.trim(), condition.trim(), drug.trim());
      setBundle(data);
    } catch (e) {
      setErr360(e.message || "Failed to fetch live hub data");
    } finally {
      setLoading360(false);
    }
  };

  const runCounterScreen = async () => {
    setLoadingCg(true);
    setErrCg(null);
    try {
      const data = await noorgenxHub.cellgemma.counterScreen({
        disease_context: config.diseaseContext,
        disease_cell_sentence: config.baselineSentence,
        healthy_tissue_context: HEALTHY_TISSUES[0].tissue_name,
        healthy_cell_sentence: HEALTHY_TISSUES[0].cell_sentence,
        additional_healthy_tissues: HEALTHY_TISSUES.slice(1),
        candidates: config.candidates,
        target_up_genes: config.targetUp,
        target_down_genes: config.targetDown,
        adapter_id: adapterId,
      });
      setCgRes(data);
    } catch (e) {
      setErrCg(e.message || "CellGemma-NX counter-screen failed");
    } finally {
      setLoadingCg(false);
    }
  };

  const isGpu = cgStatus?.mode === "live_gpu";

  return (
    <div style={{ padding: "18px 20px", maxWidth: 1440, margin: "0 auto", color: "#f1f5f9", fontFamily: "system-ui, -apple-system, sans-serif" }}>
      {/* Header */}
      <div style={{ ...cardStyle, marginBottom: 18 }}>
        <div style={{ display: "flex", flexWrap: "wrap", justifyContent: "space-between", alignItems: "center", gap: 12 }}>
          <div>
            <div style={{ fontSize: 19, fontWeight: 900 }}>
              🛰️ NOORGENX™ UNIFIED BIO-HUB <span style={{ color: "#38bdf8" }}>× CELLGEMMA-NX</span>
            </div>
            <div style={{ fontSize: 12, color: "#cbd5e1", marginTop: 4 }}>
              {config.appTitle} connected directly to <strong>https://bde.noorgenx.com</strong> — 15+ live biomedical APIs (cBioPortal TCGA, ClinicalTrials.gov, openFDA, gnomAD/GTEx, STRING, PubMed, ChEMBL, PDB) + CellGemma-NX.
            </div>
          </div>
          <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
            <span style={{ padding: "6px 12px", borderRadius: 999, fontFamily: "monospace", fontSize: 11, fontWeight: 700, background: isGpu ? "rgba(16,185,129,0.16)" : "rgba(245,158,11,0.16)", color: isGpu ? "#34d399" : "#fbbf24", border: `1px solid ${isGpu ? "rgba(16,185,129,0.45)" : "rgba(245,158,11,0.45)"}` }}>
              ● {isGpu ? "LIVE CLOUD RUN L4 GPU" : "CELLGEMMA FALLBACK READY"}
            </span>
            <a href="https://bde.noorgenx.com/documents/CellGemma-NX-Live-L4-GPU-LoRA-Milestone.pdf" target="_blank" rel="noreferrer" style={{ padding: "6px 12px", borderRadius: 999, fontFamily: "monospace", fontSize: 11, fontWeight: 700, background: "rgba(56,189,248,0.14)", color: "#7dd3fc", border: "1px solid rgba(56,189,248,0.4)", textDecoration: "none" }}>
              📄 Live GPU &amp; LoRA Deck (PDF)
            </a>
          </div>
        </div>

        <div style={{ display: "flex", flexWrap: "wrap", alignItems: "center", gap: 8, marginTop: 12, paddingTop: 10, borderTop: "1px solid rgba(148,163,184,0.14)" }}>
          <span style={{ fontSize: 10, fontFamily: "monospace", fontWeight: 800, color: "#94a3b8" }}>LORA ADAPTER (HOT-SWAP):</span>
          {[
            { id: "base", label: "Base (CellGemma-E4B)" },
            { id: "beataml", label: "BeatAML LoRA" },
            { id: "drg_pain", label: "DRG Pain LoRA" },
          ].map((ad) => {
            const loaded = (cgStatus?.available_adapters || ["base"]).includes(ad.id);
            const active = adapterId === ad.id;
            return (
              <button
                key={ad.id}
                type="button"
                onClick={() => setAdapterId(ad.id)}
                style={{
                  padding: "5px 11px",
                  borderRadius: 999,
                  fontSize: 11,
                  fontWeight: 700,
                  cursor: "pointer",
                  background: active ? "#0b0f19" : "#1e2430",
                  color: active ? "#e9d5ff" : "#cbd5e1",
                  border: active ? "1px solid rgba(168,85,247,0.75)" : "1px solid rgba(148,163,184,0.25)",
                }}
              >
                <span style={{ color: loaded ? "#34d399" : "#64748b", marginRight: 5 }}>●</span>
                {ad.label}
              </button>
            );
          })}
        </div>

        <div style={{ display: "flex", gap: 8, marginTop: 12, paddingTop: 10, borderTop: "1px solid rgba(148,163,184,0.18)" }}>
          {[
            { id: "HUB_360", label: "🌐 15+ Live APIs (360° Target Intelligence)" },
            { id: "CELLGEMMA", label: "🧬 CellGemma-NX Multi-Tissue Counter-Screen" },
          ].map((t) => (
            <button
              key={t.id}
              onClick={() => setSubTab(t.id)}
              style={{
                padding: "8px 16px",
                borderRadius: 999,
                cursor: "pointer",
                fontSize: 12,
                fontWeight: 700,
                border: subTab === t.id ? "1px solid #38bdf8" : "1px solid #475569",
                background: subTab === t.id ? "#0f172a" : "#1e2430",
                color: subTab === t.id ? "#38bdf8" : "#94a3b8",
              }}
            >
              {t.label}
            </button>
          ))}
        </div>
      </div>

      {subTab === "HUB_360" && (
        <div style={cardStyle}>
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1.2fr 1fr auto", gap: 10, alignItems: "end", marginBottom: 14 }}>
            <div>
              <label style={{ fontSize: 10, fontFamily: "monospace", color: "#38bdf8", fontWeight: 700 }}>TARGET GENE</label>
              <input value={gene} onChange={(e) => setGene(e.target.value)} style={{ ...inputStyle, marginTop: 4 }} />
            </div>
            <div>
              <label style={{ fontSize: 10, fontFamily: "monospace", color: "#38bdf8", fontWeight: 700 }}>DISEASE / CONDITION</label>
              <input value={condition} onChange={(e) => setCondition(e.target.value)} style={{ ...inputStyle, marginTop: 4 }} />
            </div>
            <div>
              <label style={{ fontSize: 10, fontFamily: "monospace", color: "#fbbf24", fontWeight: 700 }}>REFERENCE DRUG (openFDA)</label>
              <input value={drug} onChange={(e) => setDrug(e.target.value)} style={{ ...inputStyle, marginTop: 4 }} />
            </div>
            <button
              disabled={loading360}
              onClick={runTarget360}
              style={{ padding: "10px 20px", borderRadius: 10, border: "1px solid #38bdf8", background: "linear-gradient(90deg,#0ea5e9,#2563eb)", color: "#fff", fontWeight: 800, fontSize: 12, cursor: "pointer" }}
            >
              {loading360 ? "Fetching Live..." : "▶ Pull Live 360° Data"}
            </button>
          </div>

          {err360 && <div style={{ padding: 10, borderRadius: 10, background: "rgba(244,63,94,0.18)", color: "#fda4af", fontSize: 12, marginBottom: 12 }}>⚠ {err360}</div>}

          {bundle && (
            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(300px, 1fr))", gap: 14 }}>
              <div style={{ padding: 14, borderRadius: 12, background: "#0f172a", border: "1px solid #1e293b" }}>
                <div style={{ fontSize: 11, fontFamily: "monospace", fontWeight: 800, color: "#38bdf8", marginBottom: 6 }}>CLINICALTRIALS.GOV APIv2</div>
                <div style={{ fontSize: 13, fontWeight: 700, marginBottom: 6 }}>
                  Active Trials: {bundle.trials?.totalActiveTrials ?? bundle.trials?.studies?.length ?? 0}
                </div>
                {(bundle.trials?.studies || []).slice(0, 4).map((s, i) => (
                  <div key={i} style={{ fontSize: 11, color: "#cbd5e1", marginBottom: 4 }}>
                    <span style={{ color: "#38bdf8", fontFamily: "monospace" }}>{s.nctId}</span> — {String(s.title || "").slice(0, 90)}
                  </div>
                ))}
              </div>

              <div style={{ padding: 14, borderRadius: 12, background: "#0f172a", border: "1px solid #1e293b" }}>
                <div style={{ fontSize: 11, fontFamily: "monospace", fontWeight: 800, color: "#34d399", marginBottom: 6 }}>CBIOPORTAL TCGA COHORTS</div>
                <pre style={{ margin: 0, fontSize: 10, color: "#cbd5e1", whiteSpace: "pre-wrap", maxHeight: 160, overflowY: "auto" }}>
                  {JSON.stringify(bundle.cohorts, null, 2).slice(0, 900)}
                </pre>
              </div>

              <div style={{ padding: 14, borderRadius: 12, background: "#0f172a", border: "1px solid #1e293b" }}>
                <div style={{ fontSize: 11, fontFamily: "monospace", fontWeight: 800, color: "#c084fc", marginBottom: 6 }}>GNOMAD / GTEX SAFETY &amp; STRING PPI</div>
                <pre style={{ margin: 0, fontSize: 10, color: "#cbd5e1", whiteSpace: "pre-wrap", maxHeight: 160, overflowY: "auto" }}>
                  {JSON.stringify({ safety: bundle.safety, network: bundle.network }, null, 2).slice(0, 900)}
                </pre>
              </div>

              <div style={{ padding: 14, borderRadius: 12, background: "#0f172a", border: "1px solid #1e293b" }}>
                <div style={{ fontSize: 11, fontFamily: "monospace", fontWeight: 800, color: "#fbbf24", marginBottom: 6 }}>PUBMED LITERATURE &amp; OPENFDA</div>
                <pre style={{ margin: 0, fontSize: 10, color: "#cbd5e1", whiteSpace: "pre-wrap", maxHeight: 160, overflowY: "auto" }}>
                  {JSON.stringify({ literature: bundle.literature, fda: bundle.fda }, null, 2).slice(0, 900)}
                </pre>
              </div>
            </div>
          )}
        </div>
      )}

      {subTab === "CELLGEMMA" && (
        <div style={cardStyle}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 10, marginBottom: 14 }}>
            <div>
              <div style={{ fontSize: 14, fontWeight: 800 }}>{config.diseaseContext}</div>
              <div style={{ fontSize: 11, fontFamily: "monospace", color: "#94a3b8", marginTop: 4 }}>
                Target +UP: {config.targetUp.join(", ")} | Target -DOWN: {config.targetDown.join(", ")}
              </div>
            </div>
            <button
              disabled={loadingCg}
              onClick={runCounterScreen}
              style={{ padding: "10px 20px", borderRadius: 10, border: "1px solid #34d399", background: "linear-gradient(90deg,#10b981,#0ea5e9)", color: "#041318", fontWeight: 900, fontSize: 12, cursor: "pointer" }}
            >
              {loadingCg ? "Screening..." : "▶ Run Multi-Tissue Counter-Screen"}
            </button>
          </div>

          {errCg && <div style={{ padding: 10, borderRadius: 10, background: "rgba(244,63,94,0.18)", color: "#fda4af", fontSize: 12, marginBottom: 12 }}>⚠ {errCg}</div>}

          {cgRes && (
            <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
              <div style={{ fontSize: 11, fontFamily: "monospace", color: "#94a3b8" }}>
                Mode: <strong style={{ color: "#38bdf8" }}>{cgRes.mode}</strong> • SHA-256: <span style={{ color: "#fbbf24" }}>{cgRes.dossier_sha256.slice(0, 16)}…</span>
              </div>
              {cgRes.ranked_candidates.map((c, i) => (
                <div key={`${c.candidate}-${i}`} style={{ padding: 12, borderRadius: 12, background: "#0f172a", border: "1px solid #1e293b", display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 8 }}>
                  <div>
                    <strong style={{ fontSize: 13 }}>#{i + 1} {c.candidate}</strong>
                    <span style={{ marginLeft: 8, padding: "2px 8px", borderRadius: 999, fontSize: 10, fontFamily: "monospace", fontWeight: 700, background: c.denge_handoff_eligible ? "rgba(16,185,129,0.2)" : "rgba(244,63,94,0.2)", color: c.denge_handoff_eligible ? "#34d399" : "#fda4af" }}>
                      {c.denge_handoff_eligible ? "✓ ELIGIBLE" : "FILTERED"}
                    </span>
                  </div>
                  <div style={{ display: "flex", gap: 12, fontFamily: "monospace", fontSize: 11 }}>
                    <span style={{ color: "#38bdf8" }}>Efficacy: {c.disease_efficacy_score}%</span>
                    <span style={{ color: "#fb7185" }}>Tox: {c.healthy_toxicity_flag_score}%</span>
                    <span style={{ color: "#34d399", fontWeight: 800 }}>TSI: {c.therapeutic_selectivity_index}</span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
