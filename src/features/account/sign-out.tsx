'use client';

import * as React from 'react';
import { Button } from '@/components/button';
import { useToast } from '@/components/toast';
import { signOut } from './actions';
import { handOver } from './keeper';

export function SignOut() {
  const { toast } = useToast();
  const [pending, start] = React.useTransition();
  return (
    <Button
      variant="outline"
      className="shrink-0 max-md:h-11"
      loading={pending}
      onClick={() =>
        start(async () => {
          try {
            const all = await handOver(signOut);
            toast({
              title: 'Signed out',
              description: all
                ? 'Your sessions are in your account.'
                : 'Some sessions did not get to your account. They wait here until you sign in again.',
            });
          } catch {
            toast({
              title: "Couldn't sign you out",
              description: 'Check your connection and try again.',
            });
          }
        })
      }
    >
      Sign out
    </Button>
  );
}
