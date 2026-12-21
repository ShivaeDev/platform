import { Effect, FileSystem, Option, Path } from "effect";
import { nativeOrigins } from "#nativeOrigins.ts";
import { partsOf } from "#projects/partsOf.ts";
import { supplied } from "#projects/supplied.ts";
import { readCertificate } from "#server/release/adapters/readCertificate.ts";
import { associationProblems } from "#server/release/android/associationProblems.ts";
import { bundleManifest } from "#server/release/android/bundleManifest.ts";
import { bundleStrings } from "#server/release/android/bundleStrings.ts";
import { expectedPermissions } from "#server/release/android/expectedPermissions.ts";
import { javaTool } from "#server/release/android/javaTool.ts";
import type { UploadKey } from "#server/release/android/uploadKey.ts";
import { buildTool } from "#server/release/buildTool.ts";
import { configProblems } from "#server/release/bundledConfig.ts";
import { ReleaseFailed } from "#server/release/Failed.ts";
import type { ReleaseRequest } from "#server/release/Request.ts";
import { difference, refuseSignedFile } from "#server/release/refuseSignedFile.ts";
import { unpack } from "#server/release/unpack.ts";

const MANIFEST = "base/manifest/AndroidManifest.xml";
const CONFIG = "base/assets/capacitor.config.json";
const RESOURCES = "base/resources.pb";

const signatureProblems = Effect.fn("Native.signatureProblems")(function* (file: string, { alias, certificate }: UploadKey) {
	const english = "-J-Duser.language=en";
	const { stdout } = yield* buildTool("Checking the bundle's signature", yield* javaTool("jarsigner"), [english, "-verify", file]);
	if (!stdout.includes("jar verified.")) {
		return ["it is not signed"];
	}
	const signer = yield* buildTool("Reading the bundle's signer", yield* javaTool("keytool"), [english, "-printcert", "-rfc", "-jarfile", file]);
	const found = yield* readCertificate(signer.stdout);
	return difference("its signer", Option.getOrUndefined(Option.map(found, ({ fingerprint }) => fingerprint)), certificate.fingerprint).map(
		(problem) => `${problem}, the certificate of ${alias}`,
	);
});

// Compares the signed bundle with the declaration and the command, and answers with what a person should know of it.
export const checkBundle = Effect.fn("Native.checkBundle")(function* ({ app, build, root, version }: ReleaseRequest, file: string, key: UploadKey) {
	const fs = yield* FileSystem.FileSystem;
	const path = yield* Path.Path;
	const folder = path.join(path.dirname(file), "bundle");
	yield* unpack(file, folder, [MANIFEST, CONFIG, RESOURCES]);
	const manifest = bundleManifest(yield* fs.readFile(path.join(folder, MANIFEST)));
	if (Option.isNone(manifest)) {
		return yield* new ReleaseFailed({ message: "The manifest in the signed app bundle cannot be read" });
	}
	const { classes, debuggable, id, permissions } = manifest.value;
	const strings = bundleStrings(yield* fs.readFile(path.join(folder, RESOURCES)));
	const parts = partsOf(app);
	const outside = yield* supplied(root, parts).pipe(Effect.mapError(({ message }) => new ReleaseFailed({ message })));
	const { allowed, declared } = yield* expectedPermissions(root, app);
	yield* refuseSignedFile([
		...(yield* signatureProblems(file, key)),
		...(debuggable ? ["it can be debugged: a manifest sets android:debuggable"] : []),
		...difference("its id", id, app.id),
		...difference("its version", manifest.value.version, version),
		...difference("its build number", manifest.value.build, String(build)),
		...configProblems(yield* fs.readFileString(path.join(folder, CONFIG)), app),
		...associationProblems(app, manifest.value, strings),
		...parts.flatMap(({ android }) => [
			...(android?.classes?.needed ?? []).filter((name) => !classes.includes(name)).map((name) => `it has no ${name}`),
			...(android?.classes?.removed ?? [])
				.filter((name) => classes.includes(name))
				.map((name) => `it still has ${name}, which takes the messages of the app's own class`),
		]),
		...Object.entries(outside.strings).flatMap(([name, text]) => difference(`its ${name}`, strings.get(name)?.[0], text)),
		...declared.filter((name) => !permissions.includes(name)).map((name) => `it does not ask for ${name}`),
		...permissions
			.filter((name) => !allowed.includes(name))
			.map(
				(name) =>
					`it asks for ${name}, which neither the declaration nor the manifest of a plugin in package.json does, so a library brought it. Name it in the manifest of a Capacitor plugin of your own, to keep it or with tools:node="remove"`,
			),
	]);
	const asked = permissions.filter((name) => !name.startsWith(`${app.id}.`));
	return `page ${nativeOrigins(app)[1]}, permissions ${asked.join(", ")}`;
});
