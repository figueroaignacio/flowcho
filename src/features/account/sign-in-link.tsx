import { ButtonLink } from '../workspace/button-link';
import { getAccount } from './session';

/** Only for people who are not signed in. Reads the session, so it goes under Suspense. */
export async function SignInLink() {
  if ((await getAccount()).status !== 'signed-out') return null;
  return (
    <ButtonLink href="/sign-in" variant="ghost" className="max-md:h-11 max-md:px-3">
      Sign in
    </ButtonLink>
  );
}
