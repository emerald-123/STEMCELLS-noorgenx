/**
 * NoorGenX™ Unified Bio-Data & CellGemma-NX Hub Client (ESM JS)
 * Connects any NoorGenX™ app to all 15+ live biomedical APIs + CellGemma-NX
 * hosted on https://bde.noorgenx.com/api/v1/*
 */

export const DEFAULT_NOORGENX_HUB_URL = "https://bde.noorgenx.com";

export function createNoorGenXHubClient(options = {}) {
  const baseUrl = (options.baseUrl || DEFAULT_NOORGENX_HUB_URL).replace(/\/+$/, "");
  const defaultTimeout = options.timeoutMs ?? 30000;

  async function request(path, init, timeoutMs = defaultTimeout) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);
    try {
      const resp = await fetch(`${baseUrl}${path}`, {
        ...init,
        signal: controller.signal,
        headers: {
          "Content-Type": "application/json",
          ...(init?.headers || {}),
        },
      });
      if (!resp.ok) {
        const text = await resp.text().catch(() => "");
        throw new Error(`NoorGenX Hub HTTP ${resp.status} (${path}): ${text}`);
      }
      return await resp.json();
    } finally {
      clearTimeout(timer);
    }
  }

  const qs = (params) => {
    const sp = new URLSearchParams();
    for (const [k, v] of Object.entries(params)) {
      if (v !== undefined && v !== null && String(v).length > 0) sp.set(k, String(v));
    }
    const str = sp.toString();
    return str ? `?${str}` : "";
  };

  return {
    baseUrl,
    health: () => request("/api/v1/health"),
    targets: {
      get: (targetId) => request(`/api/v1/targets/${encodeURIComponent(targetId)}`),
      associations: (targetId, size = 25) =>
        request(`/api/v1/targets/${encodeURIComponent(targetId)}/associations${qs({ size })}`),
    },
    chembl: {
      compound: (chemblId) => request(`/api/v1/chembl/compound/${encodeURIComponent(chemblId)}`),
      activities: (targetChemblId, pchemblMin = 6.0, limit = 50) =>
        request(`/api/v1/chembl/target/${encodeURIComponent(targetChemblId)}/activities${qs({ pchembl_min: pchemblMin, limit })}`),
    },
    lincs: {
      query: (upGenes, downGenes) =>
        request("/api/v1/lincs/query", {
          method: "POST",
          body: JSON.stringify({ up_genes: upGenes, down_genes: downGenes }),
        }),
    },
    structure: {
      get: (pdbId) => request(`/api/v1/structure/${encodeURIComponent(pdbId)}`),
    },
    variants: {
      get: (variantId) => request(`/api/v1/variants/${encodeURIComponent(variantId)}`),
    },
    pain: {
      intelligence: (symbol, apiKey) =>
        request(
          `/api/v1/targets/${encodeURIComponent(symbol)}/pain-intelligence`,
          apiKey ? { headers: { "X-PainNexus-Key": apiKey } } : undefined
        ),
      competitiveTracker: (target) => request(`/api/v1/pain/competitive-tracker${qs({ target })}`),
    },
    pharma: {
      cohorts: (gene) => request(`/api/v1/pharma/cohorts${qs({ gene })}`),
      trials: (gene, condition = "cancer", limit = 10) =>
        request(`/api/v1/pharma/trials${qs({ gene, condition, limit })}`),
      fdaSafety: (drug) => request(`/api/v1/pharma/fda${qs({ drug })}`),
      literature: (query, limit = 8) => request(`/api/v1/pharma/literature${qs({ query, limit })}`),
      safetyGenomics: (gene) => request(`/api/v1/pharma/safety${qs({ gene })}`),
      ppiNetwork: (gene, limit = 8) => request(`/api/v1/pharma/network${qs({ gene, limit })}`),
      chemicalFto: (smiles) => request(`/api/v1/pharma/fto${qs({ smiles })}`),
    },
    cellgemma: {
      status: () => request("/api/v1/cellgemma/status"),
      decoders: () => request("/api/v1/cellgemma/decoders"),
      perturb: (payload) =>
        request("/api/v1/cellgemma/perturb", { method: "POST", body: JSON.stringify(payload) }, 210000),
      counterScreen: (payload) =>
        request(
          "/api/v1/cellgemma/counter-screen",
          { method: "POST", body: JSON.stringify({ max_new_tokens: 96, ...payload }) },
          210000
        ),
      sequentialCombo: (payload) =>
        request("/api/v1/cellgemma/sequential-combo", { method: "POST", body: JSON.stringify(payload) }, 210000),
      concordance: (payload) =>
        request("/api/v1/cellgemma/concordance", { method: "POST", body: JSON.stringify(payload) }, 210000),
    },
    async getTarget360(gene, condition = "cancer", drug = "") {
      const tasks = [
        this.pharma.cohorts(gene),
        this.pharma.trials(gene, condition, 6),
        this.pharma.safetyGenomics(gene),
        this.pharma.ppiNetwork(gene, 6),
        this.pharma.literature(`${gene} ${condition}`, 5),
        drug ? this.pharma.fdaSafety(drug) : Promise.resolve(null),
      ];
      const [cohorts, trials, safety, network, literature, fda] = await Promise.allSettled(tasks);
      const unwrap = (r) =>
        r.status === "fulfilled" ? r.value : { error: String(r.reason?.message || r.reason) };
      return {
        gene: String(gene || "").toUpperCase(),
        condition,
        drug,
        hub: baseUrl,
        timestamp: new Date().toISOString(),
        cohorts: unwrap(cohorts),
        trials: unwrap(trials),
        safety: unwrap(safety),
        network: unwrap(network),
        literature: unwrap(literature),
        fda: drug ? unwrap(fda) : null,
      };
    },
  };
}

export const noorgenxHub = createNoorGenXHubClient();
export default noorgenxHub;
