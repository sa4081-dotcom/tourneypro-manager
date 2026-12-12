/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { Match, Team, TeamStanding, TopScorer } from '../types/tournament';

/**
 * Calculate the tournament standings table accurately from finished matches
 */
export function calculateStandings(teams: Team[], matches: Match[]): TeamStanding[] {
  // Initialize map for all existing teams
  const standingsMap = new Map<string, TeamStanding>();

  for (const team of teams) {
    standingsMap.set(team.id, {
      teamId: team.id,
      teamName: team.name,
      shirtColor: team.shirtColor || '#10b981',
      played: 0,
      won: 0,
      drawn: 0,
      lost: 0,
      goalsFor: 0,
      goalsAgainst: 0,
      goalDifference: 0,
      points: 0,
    });
  }

  // Process only finished matches (or matches with a recorded score)
  const finishedMatches = matches.filter(
    (m) => m.status === 'finished' || (m.status === 'live' && (m.team1Score > 0 || m.team2Score > 0))
  );

  for (const match of finishedMatches) {
    const t1 = standingsMap.get(match.team1Id);
    const t2 = standingsMap.get(match.team2Id);

    if (t1) {
      t1.played += 1;
      t1.goalsFor += match.team1Score;
      t1.goalsAgainst += match.team2Score;
    }

    if (t2) {
      t2.played += 1;
      t2.goalsFor += match.team2Score;
      t2.goalsAgainst += match.team1Score;
    }

    if (t1 && t2) {
      if (match.team1Score > match.team2Score) {
        t1.won += 1;
        t1.points += 3;
        t2.lost += 1;
      } else if (match.team2Score > match.team1Score) {
        t2.won += 1;
        t2.points += 3;
        t1.lost += 1;
      } else {
        t1.drawn += 1;
        t1.points += 1;
        t2.drawn += 1;
        t2.points += 1;
      }
    }
  }

  // Calculate goal differences and convert to array
  const standings = Array.from(standingsMap.values()).map((s) => ({
    ...s,
    goalDifference: s.goalsFor - s.goalsAgainst,
  }));

  // Sort by: Points DESC, Goal Difference DESC, Goals For DESC, Team Name
  standings.sort((a, b) => {
    if (b.points !== a.points) return b.points - a.points;
    if (b.goalDifference !== a.goalDifference) return b.goalDifference - a.goalDifference;
    if (b.goalsFor !== a.goalsFor) return b.goalsFor - a.goalsFor;
    return a.teamName.localeCompare(b.teamName, 'ar');
  });

  return standings;
}

/**
 * Calculate top scorers across all matches sorted by goals count descending
 */
export function calculateTopScorers(matches: Match[], teams: Team[]): TopScorer[] {
  const teamMap = new Map(teams.map((t) => [t.id, t.name]));
  const scorersMap = new Map<string, { playerName: string; teamId: string; goalsCount: number }>();

  for (const match of matches) {
    if (!match.goals || match.goals.length === 0) continue;

    for (const goal of match.goals) {
      if (goal.isOwnGoal) continue; // Don't count own goals for player
      const cleanName = goal.playerName.trim();
      if (!cleanName) continue;

      const key = `${cleanName.toLowerCase()}_${goal.teamId}`;
      const existing = scorersMap.get(key);

      if (existing) {
        existing.goalsCount += 1;
      } else {
        scorersMap.set(key, {
          playerName: cleanName,
          teamId: goal.teamId,
          goalsCount: 1,
        });
      }
    }
  }

  const scorers: TopScorer[] = Array.from(scorersMap.values()).map((s) => ({
    playerName: s.playerName,
    teamId: s.teamId,
    teamName: teamMap.get(s.teamId) || 'فريق',
    goalsCount: s.goalsCount,
  }));

  scorers.sort((a, b) => {
    if (b.goalsCount !== a.goalsCount) return b.goalsCount - a.goalsCount;
    return a.playerName.localeCompare(b.playerName, 'ar');
  });

  return scorers;
}

/**
 * Format Arabic date nicely
 */
export function formatArabicDate(dateStr: string): string {
  if (!dateStr) return '';
  try {
    const parts = dateStr.split('-');
    if (parts.length === 3) {
      const d = new Date(parseInt(parts[0]), parseInt(parts[1]) - 1, parseInt(parts[2]));
      return d.toLocaleDateString('ar-SA', {
        weekday: 'short',
        year: 'numeric',
        month: 'short',
        day: 'numeric',
      });
    }
    return dateStr;
  } catch {
    return dateStr;
  }
}
