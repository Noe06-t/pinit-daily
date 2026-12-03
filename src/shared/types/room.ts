import type { AvatarConfig } from './game';

/**
 * V2 scaffold — public/private multiplayer rooms.
 * Types only; no server logic or router wiring exists yet. These shapes
 * anchor the future `rooms` tRPC router and Redis layout so V1's daily/
 * training/submissions code can be extended without a breaking redesign.
 */

export type RoomVisibility = 'public' | 'private';

export type RoomStatus = 'lobby' | 'in-progress' | 'finished';

export type RoomPlayer = {
  username: string;
  avatarConfig: AvatarConfig;
  isHost: boolean;
  ready: boolean;
  score: number;
};

export type Room = {
  id: string;
  code: string;
  visibility: RoomVisibility;
  status: RoomStatus;
  hostUsername: string;
  players: RoomPlayer[];
  maxPlayers: number;
  roundCount: number;
  currentRoundIndex: number;
  createdAt: string;
};
