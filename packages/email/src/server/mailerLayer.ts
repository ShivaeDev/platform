import { Config, Effect, Layer } from "effect";
import { resendMailerLayer } from "#server/adapters/resendMailerLayer.ts";
import { isProduction } from "#server/isProduction.ts";
import { Mailer } from "#server/log-mailer/service.ts";

export function mailerLayer() {
	return Layer.unwrap(
		Effect.gen(function* () {
			if (!(yield* isProduction)) {
				return Mailer.layer;
			}
			yield* Config.String("EMAIL_FROM");
			return resendMailerLayer();
		}),
	);
}
