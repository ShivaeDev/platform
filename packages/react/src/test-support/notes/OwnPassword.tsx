import { Redacted } from "effect";
import { useAction } from "#client/resultState.ts";
import { useAuth } from "#client/useAuth.ts";

const typed = { currentPassword: Redacted.make("the-old-password"), newPassword: Redacted.make("a-new-password") };

export function OwnPassword() {
	const changing = useAction(useAuth().changePassword, { notices: { onSuccess: () => ({ message: "Password changed." }) } });
	return (
		<button aria-busy={changing.pending} onClick={() => changing.dispatch(typed)} type="button">
			Change password
		</button>
	);
}
