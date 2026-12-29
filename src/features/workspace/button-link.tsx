'use client';

import Link from 'next/link';
import * as React from 'react';
import { buttonVariants } from '@/components/button';
import { cn } from '@/lib/cn';

type ButtonLinkProps = React.ComponentProps<typeof Link> & Parameters<typeof buttonVariants>[0];

export function ButtonLink({ variant, size, shape, className, ...props }: ButtonLinkProps) {
  return <Link {...props} className={cn(buttonVariants({ variant, size, shape }), className)} />;
}
