import React, { useState } from 'react';
import { ArrowLeft, Building2, Lock, Mail, ShieldCheck, User } from 'lucide-react';
import { BrandLogo } from '../common/BrandLogo';
import { UserRole, UserSession } from '../../types';

interface AuthViewProps {
  role: UserRole;
  onBack: () => void;
  onSwitchRole: (role: UserRole) => void;
  onLoginSuccess: (session: UserSession) => void;
}

export const AuthView: React.FC<AuthViewProps> = ({
  role,
  onBack,
  onSwitchRole,
  onLoginSuccess,
}) => {
  const isEnterprise = role === 'enterprise';

  const [name, setName] = useState(isEnterprise ? 'Dr. Kavitha Raman' : 'Arjun Subramanian');
  const [email, setEmail] = useState(
    isEnterprise ? 'kavitha.raman@aegis-ai.io' : 'arjun.dev@research.org'
  );
  const [organization, setOrganization] = useState('Aegis AI Systems');
  const [password, setPassword] = useState('••••••••••••');
  const [error, setError] = useState('');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim() || !email.includes('@')) {
      setError('Please enter a valid email address.');
      return;
    }
    if (isEnterprise && !organization.trim()) {
      setError('Please enter your company or organization name.');
      return;
    }
    setError('');
    onLoginSuccess({
      id: `usr-${Date.now()}`,
      name: name.trim() || (isEnterprise ? 'Enterprise Admin' : 'Individual Researcher'),
      email: email.trim(),
      role,
      organization: isEnterprise ? organization.trim() : undefined,
    });
  };

  return (
    <div className="min-h-screen bg-[#060913] text-slate-100 flex flex-col justify-between px-6 py-8">
      <div className="mx-auto w-full max-w-md">
        <button
          onClick={onBack}
          className="inline-flex items-center gap-2 text-sm text-slate-400 hover:text-slate-200 transition cursor-pointer mb-8"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to Landing Page
        </button>

        <div className="rounded-2xl border border-slate-800 bg-[#0B101E] p-8 shadow-xl">
          <div className="mb-6 flex items-center justify-between">
            <BrandLogo compact />
            <span
              className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold border ${
                isEnterprise
                  ? 'border-violet-500/30 bg-violet-500/10 text-violet-300'
                  : 'border-blue-500/30 bg-blue-500/10 text-blue-300'
              }`}
            >
              {isEnterprise ? (
                <>
                  <Building2 className="h-3.5 w-3.5" /> Company / Business
                </>
              ) : (
                <>
                  <User className="h-3.5 w-3.5" /> Individual / Researcher
                </>
              )}
            </span>
          </div>

          <h1 className="text-2xl font-bold text-white">
            {isEnterprise ? 'Enterprise Console Sign In' : 'Individual Lab Sign In'}
          </h1>
          <p className="mt-1.5 text-sm text-slate-400">
            {isEnterprise
              ? 'Access 100-question factual audits, AI Break Testing, and model analytics.'
              : 'Run single-query reliability pipelines and 5-test Catch Rate evaluations.'}
          </p>

          <form onSubmit={handleSubmit} className="mt-6 space-y-4">
            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1.5">Full Name</label>
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="w-full rounded-lg border border-slate-700/80 bg-[#060913] px-3.5 py-2.5 text-sm text-white placeholder-slate-500 focus:border-blue-500 focus:outline-none"
                placeholder="Enter your name"
              />
            </div>

            {isEnterprise && (
              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1.5">
                  Company / Organization
                </label>
                <div className="relative">
                  <Building2 className="absolute left-3 top-2.5 h-4 w-4 text-slate-500" />
                  <input
                    type="text"
                    value={organization}
                    onChange={(e) => setOrganization(e.target.value)}
                    className="w-full rounded-lg border border-slate-700/80 bg-[#060913] pl-10 pr-3.5 py-2.5 text-sm text-white placeholder-slate-500 focus:border-violet-500 focus:outline-none"
                    placeholder="Acme AI Corp"
                  />
                </div>
              </div>
            )}

            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1.5">
                {isEnterprise ? 'Work Email' : 'Email Address'}
              </label>
              <div className="relative">
                <Mail className="absolute left-3 top-2.5 h-4 w-4 text-slate-500" />
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full rounded-lg border border-slate-700/80 bg-[#060913] pl-10 pr-3.5 py-2.5 text-sm text-white placeholder-slate-500 focus:border-blue-500 focus:outline-none"
                  placeholder={isEnterprise ? 'name@company.com' : 'you@example.com'}
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1.5">Password</label>
              <div className="relative">
                <Lock className="absolute left-3 top-2.5 h-4 w-4 text-slate-500" />
                <input
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full rounded-lg border border-slate-700/80 bg-[#060913] pl-10 pr-3.5 py-2.5 text-sm text-white placeholder-slate-500 focus:border-blue-500 focus:outline-none"
                />
              </div>
            </div>

            {error && (
              <p className="rounded-lg border border-red-500/30 bg-red-500/10 px-3 py-2 text-xs text-red-400">
                {error}
              </p>
            )}

            <button
              type="submit"
              className={`w-full rounded-lg py-2.5 text-sm font-semibold text-white transition cursor-pointer flex items-center justify-center gap-2 ${
                isEnterprise
                  ? 'bg-violet-600 hover:bg-violet-500'
                  : 'bg-blue-600 hover:bg-blue-500'
              }`}
            >
              <ShieldCheck className="h-4 w-4" />
              {isEnterprise ? 'Enter Enterprise Dashboard' : 'Enter Individual Dashboard'}
            </button>
          </form>

          <div className="mt-6 border-t border-slate-800 pt-4 text-center">
            <button
              type="button"
              onClick={() => onSwitchRole(isEnterprise ? 'individual' : 'enterprise')}
              className="text-xs text-slate-400 hover:text-blue-400 transition cursor-pointer"
            >
              {isEnterprise
                ? 'Looking for personal testing? Switch to Individual Login →'
                : 'Testing for a company? Switch to Enterprise Login →'}
            </button>
          </div>
        </div>
      </div>

      <div className="text-center text-xs text-slate-600 mt-8">
        Demo credentials pre-filled for instant hackathon evaluation.
      </div>
    </div>
  );
};
