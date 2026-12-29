'use client';

import * as React from 'react';
import { sameMix } from './data';
import { minutesToday } from './history';
import { elapsedAt, type Session } from './session';
import { actions, getState, subscribe } from './store';

export type SessionStatus = 'idle' | Session['status'];

/** Everything here lives in the browser, so these screens never render on the server. */
export function useWorkspace() {
  const state = React.useSyncExternalStore(subscribe, getState);
  const { modes, modeId, presets, presetId, mix, session } = state;
  const preset = presets.find((entry) => entry.id === presetId) ?? null;
  return {
    ...state,
    ...actions,
    mode: modes.find((entry) => entry.id === modeId)!,
    /** The mode of the session in progress, which may not be the selected one. */
    sessionMode: session && modes.find((entry) => entry.id === session.modeId)!,
    preset,
    edited: preset !== null && !sameMix(preset.mix, mix),
    status: (session?.status ?? 'idle') as SessionStatus,
  };
}

function everyBeat(listener: () => void) {
  const id = setInterval(listener, 200);
  return () => clearInterval(id);
}

/** Whole seconds into the session. */
export function useElapsed(session: Session | null) {
  return React.useSyncExternalStore(everyBeat, () =>
    session ? Math.floor(elapsedAt(session, Date.now())) : 0,
  );
}

const readMinute = () => Math.floor(Date.now() / 60_000);

/** The current minute, in ms. */
export const useNow = () => React.useSyncExternalStore(everyBeat, readMinute) * 60_000;

export function useToday() {
  const { log } = React.useSyncExternalStore(subscribe, getState);
  return minutesToday(log, useNow());
}
