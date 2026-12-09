import { Effect, Schema } from "effect";
import * as AtomRegistry from "effect/reactivity/AtomRegistry";
import { createElement } from "react";
import { render } from "@shivaedev/test-story/client/adapters/react.ts";
import { reactAct } from "@shivaedev/test-story/client/reactAct.ts";
import { screenDriver } from "@shivaedev/test-story/server/screenDriver.ts";
import { storyKit } from "@shivaedev/test-story/server/storyKit.ts";
import { form } from "#form.ts";
import { useField, useSubmit } from "#react.ts";

function makeNameForm() {
	return form(Schema.Struct({ name: Schema.NonEmptyString }), {
		initialValues: { name: "ada" },
		onSubmit: (_value, submitter) => submitter.fail("name", "Already used"),
	});
}

function NameScreen({ model }: { readonly model: ReturnType<typeof makeNameForm> }) {
	const name = useField(model, "name");
	const submit = useSubmit(model);
	return createElement(
		"div",
		null,
		createElement(
			"label",
			null,
			"Name",
			createElement("input", {
				name: name.name,
				onBlur: name.onBlur,
				onInput: (event) => name.onChange(event.currentTarget.value),
				value: name.value,
			}),
		),
		name.error && createElement("span", { role: "alert" }, name.error),
		createElement("button", { onClick: submit.run, type: "button" }, "Save"),
	);
}

export const rejectedNameScreen = storyKit({
	clock: "test",
	create: () => {
		const model = makeNameForm();
		return Effect.map(render(createElement(NameScreen, { model })), (view) => ({ model, view }));
	},
	inspect: ({ view }) => view.container.innerHTML,
	name: "rejected name screen",
	stages: ["screen"],
	verbs: ({ model, view }, story) => {
		const driver = screenDriver({ act: reactAct, root: view.container, tell: story.tell });
		function perform(line: string, action: () => void | Promise<void>) {
			return Effect.promise(async () => {
				story.tell(line);
				await reactAct(action);
			});
		}
		return {
			enterName: (value: string) => driver.enter({ label: "Name" }, value),
			focusName: () => driver.focus({ label: "Name" }),
			leaveName: () => driver.blur({ label: "Name" }),
			message: () => Effect.sync(() => view.container.querySelector('[role="alert"]')?.textContent),
			submit: () =>
				perform("submit the name", async () => {
					const button = view.container.querySelector("button");
					if (button === null) {
						throw new Error("The Save button is missing");
					}
					button.click();
					await Effect.runPromise(Effect.exit(AtomRegistry.getResult(view.registry, model.submit, { suspendOnWaiting: true })));
				}),
		};
	},
});
