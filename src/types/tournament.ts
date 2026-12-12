/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

export type MatchStatus = 'scheduled' | 'live' | 'finished';

export type MatchRound = 
  | 'دور المجموعات'
  | 'دور الـ 16'
  | 'ربع النهائي'
  | 'نصف النهائي'
  | 'مباراة المركز الثالث'
  | 'النهائي'
  | 'مباراة ودية';

export interface Team {
  id: string;
  name: string;
  shirtColor: string;
  shirtSecondaryColor?: string;
  coachName?: string;
  logoEmoji?: string;
  createdAt: string;
}

export interface GoalEvent {
  id: string;
  playerName: string;
  teamId: string;
  minute: number;
  isPenalty?: boolean;
  isOwnGoal?: boolean;
  videoUrl?: string;
  videoBlobId?: string;
}

export interface StreamClip {
  id: string;
  title: string;
  timestamp: string; // e.g. "14:20" or "01:12:45"
  seconds?: number;
  endSeconds?: number;
  clipType: 'goal' | 'save' | 'foul' | 'highlight';
  videoBlobId?: string;
  videoUrl?: string;
}

export interface Match {
  id: string;
  team1Id: string;
  team2Id: string;
  team1Name: string;
  team2Name: string;
  date: string;
  time: string;
  stadium: string;
  round: string;
  status: MatchStatus;
  team1Score: number;
  team2Score: number;
  goals: GoalEvent[];
  summaryText?: string;
  summaryVideoUrl?: string;
  summaryVideoBlobId?: string;
  summaryVideoName?: string;
  goalsVideoUrl?: string;
  goalsVideoBlobId?: string;
  goalsVideoName?: string;
  liveStreamUrl?: string;
  streamClips?: StreamClip[];
  createdAt: string;
  updatedAt: string;
}

export interface TeamStanding {
  teamId: string;
  teamName: string;
  shirtColor: string;
  played: number;
  won: number;
  drawn: number;
  lost: number;
  goalsFor: number;
  goalsAgainst: number;
  goalDifference: number;
  points: number;
}

export interface TopScorer {
  playerName: string;
  teamId: string;
  teamName: string;
  goalsCount: number;
}

export interface TournamentSettings {
  name: string;
  season: string;
  stadiumDefault?: string;
}

export interface VideoItem {
  id: string;
  matchId: string;
  matchTitle: string;
  type: 'summary' | 'goals' | 'goal_clip' | 'stream_clip';
  title: string;
  url?: string;
  blobId?: string;
  duration?: string;
  date: string;
  round: string;
  team1Name: string;
  team2Name: string;
}
