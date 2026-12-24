import { Config, Effect, Layer } from "effect";
import { isDeployment } from "@shivaedev/environment/deployment.ts";
import { publicOrigin } from "@shivaedev/environment/publicOrigin.ts";
import { resendMailerLayer } from "#server/adapters/resendMailerLayer.ts";
import { Mailer } from "#server/log-mailer/service.ts";
import { MailLook } from "#server/MailLook.ts";

export function mailerLayer(look: MailLook) {
	const mailer = Layer.unwrap(
		Effect.gen(function* () {
			if (!(yield* isDeployment)) {
				return Mailer.layer;
			}
			yield* Config.String("EMAIL_FROM");
			yield* publicOrigin;
			return resendMailerLayer();
		}),
	);
	return Layer.merge(mailer, Layer.succeed(MailLook, look));
}
