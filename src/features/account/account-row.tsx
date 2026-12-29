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
        description="Everything works without one. An account adds your whole year."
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
      wide
      label="Signed in"
      description={
        account.status === 'signed-in'
          ? account.email
          : "Couldn't load your account. Everything else works the same."
      }
    >
      <div className="flex shrink-0 gap-3 *:max-sm:flex-1">
        {/* From md up the sidebar has it. */}
        <ButtonLink href="/account" variant="outline" className="h-11 md:hidden">
          See your year
        </ButtonLink>
        <SignOut />
      </div>
    </SettingRow>
  );
}
