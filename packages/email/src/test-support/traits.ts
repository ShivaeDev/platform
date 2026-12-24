import { ConfigProvider, Layer } from "effect";
import { ProcessConfigProvider } from "@shivaedev/environment/deployment.ts";
import { email } from "#test/email.ts";

export const logMailerInProduction = email.trait("mailer", "the worker runs the log mailer with NODE_ENV=production", (engine) => {
	engine.mailer = "log";
	engine.process = Layer.succeed(ProcessConfigProvider, ConfigProvider.fromUnknown({ "NODE_ENV": "production" }));
});

export const throughResend = email.trait("mailer", "the app gives its mailer its name, icon and colours, and sends through Resend", (engine) => {
	engine.environment.RESEND_API_KEY = "re_story";
	engine.mailer = "selected";
	engine.process = Layer.succeed(ProcessConfigProvider, ConfigProvider.fromUnknown({ "NODE_ENV": "production" }));
});

export function withoutResendKey(nodeEnvironment?: "development") {
	return email.trait(
		"mailer",
		`the worker picks its mailer with ${nodeEnvironment === undefined ? "no NODE_ENV" : `NODE_ENV=${nodeEnvironment}`}, EMAIL_FROM, PUBLIC_URL and no RESEND_API_KEY`,
		(engine) => {
			engine.mailer = "selected";
			engine.process = Layer.succeed(
				ProcessConfigProvider,
				ConfigProvider.fromUnknown(nodeEnvironment === undefined ? {} : { "NODE_ENV": nodeEnvironment }),
			);
		},
	);
}
