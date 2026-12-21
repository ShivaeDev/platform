import { Effect, Path, Schema } from "effect";
import { buildTool } from "#server/release/buildTool.ts";
import { ReleaseFailed } from "#server/release/Failed.ts";

const Properties = Schema.fromJsonString(Schema.Record(Schema.String, Schema.Unknown));

const readProperties = Effect.fn("Native.readProperties")(function* (what: string, input: { readonly file: string } | { readonly text: string }) {
	const [source, options] = "file" in input ? [input.file, {}] : ["-", { input: input.text }];
	const { stdout } = yield* buildTool(`Reading ${what}`, "plutil", ["-convert", "json", "-o", "-", source], options);
	return yield* Schema.decodeEffect(Properties)(stdout).pipe(
		Effect.mapError(() => new ReleaseFailed({ message: `${what} in the signed app cannot be read` })),
	);
});

// The entitlements and properties of a signed app or extension.
export const readSigned = Effect.fn("Native.readSigned")(function* (bundle: string) {
	const path = yield* Path.Path;
	yield* buildTool("Checking the app's signature", "codesign", ["--verify", "--strict", bundle]);
	const signature = yield* buildTool("Reading the app's entitlements", "codesign", ["--display", "--entitlements", "-", "--xml", bundle]);
	return {
		entitlements: yield* readProperties("the entitlements", { text: signature.stdout }),
		properties: yield* readProperties("Info.plist", { file: path.join(bundle, "Info.plist") }),
	};
});
