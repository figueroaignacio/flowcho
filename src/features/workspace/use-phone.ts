import * as React from 'react';

const query = () => window.matchMedia('(width < 48rem)');

function subscribe(listener: () => void) {
  const phone = query();
  phone.addEventListener('change', listener);
  return () => phone.removeEventListener('change', listener);
}

/** For drawings that show less on a phone. Layout belongs in classes. */
export const usePhone = () =>
  React.useSyncExternalStore(
    subscribe,
    () => query().matches,
    () => false,
  );
