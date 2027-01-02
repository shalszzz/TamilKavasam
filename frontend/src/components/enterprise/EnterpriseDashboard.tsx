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
    <div className="min-h-screen lg:h-screen lg:overflow-hidden bg-[#F7F5F0] text-[#111827] flex flex-col lg:flex-row">
      {/* Sidebar */}
      <aside className="w-full lg:w-64 lg:h-full lg:overflow-y-auto shrink-0 border-b-2 lg:border-b-0 lg:border-r-2 border-[#111827] bg-white flex flex-col justify-between">
        <div>
          <div className="px-5 py-5 border-b-2 border-[#111827]">
            <BrandLogo />
            <div className="nb-badge mt-3 inline-flex items-center gap-1.5 bg-[#EDE9FE] px-2.5 py-1 text-[11px] text-[#5B21B6]">
              <Building2 className="h-3 w-3 stroke-[2.5]" />
              {user.organization ?? 'ENTERPRISE SUITE'}
            </div>
          </div>

          <nav className="p-3 space-y-1.5 flex lg:flex-col overflow-x-auto gap-2 lg:gap-0">
            {navItems.map((item) => {
              const active = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  onClick={() => setActiveTab(item.id)}
                  className={`flex items-center gap-3 rounded-lg px-3.5 py-2.5 text-sm font-bold transition whitespace-nowrap cursor-pointer border-2 ${
                    active
                      ? 'bg-[#7C3AED] text-white border-[#111827] shadow-[3px_3px_0px_#111827]'
                      : 'text-[#374151] hover:bg-[#EFECE4] hover:text-[#111827] border-transparent'
                  }`}
                >
                  {item.icon}
                  {item.label}
                </button>
              );
            })}
          </nav>
        </div>

        <div className="hidden lg:block p-4 border-t-2 border-[#111827] bg-[#F7F5F0]">
          <div className="mb-3 px-1">
            <div className="text-sm font-extrabold text-[#111827] truncate">{user.name}</div>
            <div className="text-xs font-medium text-[#4B5563] truncate">{user.email}</div>
          </div>
          <button
            onClick={onLogout}
            className="nb-btn w-full flex items-center justify-center gap-2 bg-white px-3 py-2 text-xs text-[#111827] hover:bg-[#FECACA] hover:text-[#991B1B]"
          >
            <LogOut className="h-3.5 w-3.5 stroke-[2.5]" />
            Sign Out
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 lg:h-full p-6 lg:p-8 overflow-y-auto">
        <div className="mx-auto max-w-6xl space-y-6">
          {/* Header */}
          <div className="flex flex-wrap items-center justify-between gap-4 border-b-2 border-[#111827] pb-4">
            <div>
              <h1 className="text-2xl font-extrabold text-[#111827]">
                {navItems.find((n) => n.id === activeTab)?.label}
              </h1>
              <p className="text-sm font-medium text-[#4B5563]">
                Enterprise LLM Factual Auditing, Break Testing &amp; Retraining Diagnostics
              </p>
            </div>
            <button
              onClick={onLogout}
              className="nb-btn lg:hidden bg-white px-3 py-1.5 text-xs text-[#111827]"
            >
              Sign Out
            </button>
          </div>

          {/* TAB: OVERVIEW */}
          {activeTab === 'overview' && (
            <div className="space-y-6">
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                <div className="nb-card p-5 bg-[#ECFDF5]">
                  <div className="text-xs font-extrabold uppercase tracking-wide text-[#065F46]">
                    Latest Factual Accuracy
                  </div>
                  <div className="mt-2 text-3xl font-extrabold text-[#059669]">{latestAccuracy}%</div>
                </div>
                <div className="nb-card p-5 bg-[#FEF2F2]">
                  <div className="text-xs font-extrabold uppercase tracking-wide text-[#991B1B]">
                    Latest Break Rate
                  </div>
                  <div className="mt-2 text-3xl font-extrabold text-[#DC2626]">{latestBreakRate}%</div>
                </div>
                <div className="nb-card p-5">
                  <div className="text-xs font-extrabold uppercase tracking-wide text-[#4B5563]">
                    100-Q Audits Completed
                  </div>
                  <div className="mt-2 text-3xl font-extrabold text-[#111827]">{factualRuns.length}</div>
                </div>
                <div className="nb-card p-5 bg-[#EDE9FE]">
                  <div className="text-xs font-extrabold uppercase tracking-wide text-[#5B21B6]">
                    Break Test Suites
                  </div>
                  <div className="mt-2 text-3xl font-extrabold text-[#7C3AED]">{breakRuns.length}</div>
                </div>
              </div>

              <div className="grid gap-6 md:grid-cols-2">
                <div className="nb-card-lg p-6 flex flex-col justify-between">
                  <div>
                    <span className="nb-badge inline-flex items-center gap-1.5 bg-[#EDE9FE] px-2.5 py-1 text-xs text-[#5B21B6] uppercase tracking-wider">
                      <ShieldCheck className="h-4 w-4 stroke-[2.5]" /> Factual Reliability Testing
                    </span>
                    <h2 className="mt-3 text-lg font-extrabold text-[#111827]">
                      100-Question Ambiguity Audit
                    </h2>
                    <p className="mt-1.5 text-sm font-medium text-[#4B5563]">
                      Send 100 domain-specific ambiguous questions to your target LLM, normalize
                      responses, and diff against ground-truth answers.
                    </p>
                  </div>
                  <button
                    onClick={() => setActiveTab('factual-testing')}
                    className="nb-btn mt-5 w-fit bg-[#7C3AED] px-4 py-2 text-sm text-white hover:bg-[#6D28D9]"
                  >
                    Open Factual Testing
                  </button>
                </div>

                <div className="nb-card-lg p-6 flex flex-col justify-between">
                  <div>
                    <span className="nb-badge inline-flex items-center gap-1.5 bg-[#FECACA] px-2.5 py-1 text-xs text-[#991B1B] uppercase tracking-wider">
                      <Flame className="h-4 w-4 stroke-[2.5]" /> AI Break Test
                    </span>
                    <h2 className="mt-3 text-lg font-extrabold text-[#111827]">
                      50–100 Adversarial Perturbation Suite
                    </h2>
                    <p className="mt-1.5 text-sm font-medium text-[#4B5563]">
                      Probe consistency with lexical changes, paraphrasing, cliff-bisection, and
                      contextual shifts to compute your model&apos;s Break Rate.
                    </p>
                  </div>
                  <button
                    onClick={() => setActiveTab('break-testing')}
                    className="nb-btn mt-5 w-fit bg-[#DC2626] px-4 py-2 text-sm text-white hover:bg-[#B91C1C]"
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
              <div className="nb-card p-6">
                <h2 className="text-base font-extrabold text-[#111827]">
                  Retraining Priority &amp; Domain Vulnerability Diagnostics
                </h2>
                <p className="text-xs font-medium text-[#4B5563] mt-1">
                  Domains ranked by factual failure rate to guide targeted fine-tuning and RAG
                  grounding.
                </p>

                <div className="mt-5 space-y-3">
                  {retrainingDiagnostics.map((d) => (
                    <div
                      key={d.domain}
                      className="nb-inset p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                    >
                      <div className="space-y-1.5">
                        <div className="flex items-center gap-2.5 flex-wrap">
                          <span className="text-sm font-extrabold text-[#111827]">{d.domain}</span>
                          {d.failureRate >= 25 ? (
                            <span className="nb-badge inline-flex items-center gap-1 bg-[#FECACA] px-2.5 py-0.5 text-[11px] text-[#991B1B]">
                              <AlertTriangle className="h-3 w-3 stroke-[2.5]" /> Retraining Required
                            </span>
                          ) : (
                            <span className="nb-badge inline-flex items-center gap-1 bg-[#A7F3D0] px-2.5 py-0.5 text-[11px] text-[#065F46]">
                              <CheckCircle2 className="h-3 w-3 stroke-[2.5]" /> Acceptable Tolerance
                            </span>
                          )}
                        </div>
                        <p className="text-xs font-medium text-[#4B5563]">
                          Primary Failure Pattern:{' '}
                          <span className="font-bold text-[#111827]">{d.topReason}</span>
                        </p>
                      </div>
                      <div className="text-right shrink-0">
                        <div className="text-xl font-extrabold text-[#DC2626]">{d.failureRate}%</div>
                        <div className="text-[11px] font-mono font-bold text-[#4B5563]">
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
              <div className="nb-card overflow-hidden">
                <div className="border-b-2 border-[#111827] bg-[#EFECE4] px-6 py-4">
                  <h3 className="text-sm font-extrabold text-[#111827]">
                    Factual Reliability Audit Runs (100 Questions)
                  </h3>
                </div>
                <div className="divide-y-2 divide-[#111827]/15">
                  {factualRuns.map((run) => (
                    <div
                      key={run.id}
                      className="px-6 py-4 flex flex-wrap items-center justify-between gap-4 hover:bg-[#F7F5F0]"
                    >
                      <div>
                        <div className="text-sm font-extrabold text-[#111827]">
                          {run.modelName} — {run.domainName}
                        </div>
                        <div className="text-xs font-medium text-[#4B5563] mt-0.5">
                          {new Date(run.timestamp).toLocaleString()} · {run.verifiedCount}/
                          {run.totalQuestions} verified
                        </div>
                      </div>
                      <div className="flex items-center gap-4">
                        <span className="text-sm font-extrabold text-[#059669]">
                          {run.accuracyPercent}% Accuracy
                        </span>
                        <button
                          onClick={() => {
                            setSelectedFactualRun(run);
                            setActiveTab('factual-testing');
                          }}
                          className="nb-btn bg-white px-3 py-1.5 text-xs text-[#111827] hover:bg-[#DBEAFE]"
                        >
                          Inspect 100-Q Table
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              <div className="nb-card overflow-hidden">
                <div className="border-b-2 border-[#111827] bg-[#EFECE4] px-6 py-4">
                  <h3 className="text-sm font-extrabold text-[#111827]">AI Break Test Runs</h3>
                </div>
                <div className="divide-y-2 divide-[#111827]/15">
                  {breakRuns.map((run) => (
                    <div
                      key={run.id}
                      className="px-6 py-4 flex flex-wrap items-center justify-between gap-4 hover:bg-[#F7F5F0]"
                    >
                      <div className="max-w-xl">
                        <div className="text-sm font-extrabold text-[#111827]">
                          {run.modelName} — {run.totalVariations} Variations
                        </div>
                        <div className="text-xs font-medium text-[#4B5563] mt-0.5 truncate">
                          {run.standardQuestion}
                        </div>
                      </div>
                      <div className="flex items-center gap-4">
                        <span className="text-sm font-extrabold text-[#DC2626]">
                          {run.breakRatePercent}% Break Rate
                        </span>
                        <button
                          onClick={() => {
                            setSelectedBreakRun(run);
                            setActiveTab('break-testing');
                          }}
                          className="nb-btn bg-white px-3 py-1.5 text-xs text-[#111827] hover:bg-[#FECACA]"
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
