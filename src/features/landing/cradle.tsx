'use client';

import * as React from 'react';
import { cn } from '@/lib/cn';
import { Picture } from './picture';

export function Cradle({ className }: { className?: string }) {
  const [input, setInput] = React.useState({ pushes: 0 });
  return (
    <button
      type="button"
      aria-label="Push the pendulums"
      className={cn(
        'focus-visible:ring-ring h-72 w-full cursor-pointer rounded-lg outline-none focus-visible:ring-2 md:h-[26rem]',
        className,
      )}
      onClick={() => setInput(({ pushes }) => ({ pushes: pushes + 1 }))}
    >
      <Picture name="cradle" input={input} />
    </button>
  );
}
