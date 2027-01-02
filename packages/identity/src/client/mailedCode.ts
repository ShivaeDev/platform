import { Clock, Duration, Effect, Schema } from "effect";
import { AuthFailure } from "#client/AuthFailure.ts";
import type { AccountRoutes } from "#client/account.ts";
import { accountCommand } from "#client/accountCommand.ts";
import { askedCode } from "#client/adapters/askedCode.ts";
import { authCall } from "#client/adapters/authCall.ts";
import { continuedSignIn } from "#client/adapters/continuedSignIn.ts";
import { ASK_CODE_PATH, AskCode, AskedCode, CODE_LIVES, CodeTicket, USE_CODE_PATH, UseCode } from "#mailedCode.ts";

const readTicket = Schema.decodeUnknownEffect(CodeTicket);
const Given = { asked: AskedCode, code: UseCode.fields.code, name: UseCode.fields.name };

// `sendCode` mails six digits and answers with what the page has to show again beside them. `signInWithCode` takes both.
export function mailedCode(client: AccountRoutes) {
	const ask = authCall((body: typeof AskCode.Type, signal) => client.$fetch(ASK_CODE_PATH, { body, method: "POST", signal }));
	const use = authCall(({ asked: { email, ticket }, ...typed }: Schema.Struct<typeof Given>["Type"], signal) =>
		client.$fetch(USE_CODE_PATH, { body: continuedSignIn({ ...typed, email, ticket }), method: "POST", signal }),
	);
	return {
		// What this browser asked for in the last ten minutes, for a page that was closed meanwhile.
		askedCode: askedCode.read,
		forgetCode: askedCode.forget,
		sendCode: accountCommand(
			"sendCode",
			AskCode.fields,
			Effect.fnUntraced(function* ({ email }) {
				const { ticket } = yield* readTicket(yield* ask({ email })).pipe(
					Effect.catchTag("SchemaError", (cause) => Effect.fail(new AuthFailure({ cause, code: "UNKNOWN" }))),
				);
				const asked = { email, ticket, until: (yield* Clock.currentTimeMillis) + Duration.toMillis(CODE_LIVES) };
				yield* askedCode.remember(asked);
				return asked;
			}),
			{ email: "email" },
		),
		signInWithCode: accountCommand("signInWithCode", Given, (given) => Effect.tap(use(given), askedCode.forget), { code: "code" }),
	};
}
