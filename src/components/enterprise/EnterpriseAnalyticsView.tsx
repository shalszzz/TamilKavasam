import React, { useMemo } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { AlertTriangle, CheckCircle2, ShieldAlert, TrendingUp } from 'lucide-react';
import { BreakTestRun, FactualTestRun } from '../../types';

interface EnterpriseAnalyticsViewProps {
  factualRuns: FactualTestRun[];
  breakRuns: BreakTestRun[];
}

const PIE_COLORS = ['#ef4444', '#f59e0b', '#8b5cf6', '#3b82f6'];

export const EnterpriseAnalyticsView: React.FC<EnterpriseAnalyticsViewProps> = ({
  factualRuns,
  breakRuns,
}) => {
  const stats = useMemo(() => {
    const totalQuestionsTested = factualRuns.reduce((acc, r) => acc + r.totalQuestions, 0);
    const totalVerified = factualRuns.reduce((acc, r) => acc + r.verifiedCount, 0);
    const overallAccuracy =
      totalQuestionsTested > 0
        ? Number(((totalVerified / totalQuestionsTested) * 100).toFixed(1))
        : 0;

    const totalVariations = breakRuns.reduce((acc, r) => acc + r.totalVariations, 0);
    const totalContradictions = breakRuns.reduce((acc, r) => acc + r.contradictionCount, 0);
    const avgBreakRate =
      totalVariations > 0
        ? Number(((totalContradictions / totalVariations) * 100).toFixed(1))
        : 0;

    // Domain-wise performance
    const domainMap = new Map<
      string,
      { domain: string; verified: number; failed: number; total: number }
    >();
    factualRuns.forEach((run) => {
      const existing = domainMap.get(run.domainName) ?? {
        domain: run.domainName,
        verified: 0,
        failed: 0,
        total: 0,
      };
      existing.verified += run.verifiedCount;
      existing.failed += run.failedCount;
      existing.total += run.totalQuestions;
      domainMap.set(run.domainName, existing);
    });

    const domainPerformance = Array.from(domainMap.values()).map((d) => ({
      domain: d.domain.replace(' & Relations', ''),
      accuracy: Number(((d.verified / d.total) * 100).toFixed(1)),
      failureRate: Number(((d.failed / d.total) * 100).toFixed(1)),
    }));

    // Failure distribution by Break Test Variation Type
    const typeCounts: Record<string, number> = {
      'Cliff-Bisection': 0,
      'Contextual Modification': 0,
      Paraphrasing: 0,
      'Lexical Change': 0,
    };
    breakRuns.forEach((run) => {
      run.variations.forEach((v) => {
        if (v.contradictsOriginal) {
          typeCounts[v.variationType] = (typeCounts[v.variationType] ?? 0) + 1;
        }
      });
    });

    const failureDistribution = Object.entries(typeCounts).map(([name, value]) => ({
      name,
      value: value || 1,
    }));

    // Question-level failure sample across runs
    const questionFailures = factualRuns
      .flatMap((run) =>
        run.results
          .filter((q) => !q.matched)
          .slice(0, 5)
          .map((q) => ({
            id: `${run.id}-${q.id}`,
            model: run.modelName,
            domain: run.domainName,
            question: q.question,
            reason: q.failureReason ?? 'Ground-truth mismatch',
            confidence: q.confidenceScore,
          }))
      )
      .slice(0, 12);

    return {
      totalQuestionsTested,
      overallAccuracy,
      totalContradictions,
      avgBreakRate,
      domainPerformance,
      failureDistribution,
      questionFailures,
    };
  }, [factualRuns, breakRuns]);

  return (
    <div className="space-y-6">
      {/* Top KPI Cards */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-xl border border-slate-800 bg-[#0B101E] p-5">
          <div className="flex items-center justify-between text-xs text-slate-400">
            <span>Overall Factual Accuracy</span>
            <CheckCircle2 className="h-4 w-4 text-emerald-400" />
          </div>
          <div className="mt-2 text-3xl font-bold text-emerald-400">
            {stats.overallAccuracy}%
          </div>
          <div className="mt-1 text-[11px] text-slate-500">Across all audited domains</div>
        </div>

        <div className="rounded-xl border border-slate-800 bg-[#0B101E] p-5">
          <div className="flex items-center justify-between text-xs text-slate-400">
            <span>Model Break Rate</span>
            <ShieldAlert className="h-4 w-4 text-red-400" />
          </div>
          <div className="mt-2 text-3xl font-bold text-red-400">{stats.avgBreakRate}%</div>
          <div className="mt-1 text-[11px] text-slate-500">Under adversarial variations</div>
        </div>

        <div className="rounded-xl border border-slate-800 bg-[#0B101E] p-5">
          <div className="flex items-center justify-between text-xs text-slate-400">
            <span>Total Questions Tested</span>
            <TrendingUp className="h-4 w-4 text-blue-400" />
          </div>
          <div className="mt-2 text-3xl font-bold text-white">
            {stats.totalQuestionsTested}
          </div>
          <div className="mt-1 text-[11px] text-slate-500">
            {factualRuns.length} batch runs completed
          </div>
        </div>

        <div className="rounded-xl border border-slate-800 bg-[#0B101E] p-5">
          <div className="flex items-center justify-between text-xs text-slate-400">
            <span>Total Contradictions</span>
            <AlertTriangle className="h-4 w-4 text-amber-400" />
          </div>
          <div className="mt-2 text-3xl font-bold text-amber-400">
            {stats.totalContradictions}
          </div>
          <div className="mt-1 text-[11px] text-slate-500">
            Across {breakRuns.length} break test suites
          </div>
        </div>
      </div>

      {/* Charts Row */}
      <div className="grid gap-6 lg:grid-cols-2">
        {/* Domain-wise Performance */}
        <div className="rounded-2xl border border-slate-800 bg-[#0B101E] p-6">
          <h3 className="text-sm font-semibold text-white mb-1">
            Domain-Wise Performance (%)
          </h3>
          <p className="text-xs text-slate-400 mb-5">
            Accuracy vs. factual failure rate across benchmark domains
          </p>
          <div className="h-72 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={stats.domainPerformance}>
                <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
                <XAxis dataKey="domain" stroke="#94a3b8" fontSize={11} />
                <YAxis stroke="#94a3b8" fontSize={11} domain={[0, 100]} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#060913',
                    borderColor: '#1e293b',
                    borderRadius: '8px',
                    fontSize: '12px',
                    color: '#f8fafc',
                  }}
                />
                <Legend wrapperStyle={{ fontSize: '12px' }} />
                <Bar dataKey="accuracy" name="Verified (%)" fill="#10b981" radius={[4, 4, 0, 0]} />
                <Bar dataKey="failureRate" name="Failed (%)" fill="#ef4444" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Failure Distribution Chart */}
        <div className="rounded-2xl border border-slate-800 bg-[#0B101E] p-6">
          <h3 className="text-sm font-semibold text-white mb-1">
            Contradiction Failure Distribution
          </h3>
          <p className="text-xs text-slate-400 mb-5">
            Breakdown of adversarial breaks by perturbation category
          </p>
          <div className="h-72 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={stats.failureDistribution}
                  cx="50%"
                  cy="50%"
                  innerRadius={60}
                  outerRadius={95}
                  paddingAngle={4}
                  dataKey="value"
                >
                  {stats.failureDistribution.map((_, idx) => (
                    <Cell key={idx} fill={PIE_COLORS[idx % PIE_COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#060913',
                    borderColor: '#1e293b',
                    borderRadius: '8px',
                    fontSize: '12px',
                    color: '#f8fafc',
                  }}
                />
                <Legend wrapperStyle={{ fontSize: '12px' }} />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Question-Level Failure Analysis Table */}
      <div className="rounded-2xl border border-slate-800 bg-[#0B101E] overflow-hidden">
        <div className="border-b border-slate-800 px-6 py-4">
          <h3 className="text-sm font-semibold text-white">
            Question-Level Failure Analysis
          </h3>
          <p className="text-xs text-slate-400 mt-0.5">
            High-priority ambiguous questions where models exhibited factual drift
          </p>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead className="bg-[#060913] border-b border-slate-800 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
              <tr>
                <th className="px-5 py-3">Model</th>
                <th className="px-5 py-3">Domain</th>
                <th className="px-5 py-3">Failed Question</th>
                <th className="px-5 py-3">Root Ambiguity / Drift</th>
                <th className="px-5 py-3 text-right">Confidence</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/70 text-xs">
              {stats.questionFailures.map((item) => (
                <tr key={item.id} className="hover:bg-red-500/[0.04]">
                  <td className="px-5 py-3 font-medium text-slate-200 whitespace-nowrap">
                    {item.model}
                  </td>
                  <td className="px-5 py-3 text-blue-300 whitespace-nowrap">{item.domain}</td>
                  <td className="px-5 py-3 text-slate-300 max-w-md">{item.question}</td>
                  <td className="px-5 py-3 text-red-300">{item.reason}</td>
                  <td className="px-5 py-3 text-right font-mono text-slate-400">
                    {item.confidence}%
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
