'use client';

import * as React from 'react';
import { Button } from '@/components/button';
import { useToast } from '@/components/toast';
import { signOut } from './actions';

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
          await signOut();
          toast({ title: 'Signed out' });
        })
      }
    >
      Sign out
    </Button>
  );
}
