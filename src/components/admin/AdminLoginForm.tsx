'use client';

import { useActionState } from 'react';
import Link from 'next/link';
import { Lock, ShieldCheck, ArrowLeft } from 'lucide-react';
import { loginAdminAction, type LoginActionState } from '@/actions/auth';

interface AdminLoginFormProps {
  nextPath: string;
}

export default function AdminLoginForm({ nextPath }: AdminLoginFormProps) {
  const [state, formAction, isPending] = useActionState<LoginActionState, FormData>(
    loginAdminAction,
    {}
  );

  return (
    <div className="min-h-screen flex items-center justify-center bg-[radial-gradient(circle_at_top_right,rgba(217,119,87,0.2),transparent_50%),linear-gradient(180deg,#0a131c_0%,#101e2b_100%)] px-4 py-12">
      <div className="w-full max-w-md rounded-3xl border border-white/10 bg-ocean-card/90 p-7 sm:p-9 shadow-2xl backdrop-blur-xl">
        <div className="flex items-center gap-3 mb-6">
          <div className="grid h-12 w-12 place-items-center rounded-2xl bg-terracotta/20 text-coastal-gold border border-terracotta/30">
            <ShieldCheck size={24} />
          </div>
          <div>
            <span className="text-[11px] font-bold uppercase tracking-[0.2em] text-coastal-gold block">
              Mandodari Twin Villa
            </span>
            <h1 className="font-serif text-2xl font-semibold text-white">
              Admin Portal
            </h1>
          </div>
        </div>

        <p className="text-sm text-sand-light/70 mb-6">
          Sign in to manage bookings, live calendar availability, villa pricing, images, and website content.
        </p>

        {state.error && (
          <div className="mb-5 rounded-xl border border-rose-400/40 bg-rose-500/15 px-4 py-3 text-sm text-rose-200">
            {state.error}
          </div>
        )}

        <form action={formAction} className="flex flex-col gap-4">
          <input type="hidden" name="next" value={nextPath} />

          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-sand-light/75 mb-1.5">
              Username
            </label>
            <input
              type="text"
              name="username"
              required
              autoComplete="username"
              placeholder="admin"
              className="w-full rounded-xl border border-white/15 bg-ocean-deep/90 px-4 py-3 text-sm text-white placeholder:text-sand-light/35 focus:border-terracotta focus:outline-none"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-sand-light/75 mb-1.5">
              Password
            </label>
            <input
              type="password"
              name="password"
              required
              autoComplete="current-password"
              placeholder="••••••••••••"
              className="w-full rounded-xl border border-white/15 bg-ocean-deep/90 px-4 py-3 text-sm text-white placeholder:text-sand-light/35 focus:border-terracotta focus:outline-none"
            />
          </div>

          <button
            type="submit"
            disabled={isPending}
            className="mt-2 inline-flex items-center justify-center gap-2 rounded-full bg-gradient-to-br from-terracotta to-terracotta-dark px-6 py-3.5 text-sm font-bold text-white shadow-lg shadow-terracotta/25 transition-all hover:-translate-y-0.5 disabled:opacity-50 cursor-pointer"
          >
            <Lock size={15} />
            {isPending ? 'Signing In...' : 'Sign In to Dashboard'}
          </button>
        </form>

        <div className="mt-6 border-t border-white/10 pt-5 text-center">
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 text-xs font-medium text-sand-light/65 hover:text-coastal-gold transition-colors"
          >
            <ArrowLeft size={14} />
            Back to Public Website
          </Link>
        </div>
      </div>
    </div>
  );
}
