import React from 'react';
import {
  Activity,
  ArrowRight,
  Building2,
  CheckCircle2,
  Cpu,
  GitCompare,
  ShieldCheck,
  User,
  Zap,
} from 'lucide-react';
import { BrandLogo } from '../common/BrandLogo';
import { UserRole } from '../../types';

interface LandingPageProps {
  onSelectRole: (role: UserRole) => void;
}

export const LandingPage: React.FC<LandingPageProps> = ({ onSelectRole }) => {
  return (
    <div className="min-h-screen bg-[#060913] text-slate-100 flex flex-col">
      {/* Top Navigation */}
      <header className="border-b border-slate-800/80 bg-[#060913]/90 backdrop-blur-md sticky top-0 z-30">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-6 py-4">
          <BrandLogo />
          <div className="flex items-center gap-3">
            <button
              onClick={() => onSelectRole('individual')}
              className="rounded-lg border border-slate-700/80 bg-slate-900/70 px-4 py-2 text-sm font-medium text-slate-200 transition hover:border-blue-500/50 hover:text-white cursor-pointer"
            >
              Individual Login
            </button>
            <button
              onClick={() => onSelectRole('enterprise')}
              className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white transition hover:bg-blue-500 cursor-pointer"
            >
              Enterprise Login
            </button>
          </div>
        </div>
      </header>

      {/* Hero Section */}
      <main className="flex-1">
        <section className="mx-auto max-w-7xl px-6 pt-20 pb-16 lg:pt-28 lg:pb-24">
          <div className="max-w-3xl">
            <div className="mb-6 inline-flex items-center gap-2 rounded-full border border-blue-500/25 bg-blue-500/10 px-3.5 py-1 text-xs font-medium text-blue-300">
              <Activity className="h-3.5 w-3.5 text-blue-400" />
              Enterprise LLM Reliability & Adversarial Verification
            </div>

            <h1 className="text-4xl font-extrabold tracking-tight text-white sm:text-6xl">
              Don&apos;t Trust AI.{' '}
              <span className="text-blue-400">Test It.</span>
            </h1>

            <p className="mt-6 text-lg leading-relaxed text-slate-300 max-w-2xl">
              <strong className="text-white font-semibold">BREAK THE MACHINE</strong> is an AI
              reliability and robustness testing platform that exposes hallucinations, factual
              inaccuracies, and semantic contradictions in Large Language Models before they reach
              production.
            </p>

            {/* Primary Dual CTAs */}
            <div className="mt-10 flex flex-col gap-4 sm:flex-row sm:items-center">
              <button
                onClick={() => onSelectRole('individual')}
                className="group inline-flex items-center justify-center gap-3 rounded-xl bg-blue-600 px-6 py-3.5 text-base font-semibold text-white transition hover:bg-blue-500 cursor-pointer"
              >
                <User className="h-5 w-5 text-blue-100" />
                Continue as Individual
                <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
              </button>

              <button
                onClick={() => onSelectRole('enterprise')}
                className="group inline-flex items-center justify-center gap-3 rounded-xl border border-violet-500/40 bg-violet-500/10 px-6 py-3.5 text-base font-semibold text-violet-200 transition hover:bg-violet-500/20 hover:border-violet-400/60 cursor-pointer"
              >
                <Building2 className="h-5 w-5 text-violet-400" />
                Continue as Enterprise
                <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
              </button>
            </div>
          </div>

          {/* Two Distinct Workflows Overview */}
          <div className="mt-20 grid gap-6 lg:grid-cols-2">
            {/* Individual Card */}
            <div className="rounded-2xl border border-slate-800 bg-[#0B101E] p-7 transition hover:border-slate-700">
              <div className="flex items-center justify-between">
                <span className="inline-flex items-center gap-2 rounded-lg bg-blue-500/10 px-3 py-1 text-xs font-semibold text-blue-400 border border-blue-500/20">
                  <User className="h-3.5 w-3.5" />
                  INDIVIDUAL WORKSPACE
                </span>
                <span className="text-xs font-mono text-slate-400">8-Stage Pipeline</span>
              </div>

              <h2 className="mt-4 text-xl font-bold text-white">
                Single-Query Verification &amp; Catch Rate Lab
              </h2>
              <p className="mt-2 text-sm text-slate-400 leading-relaxed">
                Test ChatGPT or TinyLlama on custom or randomized questions across Kinship, Tamil
                Calendar, and Mathematics. Verify against ground truth or run cross-LLM variation
                consistency checks.
              </p>

              <ul className="mt-5 space-y-2.5 text-sm text-slate-300">
                <li className="flex items-center gap-2.5">
                  <CheckCircle2 className="h-4 w-4 text-emerald-400 shrink-0" />
                  Ground-truth lookup &amp; response normalization
                </li>
                <li className="flex items-center gap-2.5">
                  <GitCompare className="h-4 w-4 text-blue-400 shrink-0" />
                  3–4 cross-LLM variation consistency probing
                </li>
                <li className="flex items-center gap-2.5">
                  <Zap className="h-4 w-4 text-amber-400 shrink-0" />
                  5-run Catch Rate calculation &amp; reliability report cards
                </li>
              </ul>
            </div>

            {/* Enterprise Card */}
            <div className="rounded-2xl border border-slate-800 bg-[#0B101E] p-7 transition hover:border-slate-700">
              <div className="flex items-center justify-between">
                <span className="inline-flex items-center gap-2 rounded-lg bg-violet-500/10 px-3 py-1 text-xs font-semibold text-violet-400 border border-violet-500/20">
                  <Building2 className="h-3.5 w-3.5" />
                  ENTERPRISE SUITE
                </span>
                <span className="text-xs font-mono text-slate-400">100-Q &amp; Break Test</span>
              </div>

              <h2 className="mt-4 text-xl font-bold text-white">
                Batch Factual Audit &amp; AI Break Testing
              </h2>
              <p className="mt-2 text-sm text-slate-400 leading-relaxed">
                Benchmark enterprise LLMs against 100 ambiguous questions per domain and stress-test
                models with 50–100 adversarial lexical, paraphrase, and cliff-bisection variations.
              </p>

              <ul className="mt-5 space-y-2.5 text-sm text-slate-300">
                <li className="flex items-center gap-2.5">
                  <ShieldCheck className="h-4 w-4 text-emerald-400 shrink-0" />
                  100-question factual reliability table with red/green diffing
                </li>
                <li className="flex items-center gap-2.5">
                  <Cpu className="h-4 w-4 text-violet-400 shrink-0" />
                  50–100 variation AI Break Test &amp; Break Rate scoring
                </li>
                <li className="flex items-center gap-2.5">
                  <Activity className="h-4 w-4 text-blue-400 shrink-0" />
                  Domain-wise analytics &amp; retraining failure diagnostics
                </li>
              </ul>
            </div>
          </div>
        </section>
      </main>

      <footer className="border-t border-slate-800/70 py-6 text-center text-xs text-slate-500">
        BREAK THE MACHINE — AI Reliability, Factual Verification &amp; Adversarial Robustness Platform
      </footer>
    </div>
  );
};
