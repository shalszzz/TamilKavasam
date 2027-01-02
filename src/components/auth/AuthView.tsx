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
    <div className="min-h-screen bg-[#F7F5F0] text-[#111827] flex flex-col justify-between px-6 py-8">
      <div className="mx-auto w-full max-w-md">
        <button
          onClick={onBack}
          className="nb-btn bg-white px-3.5 py-2 inline-flex items-center gap-2 text-xs text-[#111827] hover:bg-[#EFECE4] mb-8"
        >
          <ArrowLeft className="h-4 w-4 stroke-[2.5]" />
          Back to Landing Page
        </button>

        <div className="nb-card-lg p-8">
          <div className="mb-6 flex items-center justify-between">
            <BrandLogo compact />
            <span
              className={`nb-badge inline-flex items-center gap-1.5 px-3 py-1 text-xs ${
                isEnterprise
                  ? 'bg-[#EDE9FE] text-[#5B21B6]'
                  : 'bg-[#DBEAFE] text-[#1E40AF]'
              }`}
            >
              {isEnterprise ? (
                <>
                  <Building2 className="h-3.5 w-3.5 stroke-[2.5]" /> Company / Business
                </>
              ) : (
                <>
                  <User className="h-3.5 w-3.5 stroke-[2.5]" /> Individual / Researcher
                </>
              )}
            </span>
          </div>

          <h1 className="text-2xl font-extrabold text-[#111827]">
            {isEnterprise ? 'Enterprise Console Sign In' : 'Individual Lab Sign In'}
          </h1>
          <p className="mt-1.5 text-sm text-[#4B5563] font-medium">
            {isEnterprise
              ? 'Access 100-question factual audits, AI Break Testing, and model analytics.'
              : 'Run single-query reliability pipelines and 5-test Catch Rate evaluations.'}
          </p>

          <form onSubmit={handleSubmit} className="mt-6 space-y-4">
            <div>
              <label className="block text-xs font-bold uppercase tracking-wide text-[#111827] mb-1.5">
                Full Name
              </label>
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="nb-input w-full px-3.5 py-2.5 text-sm font-medium"
                placeholder="Enter your name"
              />
            </div>

            {isEnterprise && (
              <div>
                <label className="block text-xs font-bold uppercase tracking-wide text-[#111827] mb-1.5">
                  Company / Organization
                </label>
                <div className="relative">
                  <Building2 className="absolute left-3 top-3 h-4 w-4 text-[#4B5563]" />
                  <input
                    type="text"
                    value={organization}
                    onChange={(e) => setOrganization(e.target.value)}
                    className="nb-input w-full pl-10 pr-3.5 py-2.5 text-sm font-medium"
                    placeholder="Acme AI Corp"
                  />
                </div>
              </div>
            )}

            <div>
              <label className="block text-xs font-bold uppercase tracking-wide text-[#111827] mb-1.5">
                {isEnterprise ? 'Work Email' : 'Email Address'}
              </label>
              <div className="relative">
                <Mail className="absolute left-3 top-3 h-4 w-4 text-[#4B5563]" />
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="nb-input w-full pl-10 pr-3.5 py-2.5 text-sm font-medium"
                  placeholder={isEnterprise ? 'name@company.com' : 'you@example.com'}
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold uppercase tracking-wide text-[#111827] mb-1.5">
                Password
              </label>
              <div className="relative">
                <Lock className="absolute left-3 top-3 h-4 w-4 text-[#4B5563]" />
                <input
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="nb-input w-full pl-10 pr-3.5 py-2.5 text-sm font-medium"
                />
              </div>
            </div>

            {error && (
              <p className="rounded-lg border-2 border-[#111827] bg-[#FECACA] px-3 py-2 text-xs font-bold text-[#991B1B]">
                {error}
              </p>
            )}

            <button
              type="submit"
              className={`nb-btn w-full py-3 text-sm text-white flex items-center justify-center gap-2 ${
                isEnterprise
                  ? 'bg-[#7C3AED] hover:bg-[#6D28D9]'
                  : 'bg-[#2563EB] hover:bg-[#1D4ED8]'
              }`}
            >
              <ShieldCheck className="h-4 w-4 stroke-[2.5]" />
              {isEnterprise ? 'Enter Enterprise Dashboard' : 'Enter Individual Dashboard'}
            </button>
          </form>

          <div className="mt-6 border-t-2 border-[#111827] pt-4 text-center">
            <button
              type="button"
              onClick={() => onSwitchRole(isEnterprise ? 'individual' : 'enterprise')}
              className="text-xs font-bold text-[#2563EB] hover:underline cursor-pointer"
            >
              {isEnterprise
                ? 'Looking for personal testing? Switch to Individual Login →'
                : 'Testing for a company? Switch to Enterprise Login →'}
            </button>
          </div>
        </div>
      </div>

      <div className="text-center text-xs font-bold text-[#6B7280] mt-8">
        Demo credentials pre-filled for instant hackathon evaluation.
      </div>
    </div>
  );
};
