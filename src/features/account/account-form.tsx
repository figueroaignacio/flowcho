'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import * as React from 'react';
import { Button } from '@/components/button';
import { Callout } from '@/components/callout';
import { Field } from '@/components/field';
import { Form } from '@/components/form';
import { EyeIcon } from '@/components/icons/eye';
import { EyeOffIcon } from '@/components/icons/eye-off';
import { Input } from '@/components/input';
import { cn } from '@/lib/cn';
import {
  type AccountAnswer,
  type AccountMode,
  check,
  type Credentials,
  looksLikeEmail,
  MIN_PASSWORD,
  readCredentials,
} from './account';
import { useAccountDesk } from './account-frame';
import { signIn, signUp } from './actions';

const FRAME = 'mx-auto w-full max-w-[82.5rem] px-5 md:px-15';
const LINK =
  'text-foreground focus-visible:ring-ring rounded-sm font-medium underline underline-offset-4 outline-none hover:no-underline focus-visible:ring-2 max-md:-my-3 max-md:inline-block max-md:py-3';

/** Long enough for the ball to get past the last knot. */
const LEAVE_MS = 750;

const COPY = {
  'sign-in': {
    title: 'Sign in',
    other: { ask: 'New here?', href: '/sign-up', label: 'Create an account' },
    submit: 'Sign in',
    enter: signIn,
  },
  'sign-up': {
    title: 'Create your account',
    other: { ask: 'Already have one?', href: '/sign-in', label: 'Sign in' },
    submit: 'Create account',
    enter: signUp,
  },
} as const;

const SCHEMAS = {
  'sign-in': schemaFor('sign-in'),
  'sign-up': schemaFor('sign-up'),
};

function schemaFor(mode: AccountMode) {
  return {
    safeParse(data: unknown) {
      const credentials: Credentials = readCredentials(data as Record<string, unknown>);
      const errors = check(credentials, mode);
      if (!errors) return { success: true as const, data: credentials };
      const issues = Object.entries(errors).map(([name, message]) => ({ path: [name], message }));
      return { success: false as const, error: { issues } };
    },
  };
}

/** Tells the lane where the fields are, so the knots stand over the password. */
function useLaneStops(formRef: React.RefObject<HTMLFormElement | null>) {
  const { setLane } = useAccountDesk();
  React.useLayoutEffect(() => {
    const form = formRef.current;
    if (!form) return;
    const measure = () => {
      const wide = document.documentElement.clientWidth;
      const [email, password, submit] = ['[name=email]', '[name=password]', '[type=submit]'].map(
        (part) => form.querySelector(part)!.getBoundingClientRect(),
      ) as [DOMRect, DOMRect, DOMRect];
      const stacked = password.left < email.right;
      setLane((lane) => ({
        ...lane,
        ...(stacked
          ? { start: 0.13, pins: [0.27, 0.8] as const, gate: 0.88 }
          : {
              start: (email.left + email.width / 2) / wide,
              pins: [password.left / wide, password.right / wide] as const,
              gate: (submit.left + submit.width / 2) / wide,
            }),
      }));
    };
    const observer = new ResizeObserver(measure);
    observer.observe(form);
    return () => observer.disconnect();
  }, [formRef, setLane]);
}

