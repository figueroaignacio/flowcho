import * as React from 'react';
import type { SoundId } from '../workspace/data';
import type { PlaylistId } from '../workspace/playlists';
import { getPlace, isBlocked, isMaking, isMusicFailed, subscribe } from './engine';

export const useBlocked = () => React.useSyncExternalStore(subscribe, isBlocked);
export const useMaking = (id: SoundId) => React.useSyncExternalStore(subscribe, () => isMaking(id));
export const usePlace = (id: PlaylistId) => React.useSyncExternalStore(subscribe, () => getPlace(id));
export const useMusicFailed = () => React.useSyncExternalStore(subscribe, isMusicFailed);
