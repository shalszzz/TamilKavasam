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
    <div className="min-h-screen bg-[#F7F5F0] text-[#111827] flex flex-col">
      {/* Top Navigation */}
      <header className="border-b-2 border-[#111827] bg-white sticky top-0 z-30">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-6 py-4">
          <BrandLogo />
          <div className="flex items-center gap-3">
            <button
              onClick={() => onSelectRole('individual')}
              className="nb-btn bg-white px-4 py-2 text-sm text-[#111827] hover:bg-[#EFECE4]"
            >
              Individual Login
            </button>
            <button
              onClick={() => onSelectRole('enterprise')}
              className="nb-btn bg-[#2563EB] px-4 py-2 text-sm text-white hover:bg-[#1D4ED8]"
            >
              Enterprise Login
            </button>
          </div>
        </div>
      </header>

      {/* Hero Section */}
      <main className="flex-1">
        <section className="mx-auto max-w-7xl px-6 pt-16 pb-16 lg:pt-24 lg:pb-24">
          <div className="max-w-3xl">
            <div className="nb-badge mb-6 inline-flex items-center gap-2 bg-[#FACC15] px-3.5 py-1.5 text-xs text-[#111827]">
              <Activity className="h-3.5 w-3.5 stroke-[2.5]" />
              Enterprise LLM Reliability &amp; Adversarial Verification
            </div>

            <h1 className="text-4xl font-extrabold tracking-tight text-[#111827] sm:text-6xl leading-[1.08]">
              Don&apos;t Trust AI.{' '}
              <span className="inline-block bg-[#2563EB] text-white px-3 py-0.5 border-2 border-[#111827] shadow-[4px_4px_0px_#111827] -rotate-1">
                Test It.
              </span>
            </h1>

            <p className="mt-7 text-lg leading-relaxed text-[#374151] max-w-2xl font-medium">
              <strong className="text-[#111827] font-extrabold">BREAK THE MACHINE</strong> is an AI
              reliability and robustness testing platform that exposes hallucinations, factual
              inaccuracies, and semantic contradictions in Large Language Models before they reach
              production.
            </p>

            {/* Primary Dual CTAs */}
            <div className="mt-10 flex flex-col gap-4 sm:flex-row sm:items-center">
              <button
                onClick={() => onSelectRole('individual')}
                className="nb-btn group inline-flex items-center justify-center gap-3 bg-[#2563EB] px-6 py-3.5 text-base text-white hover:bg-[#1D4ED8]"
              >
                <User className="h-5 w-5" />
                Continue as Individual
                <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
              </button>

              <button
                onClick={() => onSelectRole('enterprise')}
                className="nb-btn group inline-flex items-center justify-center gap-3 bg-[#7C3AED] px-6 py-3.5 text-base text-white hover:bg-[#6D28D9]"
              >
                <Building2 className="h-5 w-5" />
                Continue as Enterprise
                <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
              </button>
            </div>
          </div>

          {/* Two Distinct Workflows Overview */}
          <div className="mt-20 grid gap-8 lg:grid-cols-2">
            {/* Individual Card */}
            <div className="nb-card-lg p-7">
              <div className="flex items-center justify-between">
                <span className="nb-badge inline-flex items-center gap-2 bg-[#DBEAFE] px-3 py-1 text-xs text-[#1E40AF]">
                  <User className="h-3.5 w-3.5 stroke-[2.5]" />
                  INDIVIDUAL WORKSPACE
                </span>
                <span className="text-xs font-mono font-bold text-[#374151] bg-[#EFECE4] border-2 border-[#111827] rounded px-2.5 py-0.5">
                  8-Stage Pipeline
                </span>
              </div>

              <h2 className="mt-5 text-xl font-extrabold text-[#111827]">
                Single-Query Verification &amp; Catch Rate Lab
              </h2>
              <p className="mt-2 text-sm text-[#4B5563] leading-relaxed font-medium">
                Test ChatGPT or TinyLlama on custom or randomized questions across Kinship, Tamil
                Calendar, and Mathematics. Verify against ground truth or run cross-LLM variation
                consistency checks.
              </p>

              <ul className="mt-6 space-y-3 text-sm text-[#111827] font-medium">
                <li className="flex items-center gap-3">
                  <span className="flex h-6 w-6 items-center justify-center rounded border-2 border-[#111827] bg-[#A7F3D0] shrink-0">
                    <CheckCircle2 className="h-3.5 w-3.5 text-[#065F46] stroke-[2.5]" />
                  </span>
                  Ground-truth lookup &amp; response normalization
                </li>
                <li className="flex items-center gap-3">
                  <span className="flex h-6 w-6 items-center justify-center rounded border-2 border-[#111827] bg-[#DBEAFE] shrink-0">
                    <GitCompare className="h-3.5 w-3.5 text-[#1E40AF] stroke-[2.5]" />
                  </span>
                  3–4 cross-LLM variation consistency probing
                </li>
                <li className="flex items-center gap-3">
                  <span className="flex h-6 w-6 items-center justify-center rounded border-2 border-[#111827] bg-[#FDE68A] shrink-0">
                    <Zap className="h-3.5 w-3.5 text-[#92400E] stroke-[2.5]" />
                  </span>
                  5-run Catch Rate calculation &amp; reliability report cards
                </li>
              </ul>
            </div>

            {/* Enterprise Card */}
            <div className="nb-card-lg p-7">
              <div className="flex items-center justify-between">
                <span className="nb-badge inline-flex items-center gap-2 bg-[#EDE9FE] px-3 py-1 text-xs text-[#5B21B6]">
                  <Building2 className="h-3.5 w-3.5 stroke-[2.5]" />
                  ENTERPRISE SUITE
                </span>
                <span className="text-xs font-mono font-bold text-[#374151] bg-[#EFECE4] border-2 border-[#111827] rounded px-2.5 py-0.5">
                  100-Q &amp; Break Test
                </span>
              </div>

              <h2 className="mt-5 text-xl font-extrabold text-[#111827]">
                Batch Factual Audit &amp; AI Break Testing
              </h2>
              <p className="mt-2 text-sm text-[#4B5563] leading-relaxed font-medium">
                Benchmark enterprise LLMs against 100 ambiguous questions per domain and stress-test
                models with 50–100 adversarial lexical, paraphrase, and cliff-bisection variations.
              </p>

              <ul className="mt-6 space-y-3 text-sm text-[#111827] font-medium">
                <li className="flex items-center gap-3">
                  <span className="flex h-6 w-6 items-center justify-center rounded border-2 border-[#111827] bg-[#A7F3D0] shrink-0">
                    <ShieldCheck className="h-3.5 w-3.5 text-[#065F46] stroke-[2.5]" />
                  </span>
                  100-question factual reliability table with red/green diffing
                </li>
                <li className="flex items-center gap-3">
                  <span className="flex h-6 w-6 items-center justify-center rounded border-2 border-[#111827] bg-[#EDE9FE] shrink-0">
                    <Cpu className="h-3.5 w-3.5 text-[#5B21B6] stroke-[2.5]" />
                  </span>
                  50–100 variation AI Break Test &amp; Break Rate scoring
                </li>
                <li className="flex items-center gap-3">
                  <span className="flex h-6 w-6 items-center justify-center rounded border-2 border-[#111827] bg-[#DBEAFE] shrink-0">
                    <Activity className="h-3.5 w-3.5 text-[#1E40AF] stroke-[2.5]" />
                  </span>
                  Domain-wise analytics &amp; retraining failure diagnostics
                </li>
              </ul>
            </div>
          </div>
        </section>
      </main>

      <footer className="border-t-2 border-[#111827] bg-white py-6 text-center text-xs font-bold text-[#4B5563]">
        BREAK THE MACHINE — AI Reliability, Factual Verification &amp; Adversarial Robustness Platform
      </footer>
    </div>
  );
};
