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

const PIE_COLORS = ['#DC2626', '#F59E0B', '#7C3AED', '#2563EB'];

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
        <div className="nb-card p-5 bg-[#ECFDF5]">
          <div className="flex items-center justify-between text-xs font-extrabold uppercase tracking-wide text-[#065F46]">
            <span>Overall Factual Accuracy</span>
            <CheckCircle2 className="h-4 w-4 text-[#059669] stroke-[2.5]" />
          </div>
          <div className="mt-2 text-3xl font-extrabold text-[#059669]">
            {stats.overallAccuracy}%
          </div>
          <div className="mt-1 text-[11px] font-bold text-[#4B5563]">Across all audited domains</div>
        </div>

        <div className="nb-card p-5 bg-[#FEF2F2]">
          <div className="flex items-center justify-between text-xs font-extrabold uppercase tracking-wide text-[#991B1B]">
            <span>Model Break Rate</span>
            <ShieldAlert className="h-4 w-4 text-[#DC2626] stroke-[2.5]" />
          </div>
          <div className="mt-2 text-3xl font-extrabold text-[#DC2626]">{stats.avgBreakRate}%</div>
          <div className="mt-1 text-[11px] font-bold text-[#4B5563]">Under adversarial variations</div>
        </div>

        <div className="nb-card p-5">
          <div className="flex items-center justify-between text-xs font-extrabold uppercase tracking-wide text-[#4B5563]">
            <span>Total Questions Tested</span>
            <TrendingUp className="h-4 w-4 text-[#2563EB] stroke-[2.5]" />
          </div>
          <div className="mt-2 text-3xl font-extrabold text-[#111827]">
            {stats.totalQuestionsTested}
          </div>
          <div className="mt-1 text-[11px] font-bold text-[#4B5563]">
            {factualRuns.length} batch runs completed
          </div>
        </div>

        <div className="nb-card p-5 bg-[#FFFBEB]">
          <div className="flex items-center justify-between text-xs font-extrabold uppercase tracking-wide text-[#92400E]">
            <span>Total Contradictions</span>
            <AlertTriangle className="h-4 w-4 text-[#D97706] stroke-[2.5]" />
          </div>
          <div className="mt-2 text-3xl font-extrabold text-[#D97706]">
            {stats.totalContradictions}
          </div>
          <div className="mt-1 text-[11px] font-bold text-[#4B5563]">
            Across {breakRuns.length} break test suites
          </div>
        </div>
      </div>

      {/* Charts Row */}
      <div className="grid gap-6 lg:grid-cols-2">
        {/* Domain-wise Performance */}
        <div className="nb-card p-6">
          <h3 className="text-sm font-extrabold text-[#111827] mb-1">
            Domain-Wise Performance (%)
          </h3>
          <p className="text-xs font-medium text-[#4B5563] mb-5">
            Accuracy vs. factual failure rate across benchmark domains
          </p>
          <div className="h-72 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={stats.domainPerformance}>
                <CartesianGrid strokeDasharray="3 3" stroke="#D1D5DB" />
                <XAxis dataKey="domain" stroke="#111827" fontSize={11} fontWeight={700} />
                <YAxis stroke="#111827" fontSize={11} fontWeight={700} domain={[0, 100]} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#FFFFFF',
                    border: '2px solid #111827',
                    boxShadow: '3px 3px 0px #111827',
                    borderRadius: '8px',
                    fontSize: '12px',
                    fontWeight: 700,
                    color: '#111827',
                  }}
                />
                <Legend wrapperStyle={{ fontSize: '12px', fontWeight: 700 }} />
                <Bar
                  dataKey="accuracy"
                  name="Verified (%)"
                  fill="#10B981"
                  stroke="#111827"
                  strokeWidth={2}
                  radius={[4, 4, 0, 0]}
                />
                <Bar
                  dataKey="failureRate"
                  name="Failed (%)"
                  fill="#EF4444"
                  stroke="#111827"
                  strokeWidth={2}
                  radius={[4, 4, 0, 0]}
                />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Failure Distribution Chart */}
        <div className="nb-card p-6">
          <h3 className="text-sm font-extrabold text-[#111827] mb-1">
            Contradiction Failure Distribution
          </h3>
          <p className="text-xs font-medium text-[#4B5563] mb-5">
            Breakdown of adversarial breaks by perturbation category
          </p>
          <div className="h-72 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={stats.failureDistribution}
                  cx="50%"
                  cy="50%"
                  innerRadius={58}
                  outerRadius={94}
                  paddingAngle={4}
                  dataKey="value"
                  stroke="#111827"
                  strokeWidth={2}
                >
                  {stats.failureDistribution.map((_, idx) => (
                    <Cell key={idx} fill={PIE_COLORS[idx % PIE_COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#FFFFFF',
                    border: '2px solid #111827',
                    boxShadow: '3px 3px 0px #111827',
                    borderRadius: '8px',
                    fontSize: '12px',
                    fontWeight: 700,
                    color: '#111827',
                  }}
                />
                <Legend wrapperStyle={{ fontSize: '12px', fontWeight: 700 }} />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Question-Level Failure Analysis Table */}
      <div className="nb-card overflow-hidden">
        <div className="border-b-2 border-[#111827] bg-[#EFECE4] px-6 py-4">
          <h3 className="text-sm font-extrabold text-[#111827]">
            Question-Level Failure Analysis
          </h3>
          <p className="text-xs font-medium text-[#4B5563] mt-0.5">
            High-priority ambiguous questions where models exhibited factual drift
          </p>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead className="bg-[#111827] text-[11px] font-extrabold uppercase tracking-wider text-white">
              <tr>
                <th className="px-5 py-3">Model</th>
                <th className="px-5 py-3">Domain</th>
                <th className="px-5 py-3">Failed Question</th>
                <th className="px-5 py-3">Root Ambiguity / Drift</th>
                <th className="px-5 py-3 text-right">Confidence</th>
              </tr>
            </thead>
            <tbody className="divide-y-2 divide-[#111827]/15 text-xs">
              {stats.questionFailures.map((item) => (
                <tr key={item.id} className="hover:bg-[#FEF2F2]">
                  <td className="px-5 py-3 font-extrabold text-[#111827] whitespace-nowrap">
                    {item.model}
                  </td>
                  <td className="px-5 py-3 font-bold text-[#2563EB] whitespace-nowrap">
                    {item.domain}
                  </td>
                  <td className="px-5 py-3 font-medium text-[#374151] max-w-md">
                    {item.question}
                  </td>
                  <td className="px-5 py-3 font-bold text-[#DC2626]">{item.reason}</td>
                  <td className="px-5 py-3 text-right font-mono font-bold text-[#4B5563]">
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
