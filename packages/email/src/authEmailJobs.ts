import { Schema } from "effect";

const delivery = { to: Schema.String, url: Schema.Redacted(Schema.String) };

export const AuthEmailJob = Schema.Union([
	Schema.Struct({
		kind: Schema.Literals(["ConfirmAccount", "ConfirmNewAddress", "ResetPassword", "AccountAlreadyExists", "MoreCodes"]),
		...delivery,
	}),
	Schema.Struct({ code: Schema.Redacted(Schema.String), kind: Schema.Literal("SignInCode"), to: Schema.String }),
	Schema.Struct({ kind: Schema.Literal("ApproveEmailChange"), newEmail: Schema.String, ...delivery }),
]);
export type AuthEmailJob = typeof AuthEmailJob.Type;

export const authEmailJobs = { name: "email.auth-emails", schema: AuthEmailJob } as const;
