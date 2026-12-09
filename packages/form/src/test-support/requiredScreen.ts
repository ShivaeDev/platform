import { Effect } from "effect";
import { createElement } from "react";
import { render } from "@shivaedev/test-story/client/adapters/react.ts";
import { reactAct } from "@shivaedev/test-story/client/reactAct.ts";
import { screenDriver } from "@shivaedev/test-story/server/screenDriver.ts";
import { storyKit } from "@shivaedev/test-story/server/storyKit.ts";
import { form } from "#form.ts";
import { useField } from "#react.ts";
import { RequiredFields, requiredConfig } from "#test/requiredFields.ts";

function RequiredScreen({ order }: { readonly order: ReturnType<typeof makeRequiredForm> }) {
	const name = useField(order, "name");
	return createElement(
		"label",
		null,
		"Name",
		createElement("input", {
			name: name.name,
			onBlur: name.onBlur,
			onChange: (event) => name.onChange(event.currentTarget.value),
			value: name.value,
		}),
		name.error && createElement("span", { role: "alert" }, name.error),
	);
}

function makeRequiredForm() {
	return form(RequiredFields, requiredConfig);
}

export const requiredScreen = storyKit({
	clock: "test",
	create: () => render(createElement(RequiredScreen, { order: makeRequiredForm() })),
	inspect: (view) => view.container.innerHTML,
	name: "required name screen",
	stages: ["screen"],
	verbs: (view, story) => {
		const driver = screenDriver({ act: reactAct, root: view.container, tell: story.tell });
		return {
			focusName: () => driver.focus({ label: "Name" }),
			leaveName: () => driver.blur({ label: "Name" }),
			message: () => Effect.sync(() => view.container.querySelector('[role="alert"]')?.textContent),
		};
	},
});
