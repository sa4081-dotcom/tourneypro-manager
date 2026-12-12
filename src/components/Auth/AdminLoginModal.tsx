/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { Lock, Mail, Shield, Check, AlertCircle, Trophy } from 'lucide-react';

interface AdminLoginPageProps {
  onLoginSuccess: () => void;
  tournamentName: string;
  season: string;
}

const FIXED_ADMIN_EMAIL = 'admin@elite-cup.com';
const FIXED_ADMIN_PASSWORD = 'Admin2026';

export const AdminLoginPage: React.FC<AdminLoginPageProps> = ({
  onLoginSuccess,
  tournamentName,
  season,
}) => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');

  const handleLogin = (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    const normalizedEmail = email.trim().toLowerCase();
    if (normalizedEmail === FIXED_ADMIN_EMAIL && password === FIXED_ADMIN_PASSWORD) {
      onLoginSuccess();
    } else {
      setError('البريد الإلكتروني أو كلمة المرور غير صحيحة.');
    }
  };

  return (
    <div className="min-h-screen bg-[#081215] text-slate-100 flex flex-col justify-between p-4 selection:bg-emerald-500 selection:text-white">
      <div className="flex-1 flex flex-col items-center justify-center py-8">
        {/* Brand Header */}
        <div className="flex items-center gap-3 mb-6">
          <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-emerald-500 via-teal-600 to-emerald-700 flex items-center justify-center text-white shadow-lg shadow-emerald-500/30 border border-emerald-400/30">
            <Trophy className="w-6 h-6 stroke-[2.2]" />
          </div>
          <div>
            <h1 className="text-xl font-black text-white font-display leading-tight">
              {tournamentName || 'بطولتي'}
            </h1>
            <span className="text-xs text-emerald-400 font-bold">{season}</span>
          </div>
        </div>

        {/* Dedicated Admin Login Card */}
        <div className="bg-slate-900 border border-slate-700/90 rounded-3xl w-full max-w-md shadow-2xl overflow-hidden flex flex-col">
          <div className="px-6 py-5 bg-gradient-to-r from-slate-950 via-slate-900 to-slate-950 border-b border-slate-800 flex items-center gap-3">
            <div className="p-2.5 rounded-xl bg-emerald-500/20 text-emerald-400 border border-emerald-500/30">
              <Shield className="w-6 h-6" />
            </div>
            <div>
              <h2 className="text-xl font-bold text-white font-display">
                تسجيل دخول المشرف
              </h2>
              <p className="text-xs text-slate-400">
                بوابة الإدارة الخاصة — أدخل بيانات المشرف للمتابعة
              </p>
            </div>
          </div>

          <form onSubmit={handleLogin} className="p-6 space-y-4" autoComplete="off">
            {error && (
              <div className="bg-red-500/10 border border-red-500/30 text-red-300 p-3.5 rounded-xl text-xs flex items-start gap-2">
                <AlertCircle className="w-4 h-4 text-red-400 shrink-0 mt-0.5" />
                <span>{error}</span>
              </div>
            )}

            <div>
              <label className="block text-xs font-bold text-slate-300 mb-1.5">
                البريد الإلكتروني (Email):
              </label>
              <div className="relative">
                <Mail className="absolute right-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-500" />
                <input
                  type="email"
                  name="admin_email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="أدخل البريد الإلكتروني"
                  autoComplete="off"
                  className="w-full bg-slate-950 border border-slate-700 rounded-xl pr-10 pl-4 py-3 text-white text-xs font-medium focus:outline-none focus:border-emerald-500"
                  required
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-300 mb-1.5">
                كلمة المرور (Password):
              </label>
              <div className="relative">
                <Lock className="absolute right-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-500" />
                <input
                  type="password"
                  name="admin_password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="أدخل كلمة المرور"
                  autoComplete="new-password"
                  className="w-full bg-slate-950 border border-slate-700 rounded-xl pr-10 pl-4 py-3 text-white text-xs font-medium focus:outline-none focus:border-emerald-500"
                  required
                />
              </div>
            </div>

            <div className="pt-3 border-t border-slate-800">
              <button
                type="submit"
                className="w-full cursor-pointer px-6 py-3 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-black text-sm flex items-center justify-center gap-2 shadow-lg shadow-emerald-600/30 active:scale-95 transition-all"
              >
                <Check className="w-4 h-4 stroke-[2.5]" />
                <span>دخول لوحة المشرف</span>
              </button>
            </div>
          </form>
        </div>
      </div>

      {/* Developer Footer */}
      <footer className="py-5 px-4 text-center text-xs text-slate-500 border-t border-slate-800/60">
        <div className="space-y-0.5 leading-relaxed">
          <p>تطوير: سليمان المحمودي</p>
          <p>Developed by: Suleiman Al-Mahmoudi</p>
          <p dir="ltr" className="text-slate-400">sa4081@gmail.com</p>
        </div>
      </footer>
    </div>
  );
};
