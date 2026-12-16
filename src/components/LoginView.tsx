import React, { useState } from 'react';
import { ArrowRight, Eye, EyeOff, Lock, Mail } from 'lucide-react';
import { loginWithCredentials } from '../services/authService';
import type { UserAccount } from '../types';

interface Props {
  onLoggedIn: (user: UserAccount) => void;
}

export const LoginView: React.FC<Props> = ({ onLoggedIn }) => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      const user = await loginWithCredentials(email, password);
      onLoggedIn(user);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal masuk ke akun.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="relative flex min-h-screen flex-col justify-between overflow-hidden bg-[#F9F4EA] text-[#454436]">
      {/* Architectural vertical guide lines */}
      <div className="editorial-grid-lines hidden md:block" aria-hidden="true">
        <span className="gl-1" />
        <span className="gl-2" />
        <span className="gl-3" />
        <span className="gl-4" />
        <span className="gl-5" />
      </div>

      {/* Top terracotta-copper accent bar */}
      <div className="h-[3px] w-full bg-gradient-to-r from-[#C47457] via-[#B68036] to-[#9C9E80]" />

      {/* Top editorial bar */}
      <header className="relative z-10 mx-auto flex w-full max-w-5xl items-center justify-between px-5 pt-6">
        <div className="flex items-center gap-3">
          <div className="relative flex h-10 w-10 items-center justify-center rounded-xl border-[1.5px] border-[#605F4B] bg-[#605F4B] font-display text-sm font-bold text-[#F9F4EA] shadow-[2.5px_2.5px_0_#C47457]">
            KE
            <span className="absolute -top-1 -right-1 h-2.5 w-2.5 rounded-full border border-[#605F4B] bg-[#C47457]" />
          </div>
          <div>
            <span className="block font-display text-sm font-bold tracking-tight text-[#454436]">
              Kriya<span className="text-[#C47457]">Ekspor</span>
            </span>
            <span className="block font-mono text-[10px] tracking-[0.16em] text-[#7B7865] uppercase">
              INDONESIA · PWA
            </span>
          </div>
        </div>
        <span className="hidden rounded-full border-[1.5px] border-[#605F4B] bg-[#FFFDF9] px-3 py-1 font-mono text-[10px] font-bold tracking-wider text-[#605F4B] uppercase sm:inline-block">
          Jepara · Yogyakarta · Bali
        </span>
      </header>

      {/* Main Split Editorial Layout */}
      <main className="relative z-10 mx-auto grid w-full max-w-5xl flex-1 items-center gap-8 px-5 py-8 lg:grid-cols-12 lg:gap-12">
        {/* Left Editorial Statement */}
        <div className="space-y-5 lg:col-span-6">
          <p className="editorial-kicker">PORTAL EKOSISTEM KERAJINAN &amp; FURNITUR EKSPOR</p>
          <h1 className="font-display text-4xl leading-[1.08] font-bold tracking-tight text-[#454436] sm:text-5xl">
            Karya lokal, standar{' '}
            <span className="sketch-underline text-[#C47457]">ekspor</span>{' '}
            terverifikasi.
          </h1>
          <p className="max-w-md text-sm leading-relaxed text-[#605F4B]">
            Kelola pesanan produksi, legalitas bahan baku SVLK/VLK, hak cipta desain ber-watermark,
            inspeksi QC, hingga konsolidasi kontainer — tetap lancar bekerja di bengkel meski tanpa
            sinyal.
          </p>

          {/* Minimal hand-drawn sketchy studio craft motif */}
          <div className="sketch-dot-bg hidden rounded-2xl border-[1.5px] border-dashed border-[#605F4B]/40 bg-[#FFFDF9]/80 p-4 lg:flex lg:items-center lg:gap-4">
            <svg
              viewBox="0 0 120 72"
              className="h-14 w-24 shrink-0"
              fill="none"
              xmlns="http://www.w3.org/2000/svg"
              aria-hidden="true"
            >
              {/* Hand-drawn sketchy craft chair & blueprint lines */}
              <path
                d="M24 14 C23 28, 25 40, 24 58 M52 14 C53 28, 51 40, 52 58 M21 20 C34 18, 42 19, 55 20 M21 38 C34 36, 44 37, 56 38 M26 42 L20 62 M50 42 L56 62"
                stroke="#605F4B"
                strokeWidth="2.2"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
              <path
                d="M72 18 L106 18 L106 54 L72 54 Z"
                stroke="#9C9E80"
                strokeWidth="1.8"
                strokeDasharray="4 3"
              />
              <path
                d="M77 45 L89 27 L101 45"
                stroke="#C47457"
                strokeWidth="2.4"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
              <circle cx="89" cy="24" r="2.8" fill="#B68036" />
            </svg>
            <div className="space-y-1 text-xs">
              <p className="font-display font-bold text-[#454436]">
                Arsitektur Offline-First &amp; Isolasi Data 3-Tier
              </p>
              <p className="text-[11px] leading-relaxed text-[#7B7865]">
                Privasi HPP perajin terjaga, hak cipta desainer terlindungi, otoritas verifikasi
                tetap independen.
              </p>
            </div>
          </div>
        </div>

        {/* Right Sketchy Login Card */}
        <div className="lg:col-span-6">
          <div className="sketch-card mx-auto w-full max-w-md overflow-hidden">
            <div className="border-b-[1.5px] border-[#605F4B] bg-[#605F4B] px-6 py-4 text-[#F9F4EA]">
              <div className="flex items-center justify-between">
                <div>
                  <p className="font-mono text-[10px] tracking-[0.18em] text-[#CDAD85] uppercase">
                    AUTENTIKASI AKUN
                  </p>
                  <h2 className="mt-0.5 font-display text-lg font-bold">Masuk ke Portal</h2>
                </div>
                <span className="rounded-full border border-[#CDAD85]/50 bg-[#F9F4EA]/10 px-2.5 py-0.5 font-mono text-[10px] text-[#F9F4EA]">
                  7 PERAN
                </span>
              </div>
            </div>

            <form onSubmit={handleSubmit} className="space-y-4 bg-[#FFFDF9] p-6">
              {error && (
                <div className="rounded-xl border-[1.5px] border-[#C47457] bg-[#F6E6DF] px-3.5 py-2.5 text-xs font-semibold text-[#454436]">
                  {error}
                </div>
              )}

              <div>
                <label
                  htmlFor="login-email"
                  className="block font-mono text-[11px] font-bold tracking-wider text-[#605F4B] uppercase"
                >
                  Email Akun
                </label>
                <div className="relative mt-1.5">
                  <Mail className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-[#9C9E80]" />
                  <input
                    id="login-email"
                    type="email"
                    required
                    autoComplete="email"
                    placeholder="nama@kriyaekspor.id"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="sketch-input py-2.5 pr-3.5 pl-10 text-sm"
                  />
                </div>
              </div>

              <div>
                <label
                  htmlFor="login-password"
                  className="block font-mono text-[11px] font-bold tracking-wider text-[#605F4B] uppercase"
                >
                  Kata Sandi
                </label>
                <div className="relative mt-1.5">
                  <Lock className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-[#9C9E80]" />
                  <input
                    id="login-password"
                    type={showPassword ? 'text' : 'password'}
                    required
                    autoComplete="current-password"
                    placeholder="Masukkan kata sandi"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="sketch-input py-2.5 pr-10 pl-10 text-sm"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((v) => !v)}
                    aria-label={showPassword ? 'Sembunyikan kata sandi' : 'Tampilkan kata sandi'}
                    className="absolute top-1/2 right-2.5 -translate-y-1/2 rounded-lg p-1.5 text-[#7B7865] transition hover:text-[#C47457]"
                  >
                    {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="btn-coral mt-2 w-full py-3 text-sm"
              >
                <span>{submitting ? 'Memverifikasi...' : 'Masuk Sekarang'}</span>
                {!submitting && <ArrowRight className="h-4 w-4" />}
              </button>
            </form>
          </div>
        </div>
      </main>

      {/* Editorial Footer */}
      <footer className="relative z-10 border-t-[1.5px] border-[#605F4B]/20 bg-[#F3ECDF] px-5 py-3">
        <div className="mx-auto flex max-w-5xl flex-wrap items-center justify-between gap-2 font-mono text-[10px] tracking-wider text-[#605F4B] uppercase">
          <span>KriyaEkspor Indonesia</span>
          <span>Sentra Jepara · Yogyakarta · Bali</span>
        </div>
      </footer>
    </div>
  );
};
