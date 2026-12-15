import { expect } from "vitest";
import { notes } from "#test/notes.ts";
import { phoneProjects, synced } from "#test/phoneProjects.ts";
import { pkcs1Pem } from "#test/pkcs1Pem.ts";

phoneProjects.it(
	"the updates part tells its plugin the declared key, so it installs only what that key sealed, and keeps it from its maker's service",
	[synced()],
	function* ({ addsParts, syncs, updaterSettings }) {
		yield* addsParts("updates");
		yield* syncs();

		const settings = {
			allowManualBundleError: false,
			allowModifyAppId: false,
			allowModifyUrl: false,
			allowPreview: false,
			allowShakeChannelSelector: false,
			autoUpdate: false,
			channelUrl: "",
			"disableJSLogging": true,
			osLogging: false,
			publicKey: pkcs1Pem(notes.parts.updates.publicKey),
			resetWhenUpdate: true,
			shakeMenu: false,
			statsUrl: "",
			updateUrl: "",
			version: expect.stringMatching(/^0\.0\.0\+\d+-[\da-f]{64}$/u),
		};
		expect(yield* updaterSettings()).toStrictEqual([settings, settings]);
	},
);

phoneProjects.it(
	"no build of either phone writes what the page and its plugins say, such as the login, to the device log",
	[],
	function* ({ configs, syncs }) {
		yield* syncs();

		expect(yield* configs()).toStrictEqual([
			{ hostname: "app.notes.example.com", logs: "none" },
			{ hostname: "app.notes.example.com", logs: "none" },
		]);
	},
);
