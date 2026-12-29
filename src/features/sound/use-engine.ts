import * as React from 'react';
import type { SoundId } from '../workspace/data';
import { isBlocked, isMaking, subscribe } from './engine';

export const useBlocked = () => React.useSyncExternalStore(subscribe, isBlocked);
export const useMaking = (id: SoundId) => React.useSyncExternalStore(subscribe, () => isMaking(id));
