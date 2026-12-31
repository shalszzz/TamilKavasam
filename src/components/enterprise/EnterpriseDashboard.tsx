import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  BarChart3,
  Building2,
  CheckCircle2,
  Flame,
  History,
  LayoutDashboard,
  LogOut,
  ShieldCheck,
  Wrench,
} from 'lucide-react';
import { getInitialEnterpriseData } from '../../services/testingEngine';
import {
  BreakTestRun,
  EnterpriseNavTab,
  FactualTestRun,
  UserSession,
} from '../../types';
import { BrandLogo } from '../common/BrandLogo';
import { BreakTestingView } from './BreakTestingView';
import { EnterpriseAnalyticsView } from './EnterpriseAnalyticsView';
import { FactualTestingView } from './FactualTestingView';

interface EnterpriseDashboardProps {
  user: UserSession;
  onLogout: () => void;
}

export const EnterpriseDashboard: React.FC<EnterpriseDashboardProps> = ({
  user,
  onLogout,
}) => {
  const initialData = useMemo(() => getInitialEnterpriseData(), []);

  const [activeTab, setActiveTab] = useState<EnterpriseNavTab>('overview');
  const [factualRuns, setFactualRuns] = useState<FactualTestRun[]>(initialData.factualRuns);
  const [breakRuns, setBreakRuns] = useState<BreakTestRun[]>(initialData.breakRuns);

  const [selectedFactualRun, setSelectedFactualRun] = useState<FactualTestRun | null>(
    initialData.factualRuns[0] ?? null
  );
  const [selectedBreakRun, setSelectedBreakRun] = useState<BreakTestRun | null>(
    initialData.breakRuns[0] ?? null
  );

  const navItems: Array<{ id: EnterpriseNavTab; label: string; icon: React.ReactNode }> = [
    { id: 'overview', label: 'Overview', icon: <LayoutDashboard className="h-4 w-4" /> },
    { id: 'factual-testing', label: 'Factual Testing', icon: <ShieldCheck className="h-4 w-4" /> },
    { id: 'break-testing', label: 'Break Testing', icon: <Flame className="h-4 w-4" /> },
    { id: 'failure-analysis', label: 'Failure Analysis', icon: <Wrench className="h-4 w-4" /> },
    { id: 'analytics', label: 'Analytics', icon: <BarChart3 className="h-4 w-4" /> },
    { id: 'test-history', label: 'Test History', icon: <History className="h-4 w-4" /> },
  ];

  // Retraining priority aggregation for Failure Analysis tab
  const retrainingDiagnostics = useMemo(() => {
    const domainStats = new Map<
      string,
      { domain: string; failed: number; total: number; topReason: string }
    >();

    factualRuns.forEach((run) => {
      const curr = domainStats.get(run.domainName) ?? {
        domain: run.domainName,
        failed: 0,
        total: 0,
        topReason: run.results.find((r) => !r.matched)?.ambiguityNote ?? 'Ambiguous edge phrasing',
      };
      curr.failed += run.failedCount;
      curr.total += run.totalQuestions;
      domainStats.set(run.domainName, curr);
    });

    return Array.from(domainStats.values())
      .map((d) => ({
        ...d,
        failureRate: Number(((d.failed / d.total) * 100).toFixed(1)),
      }))
      .sort((a, b) => b.failureRate - a.failureRate);
  }, [factualRuns]);

  const latestAccuracy = factualRuns[0]?.accuracyPercent ?? 0;
  const latestBreakRate = breakRuns[0]?.breakRatePercent ?? 0;

  return (
    <div className="min-h-screen bg-[#060913] text-slate-100 flex flex-col lg:flex-row">
      {/* Sidebar */}
      <aside className="w-full lg:w-64 shrink-0 border-b lg:border-b-0 lg:border-r border-slate-800/80 bg-[#0B101E] flex flex-col justify-between">
        <div>
          <div className="px-5 py-5 border-b border-slate-800/80">
            <BrandLogo />
            <div className="mt-3 inline-flex items-center gap-1.5 rounded-md border border-violet-500/30 bg-violet-500/10 px-2.5 py-1 text-[11px] font-semibold text-violet-300">
              <Building2 className="h-3 w-3" />
              {user.organization ?? 'ENTERPRISE SUITE'}
            </div>
          </div>

          <nav className="p-3 space-y-1 flex lg:flex-col overflow-x-auto gap-1 lg:gap-0">
            {navItems.map((item) => {
              const active = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  onClick={() => setActiveTab(item.id)}
                  className={`flex items-center gap-3 rounded-lg px-3.5 py-2.5 text-sm font-medium transition whitespace-nowrap cursor-pointer ${
                    active
                      ? 'bg-violet-600/15 text-violet-300 border border-violet-500/30'
                      : 'text-slate-400 hover:bg-slate-800/50 hover:text-slate-200 border border-transparent'
                  }`}
                >
                  {item.icon}
                  {item.label}
                </button>
              );
            })}
          </nav>
        </div>

        <div className="hidden lg:block p-4 border-t border-slate-800/80">
          <div className="mb-3 px-1">
            <div className="text-sm font-medium text-white truncate">{user.name}</div>
            <div className="text-xs text-slate-400 truncate">{user.email}</div>
          </div>
          <button
            onClick={onLogout}
            className="w-full flex items-center justify-center gap-2 rounded-lg border border-slate-800 bg-[#060913] px-3 py-2 text-xs font-medium text-slate-300 hover:border-red-500/40 hover:text-red-400 transition cursor-pointer"
          >
            <LogOut className="h-3.5 w-3.5" />
            Sign Out
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 p-6 lg:p-8 overflow-y-auto">
        <div className="mx-auto max-w-6xl space-y-6">
          {/* Header */}
          <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-800/80 pb-4">
            <div>
              <h1 className="text-2xl font-bold text-white">
                {navItems.find((n) => n.id === activeTab)?.label}
              </h1>
              <p className="text-sm text-slate-400">
                Enterprise LLM Factual Auditing, Break Testing &amp; Retraining Diagnostics
              </p>
            </div>
            <button
              onClick={onLogout}
              className="lg:hidden rounded-lg border border-slate-800 px-3 py-1.5 text-xs text-slate-300 hover:text-red-400"
            >
              Sign Out
            </button>
          </div>

          {/* TAB: OVERVIEW */}
          {activeTab === 'overview' && (
            <div className="space-y-6">
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                <div className="rounded-xl border border-slate-800 bg-[#0B101E] p-5">
                  <div className="text-xs text-slate-400">Latest Factual Accuracy</div>
                  <div className="mt-2 text-3xl font-bold text-emerald-400">{latestAccuracy}%</div>
                </div>
                <div className="rounded-xl border border-slate-800 bg-[#0B101E] p-5">
                  <div className="text-xs text-slate-400">Latest Break Rate</div>
                  <div className="mt-2 text-3xl font-bold text-red-400">{latestBreakRate}%</div>
                </div>
                <div className="rounded-xl border border-slate-800 bg-[#0B101E] p-5">
                  <div className="text-xs text-slate-400">100-Q Audits Completed</div>
                  <div className="mt-2 text-3xl font-bold text-white">{factualRuns.length}</div>
                </div>
                <div className="rounded-xl border border-slate-800 bg-[#0B101E] p-5">
                  <div className="text-xs text-slate-400">Break Test Suites</div>
                  <div className="mt-2 text-3xl font-bold text-violet-400">{breakRuns.length}</div>
                </div>
              </div>

              <div className="grid gap-6 md:grid-cols-2">
                <div className="rounded-2xl border border-slate-800 bg-[#0B101E] p-6 flex flex-col justify-between">
                  <div>
                    <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-violet-400 uppercase tracking-wider">
                      <ShieldCheck className="h-4 w-4" /> Factual Reliability Testing
                    </span>
                    <h2 className="mt-2 text-lg font-bold text-white">
                      100-Question Ambiguity Audit
                    </h2>
                    <p className="mt-1.5 text-sm text-slate-400">
                      Send 100 domain-specific ambiguous questions to your target LLM, normalize
                      responses, and diff against ground-truth answers.
                    </p>
                  </div>
                  <button
                    onClick={() => setActiveTab('factual-testing')}
                    className="mt-5 w-fit rounded-lg bg-violet-600 px-4 py-2 text-sm font-semibold text-white hover:bg-violet-500 transition cursor-pointer"
                  >
                    Open Factual Testing
                  </button>
                </div>

                <div className="rounded-2xl border border-slate-800 bg-[#0B101E] p-6 flex flex-col justify-between">
                  <div>
                    <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-red-400 uppercase tracking-wider">
                      <Flame className="h-4 w-4" /> AI Break Test
                    </span>
                    <h2 className="mt-2 text-lg font-bold text-white">
                      50–100 Adversarial Perturbation Suite
                    </h2>
                    <p className="mt-1.5 text-sm text-slate-400">
                      Probe consistency with lexical changes, paraphrasing, cliff-bisection, and
                      contextual shifts to compute your model&apos;s Break Rate.
                    </p>
                  </div>
                  <button
                    onClick={() => setActiveTab('break-testing')}
                    className="mt-5 w-fit rounded-lg bg-red-600 px-4 py-2 text-sm font-semibold text-white hover:bg-red-500 transition cursor-pointer"
                  >
                    Open Break Testing
                  </button>
                </div>
              </div>

              <EnterpriseAnalyticsView factualRuns={factualRuns} breakRuns={breakRuns} />
            </div>
          )}

          {/* TAB: FACTUAL TESTING */}
          {activeTab === 'factual-testing' && (
            <FactualTestingView
              latestRun={selectedFactualRun}
              onRunComplete={(run) => {
                setFactualRuns((prev) => [run, ...prev]);
                setSelectedFactualRun(run);
              }}
            />
          )}

          {/* TAB: BREAK TESTING */}
          {activeTab === 'break-testing' && (
            <BreakTestingView
              latestRun={selectedBreakRun}
              onRunComplete={(run) => {
                setBreakRuns((prev) => [run, ...prev]);
                setSelectedBreakRun(run);
              }}
            />
          )}

          {/* TAB: FAILURE ANALYSIS */}
          {activeTab === 'failure-analysis' && (
            <div className="space-y-6">
              <div className="rounded-2xl border border-slate-800 bg-[#0B101E] p-6">
                <h2 className="text-base font-bold text-white">
                  Retraining Priority &amp; Domain Vulnerability Diagnostics
                </h2>
                <p className="text-xs text-slate-400 mt-1">
                  Domains ranked by factual failure rate to guide targeted fine-tuning and RAG
                  grounding.
                </p>

                <div className="mt-5 space-y-3">
                  {retrainingDiagnostics.map((d) => (
                    <div
                      key={d.domain}
                      className="rounded-xl border border-slate-800 bg-[#060913] p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                    >
                      <div className="space-y-1">
                        <div className="flex items-center gap-2">
                          <span className="text-sm font-semibold text-white">{d.domain}</span>
                          {d.failureRate >= 25 ? (
                            <span className="inline-flex items-center gap-1 rounded bg-red-500/15 px-2 py-0.5 text-[11px] font-semibold text-red-400">
                              <AlertTriangle className="h-3 w-3" /> Retraining Required
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1 rounded bg-emerald-500/15 px-2 py-0.5 text-[11px] font-semibold text-emerald-400">
                              <CheckCircle2 className="h-3 w-3" /> Acceptable Tolerance
                            </span>
                          )}
                        </div>
                        <p className="text-xs text-slate-400">
                          Primary Failure Pattern: <span className="text-slate-300">{d.topReason}</span>
                        </p>
                      </div>
                      <div className="text-right shrink-0">
                        <div className="text-xl font-bold text-red-400">{d.failureRate}%</div>
                        <div className="text-[11px] font-mono text-slate-500">
                          {d.failed} / {d.total} failed
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* TAB: ANALYTICS */}
          {activeTab === 'analytics' && (
            <EnterpriseAnalyticsView factualRuns={factualRuns} breakRuns={breakRuns} />
          )}

          {/* TAB: TEST HISTORY */}
          {activeTab === 'test-history' && (
            <div className="space-y-6">
              <div className="rounded-2xl border border-slate-800 bg-[#0B101E] overflow-hidden">
                <div className="border-b border-slate-800 px-6 py-4">
                  <h3 className="text-sm font-semibold text-white">
                    Factual Reliability Audit Runs (100 Questions)
                  </h3>
                </div>
                <div className="divide-y divide-slate-800/80">
                  {factualRuns.map((run) => (
                    <div
                      key={run.id}
                      className="px-6 py-4 flex flex-wrap items-center justify-between gap-4 hover:bg-slate-800/30"
                    >
                      <div>
                        <div className="text-sm font-semibold text-white">
                          {run.modelName} — {run.domainName}
                        </div>
                        <div className="text-xs text-slate-400 mt-0.5">
                          {new Date(run.timestamp).toLocaleString()} · {run.verifiedCount}/
                          {run.totalQuestions} verified
                        </div>
                      </div>
                      <div className="flex items-center gap-4">
                        <span className="text-sm font-bold text-emerald-400">
                          {run.accuracyPercent}% Accuracy
                        </span>
                        <button
                          onClick={() => {
                            setSelectedFactualRun(run);
                            setActiveTab('factual-testing');
                          }}
                          className="rounded-lg border border-slate-700 bg-slate-900 px-3 py-1.5 text-xs font-medium text-slate-200 hover:border-blue-500/50 cursor-pointer"
                        >
                          Inspect 100-Q Table
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              <div className="rounded-2xl border border-slate-800 bg-[#0B101E] overflow-hidden">
                <div className="border-b border-slate-800 px-6 py-4">
                  <h3 className="text-sm font-semibold text-white">AI Break Test Runs</h3>
                </div>
                <div className="divide-y divide-slate-800/80">
                  {breakRuns.map((run) => (
                    <div
                      key={run.id}
                      className="px-6 py-4 flex flex-wrap items-center justify-between gap-4 hover:bg-slate-800/30"
                    >
                      <div className="max-w-xl">
                        <div className="text-sm font-semibold text-white">
                          {run.modelName} — {run.totalVariations} Variations
                        </div>
                        <div className="text-xs text-slate-400 mt-0.5 truncate">
                          {run.standardQuestion}
                        </div>
                      </div>
                      <div className="flex items-center gap-4">
                        <span className="text-sm font-bold text-red-400">
                          {run.breakRatePercent}% Break Rate
                        </span>
                        <button
                          onClick={() => {
                            setSelectedBreakRun(run);
                            setActiveTab('break-testing');
                          }}
                          className="rounded-lg border border-slate-700 bg-slate-900 px-3 py-1.5 text-xs font-medium text-slate-200 hover:border-red-500/50 cursor-pointer"
                        >
                          Inspect Contradictions
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}
        </div>
      </main>
    </div>
  );
};
