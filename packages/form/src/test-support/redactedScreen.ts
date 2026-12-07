import { Effect, Redacted, Schema } from "effect";
import * as AsyncResult from "effect/reactivity/AsyncResult";
import { act, createElement } from "react";
import { expectNoReactWarnings, render } from "@shivaedev/test-story/client/adapters/react.ts";
import { screenDriver } from "@shivaedev/test-story/server/screenDriver.ts";
import { storyKit } from "@shivaedev/test-story/server/storyKit.ts";
import { form } from "#form.ts";
import { useField, useSubmit } from "#react.ts";
import { useFieldAt } from "#useFieldAt.ts";

Object.assign(globalThis, { "IS_REACT_ACT_ENVIRONMENT": true });
expectNoReactWarnings();

type Secret = "password" | "recovery" | "token" | "vault.pin";

function revealed(value: unknown) {
	return Redacted.isRedacted(value) ? { label: value.label ?? null, redacted: String(value), value: Redacted.value(value) } : { plain: value };
}

function makeSecrets() {
	return form(
		Schema.Struct({
			password: Schema.Redacted(Schema.NonEmptyString),
			recovery: Schema.optional(Schema.Redacted(Schema.String)),
			token: Schema.Redacted(Schema.String, { label: "token" }),
			vault: Schema.Struct({ pin: Schema.Redacted(Schema.String) }),
		}),
		{
			initialValues: { password: Redacted.make(""), token: Redacted.make("", { label: "token" }), vault: { pin: Redacted.make("") } },
			onSubmit: (values) =>
				Effect.succeed({
					password: revealed(values.password),
					pin: revealed(values.vault.pin),
					token: revealed(values.token),
					...(values.recovery === undefined ? {} : { recovery: revealed(values.recovery) }),
				}),
		},
	);
}

type Secrets = ReturnType<typeof makeSecrets>;

function SecretScreen({ model }: { readonly model: Secrets }) {
	const password = useField(model, "password");
	const recovery = useField(model, "recovery");
	const token = useField(model, "token");
	const pin = useFieldAt(model, ["vault", "pin"]);
	const submit = useSubmit(model);
	return createElement(
		"div",
		null,
		...[password, recovery, token, pin].map((field) =>
			createElement(
				"div",
				{ key: field.name },
				createElement(
					"label",
					null,
					field.name,
					createElement("input", {
						name: field.name,
						onBlur: field.onBlur,
						onChange: (event: { readonly target: { readonly value: string } }) => field.onChange(event.target.value),
						type: "text",
						value: field.value ?? "",
					}),
				),
				createElement("span", { "data-error": field.name, role: "alert" }, field.error),
			),
		),
		createElement("button", { onClick: submit.run, type: "button" }, "Save"),
		createElement("output", null, AsyncResult.isSuccess(submit.result) ? JSON.stringify(submit.result.value) : "unsaved"),
	);
}

export const redactedScreen = storyKit({
	create: () => {
		const model = makeSecrets();
		return render(createElement(SecretScreen, { model })).pipe(Effect.map((view) => ({ model, view })));
	},
	inspect: ({ view }) => view.container.innerHTML,
	name: "redacted inputs",
	stages: ["screen"],
	verbs: ({ model, view }, story) => {
		const driver = screenDriver({ act, root: view.container, tell: story.tell });
		return {
			enter: (name: Secret, value: string) => driver.enter({ name, role: "textbox" }, value),
			held: (name: Secret) =>
				Effect.sync(() => JSON.stringify(revealed(name === "vault.pin" ? model.fieldAt(["vault", "pin"]).value : model.field(name).value))),
			message: (name: Secret) => Effect.sync(() => view.container.querySelector(`[data-error="${name}"]`)?.textContent),
			saved: () => Effect.sync(() => view.container.querySelector("output")?.textContent),
			shown: (name: Secret) => Effect.sync(() => driver.value({ name, role: "textbox" })),
			submit: () => driver.click({ name: "Save", role: "button" }),
		};
	},
});
