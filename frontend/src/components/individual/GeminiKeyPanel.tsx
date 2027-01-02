import React, { useState } from 'react';
import {
  CheckCircle2,
  Eye,
  EyeOff,
  KeyRound,
  Loader2,
  ShieldCheck,
  Trash2,
  XCircle,
} from 'lucide-react';
import { GeminiValidationResult } from '../../services/testingEngine';

export type GeminiConnectionStatus =
  | 'idle'
  | 'validating'
  | 'connected'
  | 'invalid_key'
  | 'connection_failed';

interface GeminiKeyPanelProps {
  apiKey: string;
  onApiKeyChange: (value: string) => void;
  status: GeminiConnectionStatus;
  statusResult: GeminiValidationResult | null;
  onValidate: () => void;
  onClear: () => void;
}

export const GeminiKeyPanel: React.FC<GeminiKeyPanelProps> = ({
  apiKey,
  onApiKeyChange,
  status,
  statusResult,
  onValidate,
  onClear,
}) => {
  const [showKey, setShowKey] = useState(false);

  const isValidating = status === 'validating';
  const isConnected = status === 'connected';

  return (
    <div className="mt-5 rounded-lg border-2 border-[#111827] bg-[#F5F3FF] p-5 shadow-[3px_3px_0px_#111827]">
      <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
        <div className="flex items-center gap-2">
          <KeyRound className="h-4 w-4 text-[#6D28D9] stroke-[2.5]" />
          <h3 className="text-xs font-extrabold uppercase tracking-wider text-[#5B21B6]">
            Gemini API Key Configuration
          </h3>
        </div>
        <span className="nb-badge inline-flex items-center gap-1 bg-white px-2.5 py-0.5 text-[10px] font-mono text-[#5B21B6]">
          <ShieldCheck className="h-3 w-3 stroke-[2.5]" />
          In-Memory Only · Not Stored
        </span>
      </div>

      <p className="text-xs font-medium text-[#374151] mb-3">
        Enter your Google AI Studio Gemini API key to validate connectivity through the backend.
        The key is kept only in browser memory and never saved to local storage or the database.
      </p>

      <div className="flex flex-col sm:flex-row gap-2.5">
        <div className="relative flex-1">
          <input
            type={showKey ? 'text' : 'password'}
            value={apiKey}
            onChange={(e) => onApiKeyChange(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && apiKey.trim() && !isValidating) {
                e.preventDefault();
                onValidate();
              }
            }}
            placeholder="AIza..."
            autoComplete="off"
            spellCheck={false}
            aria-label="Google Gemini API Key"
            className="nb-input w-full pl-3.5 pr-10 py-2.5 text-sm font-mono font-medium"
          />
          <button
            type="button"
            onClick={() => setShowKey((prev) => !prev)}
            title={showKey ? 'Hide API key' : 'Show API key'}
            aria-label={showKey ? 'Hide API key' : 'Show API key'}
            className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[#4B5563] hover:text-[#111827] cursor-pointer p-1"
          >
            {showKey ? (
              <EyeOff className="h-4 w-4 stroke-[2.25]" />
            ) : (
              <Eye className="h-4 w-4 stroke-[2.25]" />
            )}
          </button>
        </div>

        <button
          type="button"
          disabled={!apiKey.trim() || isValidating}
          onClick={onValidate}
          className="nb-btn inline-flex items-center justify-center gap-2 bg-[#7C3AED] px-4 py-2.5 text-xs text-white hover:bg-[#6D28D9] whitespace-nowrap"
        >
          {isValidating ? (
            <>
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
              Validating...
            </>
          ) : (
            <>
              <ShieldCheck className="h-3.5 w-3.5 stroke-[2.5]" />
              Validate API Key
            </>
          )}
        </button>

        {apiKey && (
          <button
            type="button"
            onClick={onClear}
            title="Clear API key"
            aria-label="Clear API key"
            className="nb-btn inline-flex items-center justify-center gap-1.5 bg-white px-3 py-2.5 text-xs text-[#111827] hover:bg-[#FECACA] hover:text-[#991B1B]"
          >
            <Trash2 className="h-3.5 w-3.5 stroke-[2.5]" />
            Clear
          </button>
        )}
      </div>

      {/* Validation Status Banner */}
      {isConnected && (
        <div className="mt-3 rounded-lg border-2 border-[#111827] bg-[#ECFDF5] px-3.5 py-2.5 flex flex-wrap items-center justify-between gap-2 text-xs font-bold text-[#065F46]">
          <span className="inline-flex items-center gap-2">
            <CheckCircle2 className="h-4 w-4 stroke-[2.5] shrink-0" />
            Connected successfully
          </span>
          {statusResult?.model && (
            <span className="font-mono text-[11px] bg-white border border-[#111827] rounded px-2 py-0.5 text-[#065F46]">
              {statusResult.model}
              {statusResult.latency_ms ? ` · ${statusResult.latency_ms}ms` : ''}
            </span>
          )}
        </div>
      )}

      {(status === 'invalid_key' || status === 'connection_failed') && (
        <div className="mt-3 rounded-lg border-2 border-[#111827] bg-[#FEF2F2] px-3.5 py-2.5 text-xs text-[#991B1B]">
          <div className="flex items-center gap-2 font-extrabold">
            <XCircle className="h-4 w-4 stroke-[2.5] shrink-0" />
            <span>{status === 'invalid_key' ? 'Invalid API key' : 'Connection failed'}</span>
          </div>
          {statusResult?.error && (
            <p className="mt-1 font-medium text-[#7F1D1D]">{statusResult.error}</p>
          )}
        </div>
      )}

      {!isConnected && status === 'idle' && (
        <p className="mt-2.5 text-[11px] font-bold text-[#5B21B6]">
          Validate your API key to unlock Gemini reliability testing.
        </p>
      )}
    </div>
  );
};
