'use client';

import * as React from 'react';
import { cn } from '@/lib/cn';
import type { PictureInputs, PictureName } from './three';

type PictureProps<Name extends PictureName> = {
  name: Name;
  className?: string;
  onReady?: () => void;
} & (PictureInputs[Name] extends undefined
  ? { input?: undefined }
  : { input: PictureInputs[Name] });

/** A 3D illustration. Three.js loads after the page is up, so text never waits for it. */
export function Picture<Name extends PictureName>({
  name,
  input,
  className,
  onReady,
}: PictureProps<Name>) {
  const canvasRef = React.useRef<HTMLCanvasElement>(null);
  const viewRef = React.useRef<{ update: (input: PictureInputs[Name]) => void } | null>(null);
  const [ready, setReady] = React.useState(false);
  const latest = React.useEffectEvent(() => input as PictureInputs[Name]);
  const announce = React.useEffectEvent(() => onReady?.());

  React.useEffect(() => {
    let gone = false;
    let dispose: (() => void) | undefined;
    void import('./three').then(({ mount }) => {
      if (gone || !canvasRef.current) return;
      const view = mount(canvasRef.current, name, latest());
      if (!view) return;
      viewRef.current = view;
      dispose = view.dispose;
      setReady(true);
      announce();
    });
    return () => {
      gone = true;
      viewRef.current = null;
      dispose?.();
    };
  }, [name]);

  React.useEffect(() => {
    viewRef.current?.update(input as PictureInputs[Name]);
  }, [input]);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className={cn(
        'block size-full transition-opacity duration-700',
        !ready && 'opacity-0',
        className,
      )}
    />
  );
}
