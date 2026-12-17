import React from 'react';
import { AlertTriangle, KeyRound, ShieldAlert } from 'lucide-react';
import { useEduReach } from '../context/EduReachContext';
import { EduReachCrest } from './SplashAndOnboarding';

export const ConfigRequiredScreen: React.FC = () => {
  const { supabaseConfigError, isDemoModeAllowed, enterDemoMode } = useEduReach();

  return (
    <main className="min-h-screen bg-[#F5F7FA] dark:bg-[#0B1324] flex items-center justify-center px-4 py-10">
      <div className="w-full max-w-xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 rounded-3xl p-7 sm:p-9 shadow-sm space-y-6">
        <div className="flex flex-col items-center text-center space-y-3">
          <EduReachCrest className="w-20 h-16" />
          <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-lg bg-amber-50 dark:bg-amber-950/50 border border-amber-200 dark:border-amber-900 text-amber-800 dark:text-amber-300 text-xs font-semibold">
            <AlertTriangle className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Backend Configuration Required</span>
          </div>
          <h1 className="text-2xl font-bold text-[#142B52] dark:text-white tracking-tight">
            Connect EduReach to Supabase
          </h1>
          <p className="text-sm text-[#7B8794] dark:text-slate-400 max-w-md leading-relaxed">
            {supabaseConfigError ||
              'EduReach requires a configured Supabase project to authenticate users and load student records.'}
          </p>
        </div>

        <section
          aria-labelledby="env-setup-heading"
          className="rounded-2xl bg-[#F5F7FA] dark:bg-slate-800/70 border border-slate-200/80 dark:border-slate-700/80 p-5 space-y-3"
        >
          <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wide text-[#142B52] dark:text-slate-200">
            <KeyRound className="w-4 h-4 text-[#3D52D5] dark:text-[#8EC5FF]" aria-hidden="true" />
            <h2 id="env-setup-heading">Required Environment Variables</h2>
          </div>
          <dl className="space-y-2.5 text-xs">
            <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl px-3.5 py-2.5">
              <dt className="font-mono font-semibold text-[#142B52] dark:text-white">
                VITE_SUPABASE_URL
              </dt>
              <dd className="text-[#7B8794] dark:text-slate-400 mt-0.5">
                Your Supabase project HTTPS URL (for example, https://your-project.supabase.co).
              </dd>
            </div>
            <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl px-3.5 py-2.5">
              <dt className="font-mono font-semibold text-[#142B52] dark:text-white">
                VITE_SUPABASE_PUBLISHABLE_KEY
              </dt>
              <dd className="text-[#7B8794] dark:text-slate-400 mt-0.5">
                Your public Supabase publishable key (or legacy VITE_SUPABASE_ANON_KEY).
              </dd>
            </div>
          </dl>
        </section>

        <div className="flex items-start gap-3 rounded-xl bg-slate-50 dark:bg-slate-800/50 border border-slate-200/80 dark:border-slate-700/80 p-4 text-xs text-[#202B3C] dark:text-slate-300 leading-relaxed">
          <ShieldAlert
            className="w-4 h-4 text-[#3D52D5] dark:text-[#8EC5FF] shrink-0 mt-0.5"
            aria-hidden="true"
          />
          <p>
            Never place your Supabase secret key or <code className="font-mono">service_role</code>{' '}
            key in frontend environment variables. Store privileged keys only in Supabase Edge
            Function secrets.
          </p>
        </div>

        <div className="flex flex-col gap-2.5">
          <button
            type="button"
            onClick={() => window.location.reload()}
            className="w-full min-h-[46px] rounded-xl bg-[#142B52] hover:bg-[#1d3b6f] text-white text-sm font-semibold transition-colors"
          >
            Reload After Configuring
          </button>
          {isDemoModeAllowed && (
            <button
              type="button"
              onClick={() => enterDemoMode('student')}
              className="w-full min-h-[46px] rounded-xl bg-[#3D52D5]/10 hover:bg-[#3D52D5]/20 text-[#142B52] dark:text-[#8EC5FF] text-sm font-semibold transition-colors"
            >
              Preview Student Workspace (Dev Only)
            </button>
          )}
        </div>
      </div>
    </main>
  );
};
