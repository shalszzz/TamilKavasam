<<<<<<< HEAD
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
=======
import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Activity, Cpu, GitCompare, ShieldCheck } from 'lucide-react';
import { UserRole } from '../../types';
import { SKY_PLACEHOLDER_URL, SkyTearCanvas } from './SkyTearCanvas';
import './LandingPage.css';
>>>>>>> 43e282a0e6e8d6d68eeec920a7e6794be07657d0

interface LandingPageProps {
  onSelectRole: (role: UserRole) => void;
}

<<<<<<< HEAD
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
=======
const STATUES_URL = '/features-robots.jpg';

const DAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

interface FeatureItem {
  title: string;
  desc: string;
}

interface FeatureTab {
  label: string;
  heading: string;
  paragraph: string;
  items: [FeatureItem, FeatureItem, FeatureItem, FeatureItem];
  chartTag: string;
  bars: [number, number, number, number, number, number, number];
  highlightDay: number;
  guideBottom: number;
}

const FEATURE_TABS: FeatureTab[] = [
  {
    label: 'Factual Audit',
    heading: 'Expose hallucinations before production',
    paragraph:
      'Break The Machine benchmarks LLMs against 100 ambiguous domain questions per suite, normalizing responses and diffing them against ground-truth records.',
    items: [
      { title: 'Ground-Truth Lookup', desc: 'Exact & semantic matching against indexed answers' },
      { title: 'Response Normalization', desc: 'Strips filler phrasing to isolate core facts' },
      { title: '100-Q Ambiguity Suites', desc: 'Kinship, Tamil Calendar & Mathematics benchmarks' },
      { title: 'Red / Green Audit Table', desc: 'Filterable verification & mismatch breakdown' },
    ],
    chartTag: 'Verified %',
    bars: [14, 56, 74, 100, 74, 56, 56],
    highlightDay: 2,
    guideBottom: 60,
  },
  {
    label: 'Break Testing',
    heading: 'Stress-test every prompt variation',
    paragraph:
      'Probe model stability with 50–100 adversarial lexical changes, paraphrases, cliff-bisections, and contextual shifts to compute your exact Break Rate.',
    items: [
      { title: 'Lexical Perturbations', desc: 'Synonym & phrasing swaps on baseline prompts' },
      { title: 'Paraphrase Drift', desc: 'Detects when reworded queries flip answers' },
      { title: 'Cliff-Bisection', desc: 'Pinpoints edge-case reasoning boundaries' },
      { title: 'Break Rate Scoring', desc: 'Contradictions divided by total variations × 100' },
    ],
    chartTag: 'Break Rate',
    bars: [40, 48, 62, 70, 96, 30, 22],
    highlightDay: 4,
    guideBottom: 38,
  },
  {
    label: 'Catch Rate',
    heading: 'Verify single queries in 8 stages',
    paragraph:
      'Test ChatGPT (GPT-4o) or TinyLlama-1.1B on custom or database-seeded questions with cross-LLM variation probing and 5-run Catch Rate evaluation.',
    items: [
      { title: '8-Stage Pipeline', desc: 'Step-by-step live execution & latency tracking' },
      { title: 'Cross-LLM Probing', desc: '3–4 variation checks when ground truth is absent' },
      { title: '5-Run Catch Rate', desc: 'Automated 5-round batch hallucination capture' },
      { title: 'Reliability Report Cards', desc: 'Verified, Unreliable & Human Review verdicts' },
    ],
    chartTag: 'Catch Rate',
    bars: [30, 44, 58, 88, 72, 90, 64],
    highlightDay: 3,
    guideBottom: 50,
  },
  {
    label: 'Analytics',
    heading: 'Pinpoint domains that need retraining',
    paragraph:
      'Aggregate factual accuracy, contradiction distributions, and root ambiguity patterns across runs to prioritize fine-tuning and RAG grounding.',
    items: [
      { title: 'Domain Accuracy Charts', desc: 'Verified vs. failed rates per benchmark domain' },
      { title: 'Failure Distribution', desc: 'Breakdowns across all 4 perturbation categories' },
      { title: 'Drift Confidence', desc: 'Confidence scoring on mismatched model outputs' },
      { title: 'Retraining Priority', desc: 'Ranks high-failure domains for immediate action' },
    ],
    chartTag: 'Consistency',
    bars: [52, 92, 66, 60, 78, 36, 44],
    highlightDay: 1,
    guideBottom: 30,
  },
];

