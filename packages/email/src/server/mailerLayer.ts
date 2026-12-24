import { Config, Effect, Layer } from "effect";
import { isDeployment } from "@shivaedev/environment/deployment.ts";
import { publicOrigin } from "@shivaedev/environment/publicOrigin.ts";
import { resendMailerLayer } from "#server/adapters/resendMailerLayer.ts";
import { Mailer } from "#server/log-mailer/service.ts";

export function mailerLayer() {
	return Layer.unwrap(
		Effect.gen(function* () {
			if (!(yield* isDeployment)) {
				return Mailer.layer;
			}
			yield* Config.String("EMAIL_FROM");
			yield* publicOrigin;
			return resendMailerLayer();
		}),
	);
}
