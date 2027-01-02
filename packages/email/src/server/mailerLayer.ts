import { Config, Effect, Layer } from "effect";
import { isDeployment } from "@shivaedev/environment/deployment.ts";
import { publicOrigin } from "@shivaedev/environment/publicOrigin.ts";
import { PermanentFailure } from "@shivaedev/jobs/server/PermanentFailure.ts";
import { resendMailerLayer } from "#server/adapters/resendMailerLayer.ts";
import { Mailer } from "#server/log-mailer/service.ts";
import { MailLook } from "#server/MailLook.ts";

// Railway hands over a variable that nobody set as empty text.
function unset(name: string) {
	return Config.String(name).pipe(
		Config.withDefault(""),
		Config.map((value) => value === ""),
	);
}

const noAccount = Layer.effect(
	Mailer,
	Effect.as(
		Effect.logWarning("This app has no mail account, so it sends no mails. Set RESEND_API_KEY and EMAIL_FROM on the service that runs its jobs."),
		{
			send: () =>
				Effect.fail(
					new PermanentFailure({
						reason: "This app has no mail account yet. Set RESEND_API_KEY and EMAIL_FROM on the service that runs its jobs, then run this job again.",
					}),
				),
		},
	),
);

export function mailerLayer(look: MailLook) {
	const mailer = Layer.unwrap(
		Effect.gen(function* () {
			if (!(yield* isDeployment)) {
				return Mailer.layer;
			}
			yield* publicOrigin;
			if ((yield* unset("RESEND_API_KEY")) && (yield* unset("EMAIL_FROM"))) {
				return noAccount;
			}
			yield* Config.String("EMAIL_FROM");
			return resendMailerLayer();
		}),
	);
	return Layer.merge(mailer, Layer.succeed(MailLook, look));
}
