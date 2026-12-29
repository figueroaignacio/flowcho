import { ButtonLink } from '../workspace/button-link';
import { SettingRow } from '../workspace/setting-row';
import { getAccount } from './session';
import { SignOut } from './sign-out';

/** The account row in Settings. Reads the session, so it goes under Suspense. */
export async function AccountRow() {
  const account = await getAccount();
  if (account.status === 'signed-out') {
    return (
      <SettingRow
        bare
        label="Not signed in"
        description="Momentum works the same without an account."
      >
        <ButtonLink href="/sign-in" variant="outline" className="shrink-0 max-md:h-11">
          Sign in
        </ButtonLink>
      </SettingRow>
    );
  }
  return (
    <SettingRow
      bare
      label="Signed in"
      description={
        account.status === 'signed-in'
          ? account.email
          : "Couldn't load your account. Everything else works the same."
      }
    >
      <SignOut />
    </SettingRow>
  );
}
