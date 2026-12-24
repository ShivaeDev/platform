import { Option } from "effect";
import { usePagePath } from "#client/account/usePagePath.ts";
import type { SessionAuth } from "#client/module.ts";
import { useAction } from "#client/resultState.ts";

interface ConfirmEmailProps {
	readonly email: string;
	readonly send: NonNullable<SessionAuth["sendConfirmation"]>;
}

export function ConfirmEmail({ email, send }: ConfirmEmailProps) {
	const { data, dispatch, pending } = useAction(send);
	const path = usePagePath();
	if (Option.isSome(data)) {
		return <p role="status">We sent a confirmation link to {email}.</p>;
	}
	return (
		<div className="flex flex-wrap items-center justify-between gap-3">
			<p className="min-w-0 flex-1 basis-60">Your email isn't confirmed yet. Confirm it so you can reset your password if you forget it.</p>
			<button
				className="border-input min-h-11 cursor-pointer rounded-md border px-4 font-medium disabled:cursor-default disabled:opacity-50"
				disabled={pending}
				onClick={() => dispatch({ "callbackURL": path, email })}
				type="button"
			>
				Send confirmation link
			</button>
		</div>
	);
}
