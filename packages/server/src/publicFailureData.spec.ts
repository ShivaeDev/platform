import { expect } from "vitest";
import { deeplyNested, publicFailures } from "#test/app-host/publicFailures.ts";
import { host } from "#test/app-host/story.ts";

host.it(
	"a failure with a long list, many fields, deep nesting and long text reaches the native client whole",
	[publicFailures],
	function* ({ publicFailure }) {
		const payload = {
			items: Array.from({ length: 500 }, (_, index) => index),
			nested: deeplyNested(20),
			note: "public detail ".repeat(300),
			wide: Object.fromEntries(Array.from({ length: 500 }, (_, index) => [`field${index}`, `public value ${index}`])),
		};

		expect(yield* publicFailure(payload)).toStrictEqual(payload);
	},
);
