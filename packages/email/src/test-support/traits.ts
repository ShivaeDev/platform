import { ConfigProvider, Layer } from "effect";
import { ProcessConfigProvider } from "@shivaedev/environment/deployment.ts";
import { email } from "#test/email.ts";

export function rateLimited(header?: string) {
	return email.trait("provider", `Resend asks for Retry-After ${header}`, (engine) =>
		engine.mail.endpoint.scriptFault("send", {
			kind: "status",
			reply: {
				body: { message: "Rate limited", name: "rate_limit_exceeded", statusCode: 429 },
				headers: header === undefined ? {} : { "retry-after": header },
				status: 429,
			},
		}),
	);
}

export const unavailableTwice = email.trait("provider", "Resend fails the first two attempts", function* (engine) {
	for (let attempt = 0; attempt < 2; attempt += 1) {
		yield* engine.mail.endpoint.scriptFault("send", {
			kind: "status",
			reply: { body: { message: "Unavailable", name: "internal_server_error", statusCode: 500 }, status: 500 },
		});
	}
});

function echoingLink(name: string, statusCode: number) {
	return {
		kind: "status",
		reply: { body: { message: "alice@example.test https://app.test/confirm?token=secret-link", name, statusCode }, status: statusCode },
	} as const;
}

export const unavailable = email.trait("provider", "Resend fails every attempt and echoes the secret link", (engine) =>
	engine.mail.endpoint.scriptFault("send", echoingLink("internal_server_error", 500), { repeat: true }),
);

export function answers(status: number, type: string) {
	return email.trait("provider", `Resend answers ${status} ${type} and quotes the recipient and the secret link`, (engine) =>
		engine.mail.endpoint.scriptFault("send", echoingLink(type, status)),
	);
}

export const unreachable = email.trait("provider", "the connection to Resend drops", (engine) =>
	engine.mail.endpoint.scriptFault("send", { kind: "drop" }),
);

export const development = email.trait("provider", "the worker uses the development log mailer", (engine) => {
	engine.mailer = "log";
});

export const production = email.trait("provider", "the worker runs the development log mailer with NODE_ENV=production", (engine) => {
	engine.mailer = "log";
	engine.process = Layer.succeed(ProcessConfigProvider, ConfigProvider.fromUnknown({ "NODE_ENV": "production" }));
});

export function hostedWith(nodeEnvironment: string | undefined) {
	const named = nodeEnvironment === undefined ? "no NODE_ENV" : `NODE_ENV=${nodeEnvironment}`;
	return email.trait(
		"provider",
		`a process with ${named} runs the worker, which picks its mailer with EMAIL_FROM and no RESEND_API_KEY`,
		(engine) => {
			engine.mailer = "selected";
			engine.process = Layer.succeed(
				ProcessConfigProvider,
				ConfigProvider.fromUnknown(nodeEnvironment === undefined ? {} : { "NODE_ENV": nodeEnvironment }),
			);
			engine.environment = { "EMAIL_FROM": "App <app@example.test>" };
		},
	);
}