export function AccountForm({ mode }: { mode: AccountMode }) {
  const { title, other, submit, enter } = COPY[mode];
  const { email, setEmail, setLane } = useAccountDesk();
  const router = useRouter();
  const formRef = React.useRef<HTMLFormElement>(null);
  // Set on the field and the input alike, so labels work before React does.
  const id = React.useId();
  const [password, setPassword] = React.useState('');
  const [shown, setShown] = React.useState(false);
  const [answer, send, pending] = React.useActionState(
    async (_: AccountAnswer | null, form: FormData | null) => (form ? enter(form) : null),
    null,
  );
  const entered = answer?.entered === true;
  const errors = answer && !answer.entered ? answer.errors : undefined;
  const taken = answer && !answer.entered ? answer.taken : false;

  // A refused password is written again from the start: the knots come back with it.
  const [seen, setSeen] = React.useState(answer);
  if (answer !== seen) {
    setSeen(answer);
    if (errors?.password) setPassword('');
  }

  useLaneStops(formRef);
  React.useEffect(() => {
    setLane((lane) => ({
      ...lane,
      ready: looksLikeEmail(email),
      down: password.length,
      phase: entered ? 'open' : pending ? 'waiting' : 'filling',
    }));
  }, [email, password, entered, pending, setLane]);

  React.useEffect(() => {
    if (!entered) return;
    const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
    const id = setTimeout(() => router.replace('/focus'), still ? 0 : LEAVE_MS);
    return () => clearTimeout(id);
  }, [entered, router]);

  // Next keeps a page you leave in memory. This one comes back empty.
  React.useEffect(
    () => () => {
      setPassword('');
      setShown(false);
      React.startTransition(() => send(null));
    },
    [send],
  );

  return (
    <>
      <div className={cn(FRAME, 'row-start-1 flex flex-col justify-end gap-3 pt-4 md:gap-5')}>
        <h1 className="text-[clamp(2.75rem,8vw,7rem)] leading-[0.94] font-semibold tracking-[-0.045em] text-balance">
          {title}
        </h1>
        <p className="text-muted-strong text-[17px] md:text-[19px]">
          {other.ask}{' '}
          <Link href={other.href} className={LINK}>
            {other.label}
          </Link>
        </p>
      </div>

      <div className={cn(FRAME, 'row-start-3 flex flex-col gap-6 pb-10 md:pb-12')}>
        <Form
          ref={formRef}
          variant="plain"
          schema={SCHEMAS[mode]}
          action={send}
          errors={errors}
          aria-label={title}
          className="gap-5 md:grid md:min-h-34 md:content-start md:grid-cols-[minmax(0,1fr)_minmax(0,1.2fr)_auto] md:items-start md:gap-x-8"
        >
          <Form.Field id={`${id}email`} name="email">
            <Field.Label>Email</Field.Label>
            <Field.Control>
              <Input
                id={`${id}email`}
                size="lg"
                type="email"
                autoComplete="username"
                autoCapitalize="none"
                spellCheck={false}
                required
                className="max-md:h-11"
                value={email}
                onChange={(event) => setEmail(event.target.value)}
              />
            </Field.Control>
            {taken && (
              <Field.Description>
                Yours? <Link href="/sign-in">Sign in with it</Link>
              </Field.Description>
            )}
            <Field.Error />
          </Form.Field>

          <Form.Field id={`${id}password`} name="password">
            <Field.Label>Password</Field.Label>
            <Field.Control>
              <Input
                id={`${id}password`}
                size="lg"
                type={shown ? 'text' : 'password'}
                autoComplete={mode === 'sign-up' ? 'new-password' : 'current-password'}
                autoCapitalize="none"
                spellCheck={false}
                required
                minLength={mode === 'sign-up' ? MIN_PASSWORD : undefined}
                className="pe-12 max-md:h-11"
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                rightIcon={
                  <Button
                    variant="ghost"
                    size="icon"
                    aria-label={shown ? 'Hide password' : 'Show password'}
                    className="pointer-events-auto -me-2 size-8 max-md:-me-3 max-md:size-11"
                    onClick={() => setShown(!shown)}
                  >
                    {shown ? <EyeOffIcon /> : <EyeIcon />}
                  </Button>
                }
              />
            </Field.Control>
            {mode === 'sign-up' && (
              <Field.Description className="flex justify-between gap-4">
                At least {MIN_PASSWORD} characters
                <span aria-hidden="true" className="tabular-nums">
                  {Math.min(password.length, MIN_PASSWORD)} of {MIN_PASSWORD}
                </span>
              </Field.Description>
            )}
            <Field.Error />
          </Form.Field>

          <Form.Submit size="lg" loading={entered} className="max-md:h-12 md:mt-7">
            {submit}
          </Form.Submit>
        </Form>

        {errors?.form && (
          <Callout role="alert" variant="destructive" shape="plain" className="max-w-xl">
            <Callout.Content>{errors.form}</Callout.Content>
          </Callout>
        )}
        <p className="text-muted-foreground text-[15px] text-pretty">
          The sessions in this browser join your account. Mixes and settings stay here.
        </p>
      </div>
    </>
  );
}