const PLATFORM_PILLARS = [
  { id: 'pipeline', label: '8-Stage Verification Pipeline' },
  { id: 'factual', label: '100-Question Factual Audits' },
  { id: 'break', label: '50–100 Adversarial Break Tests' },
  { id: 'catch', label: '5-Run Catch Rate Lab' },
  { id: 'kinship', label: 'Kinship & Relations Domain' },
  { id: 'calendar', label: 'Tamil Calendar Domain' },
  { id: 'math', label: 'Mathematics Domain' },
  { id: 'models', label: 'ChatGPT (GPT-4o) · TinyLlama-1.1B' },
];

const FeatureIcon: React.FC<{ index: number }> = ({ index }) => {
  const cls = 'h-4 w-4 text-[#2b8bf2]';
  if (index === 0) return <ShieldCheck className={cls} strokeWidth={1.8} />;
  if (index === 1) return <GitCompare className={cls} strokeWidth={1.8} />;
  if (index === 2) return <Cpu className={cls} strokeWidth={1.8} />;
  return <Activity className={cls} strokeWidth={1.8} />;
};

export const LandingPage: React.FC<LandingPageProps> = ({ onSelectRole }) => {
  const [hintHidden, setHintHidden] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [activeTab, setActiveTab] = useState(0);
  const [autoAdvance, setAutoAdvance] = useState(true);
  const [tabPaused, setTabPaused] = useState(false);
  const [progressPct, setProgressPct] = useState(0);
  const [isSwapping, setIsSwapping] = useState(false);
  const [displayedTab, setDisplayedTab] = useState(0);
  const [collageShift, setCollageShift] = useState({ x: 0, y: 0, rx: 0, ry: 0 });
  const [featuresVisible, setFeaturesVisible] = useState(false);

  const featuresRef = useRef<HTMLElement | null>(null);

  const handleFirstMove = useCallback(() => {
    setHintHidden(true);
  }, []);

  // Scroll reveal for Features section
  useEffect(() => {
    const el = featuresRef.current;
    if (!el) return;
    const io = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting) {
          setFeaturesVisible(true);
          io.disconnect();
        }
      },
      { threshold: 0.14 }
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);

  // Swap text with blur/fade transition
  useEffect(() => {
    if (activeTab === displayedTab) return;
    setIsSwapping(true);
    const t = setTimeout(() => {
      setDisplayedTab(activeTab);
      setIsSwapping(false);
    }, 220);
    return () => clearTimeout(t);
  }, [activeTab, displayedTab]);

  // 4.2s auto-advance progress line
  useEffect(() => {
    if (!autoAdvance || tabPaused) return;
    let start = performance.now();
    let raf = 0;

    const tick = (now: number) => {
      const pct = Math.min(100, ((now - start) / 4200) * 100);
      setProgressPct(pct);
      if (pct >= 100) {
        start = now;
        setActiveTab((prev) => (prev + 1) % FEATURE_TABS.length);
      }
      raf = requestAnimationFrame(tick);
    };

    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [autoAdvance, tabPaused, activeTab]);

  const handleTabClick = (idx: number) => {
    setAutoAdvance(false);
    setProgressPct(0);
    setActiveTab(idx);
  };

  const handleCollageMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const nx = (e.clientX - rect.left) / Math.max(1, rect.width) - 0.5;
    const ny = (e.clientY - rect.top) / Math.max(1, rect.height) - 0.5;
    setCollageShift({
      x: nx,
      y: ny,
      rx: -ny * 5,
      ry: nx * 6,
    });
  };

  const handleCollageLeave = () => {
    setCollageShift({ x: 0, y: 0, rx: 0, ry: 0 });
  };

  const currentTab = FEATURE_TABS[displayedTab];
  const chartTab = FEATURE_TABS[activeTab];

  return (
    <div className="sky-tear-root">
      <div className="sky-tear-sheet">
        {/* HERO */}
        <section
          className="st-hero"
          style={{ backgroundImage: `url(${SKY_PLACEHOLDER_URL})` }}
        >
          <SkyTearCanvas mode="hero" onFirstMove={handleFirstMove} />

          <nav className="st-nav" aria-label="Primary">
            <div className="relative">
              <div className="st-brand-box">
                <a
                  href="#top"
                  onClick={(e) => {
                    e.preventDefault();
                    window.scrollTo({ top: 0, behavior: 'smooth' });
                  }}
                  className="st-brand-link"
                >
                  <svg width="22" height="22" viewBox="0 0 18 18" fill="none" aria-hidden="true">
                    <path
                      d="M3 15A12 12 0 0 1 15 3"
                      stroke="#14161c"
                      strokeWidth="2.4"
                      strokeLinecap="square"
                    />
                    <circle cx="13.5" cy="13.5" r="2.2" fill="#2b8bf2" />
                  </svg>
                  <span>BREAK THE MACHINE</span>
                </a>
                <button
                  type="button"
                  aria-label="Open menu"
                  onClick={() => setMenuOpen((v) => !v)}
                  className="st-menu-btn"
                >
                  <span />
                  <span />
                </button>
              </div>

              {menuOpen && (
                <div className="absolute left-0 top-[66px] w-72 bg-white border border-[#e6e7ea] shadow-lg p-2 z-20">
                  <button
                    type="button"
                    onClick={() => {
                      setMenuOpen(false);
                      onSelectRole('individual');
                    }}
                    className="w-full text-left px-3 py-2.5 text-sm font-medium text-[#14161c] hover:bg-[#f7f7f8] cursor-pointer"
                  >
                    Individual Lab — 8-Stage Query Tester
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setMenuOpen(false);
                      onSelectRole('enterprise');
                    }}
                    className="w-full text-left px-3 py-2.5 text-sm font-medium text-[#14161c] hover:bg-[#f7f7f8] cursor-pointer"
                  >
                    Enterprise Suite — 100-Q &amp; Break Testing
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setMenuOpen(false);
                      featuresRef.current?.scrollIntoView({ behavior: 'smooth' });
                    }}
                    className="w-full text-left px-3 py-2.5 text-sm text-[#7b7f8a] hover:bg-[#f7f7f8] hover:text-[#14161c] cursor-pointer"
                  >
                    Platform Capabilities
                  </button>
                </div>
              )}
            </div>

            <div className="st-nav-actions">
              <button
                type="button"
                onClick={() => onSelectRole('individual')}
                className="st-signin-btn"
              >
                Individual Login
              </button>
              <button
                type="button"
                onClick={() => onSelectRole('enterprise')}
                className="st-cta-btn"
              >
                Enterprise Login
              </button>
            </div>
          </nav>

          <div className={`st-hero-hint ${hintHidden ? 'is-hidden' : ''}`}>
            Move to tear the sky
          </div>
        </section>

        {/* INTRO & PLATFORM PILLARS STRIP */}
        <section className="st-intro">
          <h1 className="st-intro-headline sky-tear-serif">
            <span className="st-line-mask">
              <span className="st-line-inner">Break The Machine.</span>
            </span>
            <span className="st-line-mask">
              <span className="st-line-inner is-delay">Verify Every Answer.</span>
            </span>
          </h1>
          <p className="mt-4 max-w-2xl mx-auto text-[16px] text-[#7b7f8a]">
            An AI reliability and adversarial robustness platform that exposes hallucinations,
            factual drift, and prompt contradictions in LLMs before deployment.
          </p>
        </section>

        {/* PLATFORM CAPABILITIES MARQUEE */}
        <div className="st-marquee-wrap" aria-label="Platform capabilities and evaluation domains">
          <div className="st-marquee-track">
            {[0, 1, 2].map((copy) =>
              PLATFORM_PILLARS.map((item) => (
                <div key={`${copy}-${item.id}`} className="st-logo-cell">
                  <span className="h-1.5 w-1.5 rounded-full bg-[#2b8bf2] shrink-0" />
                  <span className="text-[14px] font-medium tracking-tight whitespace-nowrap">
                    {item.label}
                  </span>
                </div>
              ))
            )}
          </div>
        </div>

        {/* FEATURES */}
        <section ref={featuresRef} className="st-features">
          <div className="st-features-left">
            <div>
              <div
                className={`st-tab-bar st-reveal ${featuresVisible ? 'is-visible' : ''}`}
                onMouseEnter={() => setTabPaused(true)}
                onMouseLeave={() => setTabPaused(false)}
              >
                <div
                  className="st-tab-slab"
                  style={{ transform: `translateX(${activeTab * 100}%)` }}
                />
                {FEATURE_TABS.map((tab, idx) => (
                  <button
                    key={tab.label}
                    type="button"
                    onClick={() => handleTabClick(idx)}
                    className={`st-tab-btn ${activeTab === idx ? 'is-active' : ''}`}
                  >
                    {tab.label}
                    {activeTab === idx && autoAdvance && (
                      <span className="st-tab-progress">
                        <span
                          className="st-tab-progress-fill"
                          style={{ width: `${progressPct}%` }}
                        />
                      </span>
                    )}
                  </button>
                ))}
              </div>

              <div
                className={`st-feature-copy st-reveal ${featuresVisible ? 'is-visible' : ''} ${
                  isSwapping ? 'is-swapping' : ''
                }`}
                style={{ transitionDelay: '70ms' }}
              >
                <h2 className="st-feature-heading sky-tear-serif">{currentTab.heading}</h2>
                <p className="st-feature-desc">{currentTab.paragraph}</p>
              </div>
            </div>

            <div
              className={`st-feature-grid st-reveal ${featuresVisible ? 'is-visible' : ''}`}
              style={{ transitionDelay: '140ms' }}
            >
              {currentTab.items.map((item, idx) => (
                <div key={item.title}>
                  <FeatureIcon index={idx} />
                  <div className="st-feature-item-title">{item.title}</div>
                  <div className="st-feature-item-desc">{item.desc}</div>
                </div>
              ))}
            </div>
          </div>

          <div
            className={`st-features-right st-reveal ${featuresVisible ? 'is-visible' : ''}`}
            style={{ transitionDelay: '200ms' }}
            onPointerMove={handleCollageMove}
            onPointerLeave={handleCollageLeave}
          >
            <img
              src={STATUES_URL}
              alt="Humanoid machines against a torn cloudy sky"
              crossOrigin="anonymous"
              className="st-collage-img"
              style={{
                transform: `translate3d(${-collageShift.x * 10}px, ${-collageShift.y * 10}px, 0)`,
              }}
            />

            <div
              className="st-glass-card"
              style={{
                transform: `perspective(800px) translate3d(${collageShift.x * 14}px, ${
                  collageShift.y * 14
                }px, 0) rotateX(${collageShift.rx}deg) rotateY(${collageShift.ry}deg)`,
              }}
            >
              <div className="st-chart-inner">
                <div className="st-chart-bars">
                  <div
                    className="st-chart-guide"
                    style={{ bottom: `${chartTab.guideBottom}%` }}
                  >
                    <span className="st-chart-pill">{chartTab.chartTag}</span>
                  </div>

                  {chartTab.bars.map((val, idx) => {
                    const isHi = idx === chartTab.highlightDay;
                    return (
                      <div key={DAYS[idx]} className="st-bar-col">
                        <div
                          className={`st-bar ${isHi ? 'is-highlight' : ''}`}
                          style={{
                            height: `${val}%`,
                            transitionDelay: `${idx * 45}ms`,
                          }}
                        >
                          {isHi && (
                            <>
                              <span className="st-bar-dot" />
                              <span className="st-bar-dash" />
                            </>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>

                <div className="st-chart-days">
                  {DAYS.map((d) => (
                    <span key={d}>{d}</span>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* NIGHT BAND */}
        <section className="st-night-band">
          <SkyTearCanvas mode="night" />
          <div className="st-night-overlay">
            <h2 className="st-night-headline sky-tear-serif">
              <span className="st-line-mask">
                <span className="st-line-inner">Turn Prompts Into</span>
              </span>
              <span className="st-line-mask">
                <span className="st-line-inner is-delay">Proof</span>
              </span>
            </h2>

            <div className="st-night-bottom">
              <p className="st-night-copy">
                Run 8-stage single-query verification as an Individual or launch 100-question
                factual audits and 50–100 variation Break Tests as an Enterprise.
              </p>
              <div className="flex items-center gap-3">
                <button
                  type="button"
                  onClick={() => onSelectRole('individual')}
                  className="st-night-btn"
                >
                  Continue as Individual
                </button>
                <button
                  type="button"
                  onClick={() => onSelectRole('enterprise')}
                  className="st-night-btn"
                >
                  Continue as Enterprise
                </button>
              </div>
            </div>
          </div>
        </section>

        {/* FOOTER */}
        <footer className="st-footer">
          <span>© 2026 Break The Machine — AI Reliability &amp; Robustness Platform</span>
          <div className="st-footer-links">
            <button type="button" onClick={() => onSelectRole('individual')}>
              Individual Lab
            </button>
            <span>·</span>
            <button type="button" onClick={() => onSelectRole('enterprise')}>
              Enterprise Suite
            </button>
          </div>
        </footer>
      </div>
>>>>>>> 43e282a0e6e8d6d68eeec920a7e6794be07657d0
    </div>
  );
};
