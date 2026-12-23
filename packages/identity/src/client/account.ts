import { Effect, Layer, Redacted, Schema } from "effect";
import * as Atom from "effect/reactivity/Atom";
import { accountRefusal } from "#client/accountRefusal.ts";
import { type AuthActionResult, authCall } from "#client/adapters/authCall.ts";

type Route<TInput> = (input: TInput, options: { readonly signal: AbortSignal }) => Promise<AuthActionResult<unknown, object>>;

export interface AccountRoutes {
	readonly changePassword: Route<{ currentPassword: string; newPassword: string; revokeOtherSessions: boolean }>;
	readonly requestPasswordReset: Route<{ email: string }>;
	readonly resetPassword: Route<{ newPassword: string; token: string }>;
}

const Password = Schema.Redacted(Schema.String);
const runtime = Atom.runtime(Layer.empty);

function accountCommand<TPayload extends Schema.Struct<Schema.Struct.Fields>>(
	payload: TPayload,
	send: (input: TPayload["Type"], signal: AbortSignal) => ReturnType<Route<never>>,
) {
	const call = authCall(send);
	return { payload, run: (input: TPayload["Type"]) => call(input).pipe(Effect.asVoid, Effect.mapError(accountRefusal)), runtime };
}

export function accountClient(client: AccountRoutes) {
	return {
		changePassword: accountCommand(Schema.Struct({ currentPassword: Password, newPassword: Password }), ({ currentPassword, newPassword }, signal) =>
			client.changePassword(
				{ currentPassword: Redacted.value(currentPassword), newPassword: Redacted.value(newPassword), revokeOtherSessions: true },
				{ signal },
			),
		),
		requestPasswordReset: accountCommand(Schema.Struct({ email: Schema.String }), ({ email }, signal) =>
			client.requestPasswordReset({ email }, { signal }),
		),
		resetPassword: accountCommand(Schema.Struct({ newPassword: Password, token: Schema.String }), ({ newPassword, token }, signal) =>
			client.resetPassword({ newPassword: Redacted.value(newPassword), token }, { signal }),
		),
	};
}

export type AccountClient = ReturnType<typeof accountClient>;
