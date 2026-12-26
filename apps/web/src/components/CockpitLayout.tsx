'use client';

import React, { useEffect, useState } from 'react';
import {
  Database,
  GitBranch,
  Target,
  FlaskConical,
  Cpu,
  Share2,
  Activity,
  ShieldCheck,
  Building2,
  Terminal,
  FileText,
} from 'lucide-react';

import QMatrixSimulator from './QMatrixSimulator';
import UmapProjection from './UmapProjection';
import MolecularDockViewer from './MolecularDockViewer';
import NoorLightPanel from './NoorLightPanel';
import WhitePaperView from './WhitePaperView';
import WhitePaperStudy from './WhitePaperStudy';
import SynergyHeatmapViewer from './SynergyHeatmapViewer';
import PatientVcfUploader from './PatientVcfUploader';
import PatientReportIngestion from './PatientReportIngestion';
import MultiscalePDEViewer from './MultiscalePDEViewer';
import NoorGenXHubTab from './NoorGenXHubTab';

import NoorGenXLogo from './brand/NoorGenXLogo';

export default function CockpitLayout() {
  const [activeTab, setActiveTab] = useState<'simulator' | 'umap' | 'dock' | 'paper' | 'synergy' | 'vcf' | 'pde' | 'biohub'>('simulator');
  const [activeNav, setActiveNav] = useState<string>('virtual_lab');
  const [simData, setSimData] = useState<any>(null);
  const [twinConfig, setTwinConfig] = useState<any>(null);

  // A Stripe/PayPal return lands on /?unlocked=<paper>&...; open the white paper
  // view so it can send the payment reference to the server for verification.
  useEffect(() => {
    if (typeof window !== 'undefined' && new URLSearchParams(window.location.search).get('unlocked')) {
      setActiveTab('paper');
    }
  }, []);

  const handleIngestComplete = (simResult: any, config: any) => {
    if (simResult) setSimData(simResult);
    if (config) setTwinConfig(config);
    setActiveTab('simulator');
    setActiveNav('virtual_lab');
  };

  const getDynamicBadge = () => {
    if (activeNav === 'white_paper' || activeTab === 'paper') {
      return { label: 'v1.0 Clinical Dossier Suite', color: 'bg-cyanCore/20 text-cyanCore border-cyanCore/40' };
    }
    switch (activeTab) {
      case 'simulator':
      case 'umap':
      case 'synergy':
        return { label: 'v1.0 AML Flagship', color: 'bg-noorEmerald/20 text-noorEmerald border-noorEmerald/40' };
      case 'pde':
        return { label: 'v1.0 Regenerative PDE Engine', color: 'bg-sky-500/20 text-sky-300 border-sky-500/40' };
      case 'vcf':
        return { label: 'v1.0 Patient Twin Pipeline', color: 'bg-purple-500/20 text-purple-300 border-purple-500/40' };
      case 'dock':
        return { label: 'v1.0 AI Docking Arena', color: 'bg-amber-500/20 text-amber-300 border-amber-500/40' };
      case 'biohub':
        return { label: 'Live L4 GPU • BeatAML LoRA', color: 'bg-violet-500/20 text-violet-300 border-violet-500/40' };
      default:
        return { label: 'v1.0 Enterprise Suite', color: 'bg-noorEmerald/20 text-noorEmerald border-noorEmerald/40' };
    }
  };

  const currentBadge = getDynamicBadge();

  return (
    <div className="flex flex-col h-screen w-screen bg-void overflow-hidden text-slate-100">
      {/* Top Sovereign Bar */}
      <header className="h-14 border-b border-convexBorder bg-slateElevated/90 px-5 flex items-center justify-between z-20">
        <div className="flex items-center gap-3">
          <NoorGenXLogo height={32} />
          <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-noorEmerald via-cyanCore to-blue-600 flex items-center justify-center font-black text-slate-950 text-sm shadow-glowEmerald">
            CN
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className="font-extrabold tracking-wider text-slate-100 text-sm font-mono">CELLNOOR</span>
              <span className={`px-1.5 py-0.2 rounded text-[10px] font-mono border font-semibold ${currentBadge.color}`}>
                {currentBadge.label}
              </span>
            </div>
            <div className="text-[10px] text-slate-400 font-mono flex items-center gap-2">
              <span>Horizon Commerce LLC (UEI: NY9AHGK2BBZ7)</span>
              <span>•</span>
              <span className="text-cyanCore">NoorGenX Ecosystem</span>
            </div>
          </div>
        </div>

        <div className="hidden md:flex items-center gap-6 text-xs font-mono text-slate-300">
          <div className="flex items-center gap-1.5 text-noorEmerald">
            <ShieldCheck className="w-4 h-4 text-noorEmerald" />
            <span>Anti-Simulation Gate: ACTIVE</span>
          </div>
          <div className="text-slate-400">
            Target: <span className="text-slate-200 font-semibold">MEN1 / KMT2A Escape</span>
          </div>
        </div>
      </header>

      {/* Main 3-Panel Body */}
      <div className="flex flex-1 overflow-hidden">
        {/* Left Navigation Bar */}
        <aside className="w-60 border-r border-convexBorder bg-slateElevated/80 p-3 flex flex-col justify-between shrink-0">
          <div className="space-y-1">
            <div className="px-3 py-2 text-[10px] font-mono font-bold uppercase tracking-wider text-slate-500">
              Cockpit Modules
            </div>

            <button
              onClick={() => setActiveNav('dataset_atlas')}
              className={`w-full neu-button p-2.5 rounded-lg flex items-center gap-2.5 text-xs font-medium ${
                activeNav === 'dataset_atlas' ? 'text-noorEmerald border-noorEmerald bg-slate-800/80' : 'text-slate-300 border-transparent'
              }`}
            >
              <Database className="w-4 h-4 text-noorEmerald" />
              <span>Dataset Atlas</span>
            </button>

            <button
              onClick={() => setActiveNav('state_space')}
              className={`w-full neu-button p-2.5 rounded-lg flex items-center gap-2.5 text-xs font-medium ${
                activeNav === 'state_space' ? 'text-noorEmerald border-noorEmerald bg-slate-800/80' : 'text-slate-300 border-transparent'
              }`}
            >
              <GitBranch className="w-4 h-4 text-cyanCore" />
              <span>State Space (S₁..S₅)</span>
            </button>

            <button
              onClick={() => setActiveNav('target_discovery')}
              className={`w-full neu-button p-2.5 rounded-lg flex items-center gap-2.5 text-xs font-medium ${
                activeNav === 'target_discovery' ? 'text-noorEmerald border-noorEmerald bg-slate-800/80' : 'text-slate-300 border-transparent'
              }`}
            >
              <Target className="w-4 h-4 text-amber-400" />
              <span>Target Discovery</span>
            </button>

            <button
              onClick={() => setActiveNav('virtual_lab')}
              className={`w-full neu-button p-2.5 rounded-lg flex items-center gap-2.5 text-xs font-medium ${
                activeNav === 'virtual_lab' ? 'text-noorEmerald border-noorEmerald bg-slate-800/80' : 'text-slate-300 border-transparent'
              }`}
            >
              <FlaskConical className="w-4 h-4 text-noorEmerald" />
              <span>Virtual Lab (Q-Matrix)</span>
            </button>

            <button
              onClick={() => setActiveNav('model_arena')}
              className={`w-full neu-button p-2.5 rounded-lg flex items-center gap-2.5 text-xs font-medium ${
                activeNav === 'model_arena' ? 'text-noorEmerald border-noorEmerald bg-slate-800/80' : 'text-slate-300 border-transparent'
              }`}
            >
              <Cpu className="w-4 h-4 text-cyanCore" />
              <span>Model Arena</span>
            </button>

            <button
              onClick={() => setActiveNav('evidence_graph')}
              className={`w-full neu-button p-2.5 rounded-lg flex items-center gap-2.5 text-xs font-medium ${
                activeNav === 'evidence_graph' ? 'text-noorEmerald border-noorEmerald bg-slate-800/80' : 'text-slate-300 border-transparent'
              }`}
            >
              <Share2 className="w-4 h-4 text-emerald-400" />
              <span>Why-Graph (E₁..E₆)</span>
            </button>
            <button
              onClick={() => setActiveNav('white_paper')}
              className={`w-full neu-button p-2.5 rounded-lg flex items-center gap-2.5 text-xs font-medium ${
                activeNav === 'white_paper' ? 'text-noorEmerald border-noorEmerald bg-slate-800/80' : 'text-slate-300 border-transparent'
              }`}
            >
              <FileText className="w-4 h-4 text-cyanCore" />
              <span>White Paper Study</span>
            </button>
          </div>

          <div className="neu-inset p-3 rounded-lg text-[10px] font-mono text-slate-400 space-y-1">
            <div className="text-noorEmerald font-bold">Motto:</div>
            <div>"No cancer left behind. Every patient has a cure."</div>
          </div>
        </aside>

        {/* Center Workspace */}
        <main className="flex-1 p-5 overflow-y-auto space-y-5">
          {/* Workspace Tabs Header */}
          <div className="flex items-center gap-2 border-b border-convexBorder pb-3">
            <button
              onClick={() => setActiveTab('simulator')}
              className={`px-4 py-2 rounded-lg text-xs font-semibold neu-button ${
                activeTab === 'simulator' ? 'text-noorEmerald border-noorEmerald bg-slate-800/80' : 'text-slate-400 border-convexBorder'
              }`}
            >
              Q-Matrix ODE Simulator
            </button>
            <button
              onClick={() => setActiveTab('umap')}
              className={`px-4 py-2 rounded-lg text-xs font-semibold neu-button ${
                activeTab === 'umap' ? 'text-cyanCore border-cyanCore bg-slate-800/80' : 'text-slate-400 border-convexBorder'
              }`}
            >
              Single-Cell UMAP Atlas
            </button>
            <button
              onClick={() => { setActiveTab('synergy'); setActiveNav('virtual_lab'); }}
              className={`px-4 py-2 rounded-lg text-xs font-semibold neu-button ${
                activeTab === 'synergy' ? 'text-noorEmerald border-noorEmerald bg-slate-800/80' : 'text-slate-400 border-convexBorder'
              }`}
            >
              2D Bliss Synergy Surface
            </button>
            <button
              onClick={() => { setActiveTab('vcf'); setActiveNav('virtual_lab'); }}
              className={`px-4 py-2 rounded-lg text-xs font-semibold neu-button ${
                activeTab === 'vcf' ? 'text-cyanCore border-cyanCore bg-slate-800/80' : 'text-slate-400 border-convexBorder'
              }`}
            >
              Patient VCF Ingestion
            </button>
            <button
              onClick={() => { setActiveTab('pde'); setActiveNav('virtual_lab'); }}
              className={`px-4 py-2 rounded-lg text-xs font-semibold neu-button ${
                activeTab === 'pde' ? 'text-noorEmerald border-noorEmerald bg-slate-800/80' : 'text-slate-400 border-convexBorder'
              }`}
            >
              3D Multiscale PDE Mesh
            </button>
            <button
              onClick={() => { setActiveTab('paper'); setActiveNav('white_paper'); }}
              className={`px-4 py-2 rounded-lg text-xs font-semibold neu-button ${
                activeTab === 'paper' || activeNav === 'white_paper' ? 'text-noorEmerald border-noorEmerald bg-slate-800/80' : 'text-slate-400 border-convexBorder'
              }`}
            >
              Technical White Paper
            </button>
            <button
              onClick={() => { setActiveTab('biohub'); setActiveNav('virtual_lab'); }}
              className={`px-4 py-2 rounded-lg text-xs font-semibold neu-button ${
                activeTab === 'biohub' ? 'text-violet-300 border-violet-400 bg-slate-800/80' : 'text-slate-400 border-convexBorder'
              }`}
            >
              🛰️ Bio-Hub &amp; CellGemma
            </button>
          </div>

          {/* Active Tab View */}
          {activeTab === 'biohub' ? (
            <NoorGenXHubTab
              config={{
                appTitle: 'CellNoor Stem Cell & AML Escape (stemcells.noorgenx.com)',
                defaultGene: 'MEN1',
                defaultCondition: 'acute myeloid leukemia',
                defaultDrug: 'gilteritinib',
                defaultAdapter: 'beataml',
                diseaseContext: 'Human Leukemic Stem Cell (KMT2A / MEN1 / FLT3-ITD Differentiation Block)',
                baselineSentence: 'MEN1 KMT2A HOXA9 MEIS1 FLT3 MYC BCL2 CD34 PROM1 MCL1 BIRC5',
                targetUp: ['CD11B', 'CD14', 'CEBPA', 'CDKN1A', 'GPNMB'],
                targetDown: ['HOXA9', 'MEIS1', 'MYC', 'FLT3', 'BCL2'],
                candidates: [
                  { name: 'Revumenib (Menin Inhibitor)', concentration: '1uM' },
                  { name: 'Gilteritinib', smiles: 'CCC1=C(N=C(C(=N1)C(=O)N)NC2=CC(=C(C=C2)N3CCC(CC3)N4CCN(CC4)C)OC)NC5CCOCC5', concentration: '1uM' },
                  { name: 'Venetoclax', smiles: 'CC1(CCC(=C(C1)C2=CC=C(C=C2)Cl)CN3CCN(CC3)C4=CC=C(C=C4)C(=O)NS(=O)(=O)C5=CC(=C(C=C5)NCC6CCOCC6)[N+](=O)[O-])C', concentration: '1uM' },
                  { name: 'Azacitidine', smiles: 'NC1=NC(=O)N(C=N1)C2OC(CO)C(O)C2O', concentration: '5uM' },
                  { name: 'Doxorubicin (Cardiotox Control)', smiles: 'CC1C(C(CC(O1)OC2CC(CC3=C2C(=C4C(=C3O)C(=O)C5=C(C4=O)C=CC=C5OC)O)(C(=O)CO)O)N)O', concentration: '1uM' },
                ],
              }}
            />
          ) : activeNav === 'white_paper' || activeTab === 'paper' ? (
            <WhitePaperStudy />
          ) : activeTab === 'synergy' ? (
            <SynergyHeatmapViewer />
          ) : activeTab === 'vcf' ? (
            <div className="space-y-6">
              <PatientReportIngestion />
              <PatientVcfUploader onIngestComplete={handleIngestComplete} />
            </div>
          ) : activeTab === 'pde' ? (
            <MultiscalePDEViewer />
          ) : (
            <>
              {activeTab === 'simulator' && (
                <QMatrixSimulator
                  onSimulateUpdate={(data) => setSimData(data)}
                  initialFractions={twinConfig?.initialFractions}
                  initialDrugs={twinConfig?.initialDrugs}
                />
              )}
              {activeTab === 'umap' && (
                <UmapProjection />
              )}
              {activeTab === 'dock' && (
                <MolecularDockViewer />
              )}
            </>
          )}
        </main>

        {/* Right Insight Panel ("Noor Light") */}
        <NoorLightPanel simData={simData} />
      </div>
    </div>
  );
}
