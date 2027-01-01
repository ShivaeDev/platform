import { Schema } from "effect";
import { isPurposeName } from "#isPurposeName.ts";
import { keysOf } from "#keysOf.ts";

// Xcode reads the path from the generated project, so it holds nothing that Xcode would take for more than a name.
const Folder = Schema.String.check(
	Schema.isPattern(/^(?:[\w-]+\/)*[\w-]+$/u, {
		expected: "the path of a folder from the application's folder, such as native/widgets: letters, digits, - and _",
	}),
);

export const PurposeText = Schema.String.check(
	Schema.isPattern(/^\S(?:.*\S)?$/u, { expected: "the sentence iOS shows the person: one line without a space at either end" }),
);

const Purposes = keysOf(PurposeText, (key) =>
	isPurposeName(key) ? undefined : "Expected the name of a purpose string, such as NSCameraUsageDescription",
);

const ASSOCIATED_DOMAINS = "com.apple.developer.associated-domains";

const Entitlements = keysOf(Schema.Union([Schema.Boolean, Schema.String, Schema.Array(Schema.String)]), (key) => {
	if (key === ASSOCIATED_DOMAINS) {
		return `Expected an entitlement that the declaration does not write itself; ${ASSOCIATED_DOMAINS} comes from association`;
	}
	return /^[a-z][\da-z-]*(?:\.[\da-z-]+)*$/iu.test(key)
		? undefined
		: "Expected the name of an entitlement, words joined by dots, such as com.apple.developer.healthkit";
});

export const IosSettings = Schema.Struct({
	entitlements: Schema.optionalKey(Entitlements),
	purposes: Schema.optionalKey(Purposes),
	widgets: Schema.optionalKey(Folder),
});
