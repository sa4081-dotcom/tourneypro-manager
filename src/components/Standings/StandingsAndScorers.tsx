/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { Match, Team } from '../../types/tournament';
import { calculateStandings, calculateTopScorers } from '../../utils/tournamentCalculations';
import { JerseyBadge } from '../Common/JerseyBadge';
import { 
  Trophy, 
  Award, 
  Flame, 
  Shield, 
  TrendingUp, 
  Star,
  Users
} from 'lucide-react';

interface StandingsAndScorersProps {
  teams: Team[];
  matches: Match[];
}

export const StandingsAndScorers: React.FC<StandingsAndScorersProps> = ({
  teams,
  matches,
}) => {
  const [activeSubTab, setActiveSubTab] = useState<'standings' | 'scorers'>('standings');

  const standings = calculateStandings(teams, matches);
  const scorers = calculateTopScorers(matches, teams);

  // Tournament statistics
  const finishedMatches = matches.filter((m) => m.status === 'finished');
  const totalGoals = finishedMatches.reduce((acc, m) => acc + (m.team1Score + m.team2Score), 0);
  const avgGoals = finishedMatches.length > 0 ? (totalGoals / finishedMatches.length).toFixed(1) : '0.0';

  return (
    <div className="space-y-6">
      {/* Top Banner with Trophy */}
      <div className="bg-gradient-to-r from-slate-900 via-slate-800 to-emerald-950 border border-emerald-500/30 rounded-3xl p-6 shadow-2xl relative overflow-hidden">
        {/* Glow & Backdrop elements */}
        <div className="absolute top-0 left-0 w-64 h-64 bg-emerald-500/10 rounded-full blur-3xl pointer-events-none" />

        <div className="relative z-10 flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
          <div className="flex items-center gap-4">
            <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-amber-400 to-amber-600 text-slate-950 flex items-center justify-center shadow-lg shadow-amber-500/20 shrink-0">
              <Trophy className="w-9 h-9 stroke-[2.2]" />
            </div>
            <div>
              <div className="flex items-center gap-2 text-emerald-400 text-xs font-bold mb-1">
                <Star className="w-3.5 h-3.5 fill-current" />
                <span>إحصائيات وجداول البطولة الرسمية</span>
              </div>
              <h2 className="text-2xl sm:text-3xl font-black text-white font-display">
                جدول الترتيب وقائمة الهدافين
              </h2>
              <p className="text-slate-400 text-xs sm:text-sm mt-1">
                تحديث تلقائي وفوري بعد كل مباراة: النقاط، فارق الأهداف، وسجل الهدافين التاريخي.
              </p>
            </div>
          </div>

          {/* Tournament Overview Stats Pills */}
          <div className="flex items-center gap-3 w-full md:w-auto overflow-x-auto pb-1 md:pb-0">
            <div className="bg-slate-900/80 border border-slate-700/80 rounded-2xl px-4 py-3 text-center shrink-0 min-w-[90px]">
              <span className="text-[11px] text-slate-400 block font-medium">مباريات مكتملة</span>
              <span className="text-xl font-black text-white font-mono">{finishedMatches.length}</span>
            </div>
            <div className="bg-slate-900/80 border border-slate-700/80 rounded-2xl px-4 py-3 text-center shrink-0 min-w-[90px]">
              <span className="text-[11px] text-slate-400 block font-medium">إجمالي الأهداف</span>
              <span className="text-xl font-black text-emerald-400 font-mono">{totalGoals}</span>
            </div>
            <div className="bg-slate-900/80 border border-slate-700/80 rounded-2xl px-4 py-3 text-center shrink-0 min-w-[90px]">
              <span className="text-[11px] text-slate-400 block font-medium">معدل الأهداف</span>
              <span className="text-xl font-black text-amber-400 font-mono">{avgGoals}</span>
            </div>
          </div>
        </div>

        {/* Sub Navigation Tabs */}
        <div className="mt-6 pt-5 border-t border-slate-700/60 flex items-center gap-3">
          <button
            onClick={() => setActiveSubTab('standings')}
            className={`cursor-pointer px-5 py-2.5 rounded-xl text-xs sm:text-sm font-bold flex items-center gap-2 transition-all ${
              activeSubTab === 'standings'
                ? 'bg-emerald-500 text-slate-950 font-black shadow-lg shadow-emerald-500/20'
                : 'bg-slate-800/80 text-slate-300 hover:text-white hover:bg-slate-800'
            }`}
          >
            <Trophy className="w-4 h-4" />
            <span>جدول الترتيب العام ({standings.length} فريق)</span>
          </button>

          <button
            onClick={() => setActiveSubTab('scorers')}
            className={`cursor-pointer px-5 py-2.5 rounded-xl text-xs sm:text-sm font-bold flex items-center gap-2 transition-all ${
              activeSubTab === 'scorers'
                ? 'bg-amber-400 text-slate-950 font-black shadow-lg shadow-amber-400/20'
                : 'bg-slate-800/80 text-slate-300 hover:text-white hover:bg-slate-800'
            }`}
          >
            <Award className="w-4 h-4" />
            <span>قائمة الهدافين ({scorers.length} لاعب)</span>
          </button>
        </div>
      </div>

      {/* Standings Table View */}
      {activeSubTab === 'standings' && (
        <div className="bg-slate-800/90 border border-slate-700/80 rounded-3xl p-5 shadow-xl overflow-hidden space-y-4">
          <div className="flex items-center justify-between text-xs text-slate-400">
            <span className="font-bold text-white">ترتيب الفرق حسب النقاط وفارق الأهداف</span>
            <div className="flex items-center gap-3">
              <span className="flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-full bg-emerald-500" />
                <span>المراكز المؤهلة للنهائيات</span>
              </span>
            </div>
          </div>

          <div className="overflow-x-auto rounded-2xl border border-slate-700/60">
            <table className="w-full text-right text-xs sm:text-sm text-slate-200">
              <thead className="bg-slate-900 text-slate-400 font-bold border-b border-slate-700/80">
                <tr>
                  <th className="py-3.5 px-3 text-center w-12 font-mono">#</th>
                  <th className="py-3.5 px-4">الفريق</th>
                  <th className="py-3.5 px-3 text-center" title="عدد المباريات الملعوبة">لعب</th>
                  <th className="py-3.5 px-3 text-center text-emerald-400" title="مرات الفوز">فاز</th>
                  <th className="py-3.5 px-3 text-center text-amber-400" title="مرات التعادل">تعادل</th>
                  <th className="py-3.5 px-3 text-center text-red-400" title="مرات الخسارة">خسر</th>
                  <th className="py-3.5 px-3 text-center" title="الأهداف المسجلة له">له</th>
                  <th className="py-3.5 px-3 text-center" title="الأهداف المستقبلة عليه">عليه</th>
                  <th className="py-3.5 px-3 text-center font-bold" title="فارق الأهداف">الفارق</th>
                  <th className="py-3.5 px-4 text-center font-black text-white bg-slate-950/60 w-20" title="إجمالي النقاط">
                    النقاط
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/80 bg-slate-950/40">
                {standings.length === 0 ? (
                  <tr>
                    <td colSpan={10} className="py-10 px-4 text-center text-slate-400 text-sm">
                      لا توجد فرق مسجلة في جدول الترتيب حالياً.
                    </td>
                  </tr>
                ) : (
                  standings.map((team, idx) => {
                  const isTopRank = idx < 2;
                  const gd = team.goalDifference;

                  return (
                    <tr
                      key={team.teamId}
                      className={`hover:bg-slate-800/50 transition-colors ${
                        isTopRank ? 'bg-emerald-950/15' : ''
                      }`}
                    >
                      {/* Rank */}
                      <td className="py-3.5 px-3 text-center font-bold font-mono">
                        <span
                          className={`inline-flex items-center justify-center w-7 h-7 rounded-xl text-xs ${
                            idx === 0
                              ? 'bg-amber-400 text-slate-950 font-black shadow-md shadow-amber-400/20'
                              : idx === 1
                              ? 'bg-slate-300 text-slate-950 font-black'
                              : idx === 2
                              ? 'bg-amber-700 text-white font-bold'
                              : 'text-slate-400'
                          }`}
                        >
                          {idx + 1}
                        </span>
                      </td>

                      {/* Team Name & Shirt */}
                      <td className="py-3.5 px-4">
                        <div className="flex items-center gap-3">
                          <JerseyBadge color={team.shirtColor} size="sm" />
                          <span className="font-bold text-white text-sm sm:text-base font-display">
                            {team.teamName}
                          </span>
                        </div>
                      </td>

                      {/* Played */}
                      <td className="py-3.5 px-3 text-center font-mono font-medium">{team.played}</td>

                      {/* Won */}
                      <td className="py-3.5 px-3 text-center font-mono font-bold text-emerald-400">
                        {team.won}
                      </td>

                      {/* Drawn */}
                      <td className="py-3.5 px-3 text-center font-mono text-amber-400">
                        {team.drawn}
                      </td>

                      {/* Lost */}
                      <td className="py-3.5 px-3 text-center font-mono text-red-400">
                        {team.lost}
                      </td>

                      {/* GF */}
                      <td className="py-3.5 px-3 text-center font-mono">{team.goalsFor}</td>

                      {/* GA */}
                      <td className="py-3.5 px-3 text-center font-mono text-slate-400">
                        {team.goalsAgainst}
                      </td>

                      {/* GD */}
                      <td className="py-3.5 px-3 text-center font-mono font-bold">
                        <span
                          className={
                            gd > 0
                              ? 'text-emerald-400'
                              : gd < 0
                              ? 'text-red-400'
                              : 'text-slate-400'
                          }
                        >
                          {gd > 0 ? `+${gd}` : gd}
                        </span>
                      </td>

                      {/* Points */}
                      <td className="py-3.5 px-4 text-center font-mono font-black text-base text-emerald-400 bg-slate-950/60">
                        {team.points}
                      </td>
                    </tr>
                  );
                }))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Top Scorers View */}
      {activeSubTab === 'scorers' && (
        <div className="bg-slate-800/90 border border-slate-700/80 rounded-3xl p-6 shadow-xl space-y-4">
          <div className="flex items-center justify-between text-xs text-slate-400">
            <span className="font-bold text-white flex items-center gap-2">
              <Award className="w-4 h-4 text-amber-400" />
              <span>الحذاء الذهبي - ترتيب هدافي البطولة</span>
            </span>
            <span>مرتبة حسب عدد الأهداف المسجلة</span>
          </div>

          {scorers.length === 0 ? (
            <div className="text-center py-12 text-slate-500 space-y-2">
              <Award className="w-12 h-12 mx-auto text-slate-600 mb-2 opacity-50" />
              <p className="font-bold text-slate-400">لم يتم تسجيل أي أهداف في البطولة حتى الآن</p>
              <p className="text-xs text-slate-500">
                سجل نتائج المباريات وأسماء مسجلي الأهداف لتظهر قائمة الهدافين تلقائياً.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {scorers.map((scorer, idx) => {
                const team = teams.find((t) => t.id === scorer.teamId);

                return (
                  <div
                    key={`${scorer.playerName}_${scorer.teamId}`}
                    className={`bg-slate-900/90 border rounded-2xl p-4 shadow-lg flex items-center justify-between gap-3 transition-all ${
                      idx === 0
                        ? 'border-amber-400/50 bg-gradient-to-br from-slate-900 via-amber-950/20 to-slate-900 ring-1 ring-amber-400/30'
                        : idx === 1
                        ? 'border-slate-400/30'
                        : idx === 2
                        ? 'border-amber-700/30'
                        : 'border-slate-800'
                    }`}
                  >
                    <div className="flex items-center gap-3">
                      {/* Rank Badge */}
                      <span
                        className={`w-8 h-8 rounded-xl font-mono font-black flex items-center justify-center text-xs shrink-0 ${
                          idx === 0
                            ? 'bg-amber-400 text-slate-950 shadow-md shadow-amber-400/30'
                            : idx === 1
                            ? 'bg-slate-300 text-slate-950'
                            : idx === 2
                            ? 'bg-amber-700 text-white'
                            : 'bg-slate-800 text-slate-400'
                        }`}
                      >
                        {idx === 0 ? '🥇' : idx === 1 ? '🥈' : idx === 2 ? '🥉' : idx + 1}
                      </span>

                      <div>
                        <h4 className="font-bold text-white text-base font-display">{scorer.playerName}</h4>
                        <div className="flex items-center gap-1.5 text-xs text-slate-400 mt-0.5">
                          {team && <JerseyBadge color={team.shirtColor} size="sm" />}
                          <span>{scorer.teamName}</span>
                        </div>
                      </div>
                    </div>

                    {/* Goals Count Badge */}
                    <div className="flex flex-col items-center justify-center bg-emerald-950/80 border border-emerald-500/30 rounded-xl px-3.5 py-1.5 shrink-0">
                      <span className="text-xl font-black text-emerald-400 font-mono leading-none">
                        {scorer.goalsCount}
                      </span>
                      <span className="text-[10px] text-emerald-300 font-bold mt-0.5">أهداف</span>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}
    </div>
  );
};
