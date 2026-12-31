import type { NativeApp } from "#NativeApp.ts";

const CERTIFICATE = "0A:2F:54:79:9E:C3:E8:0D:32:57:7C:A1:C6:EB:10:35:5A:7F:A4:C9:EE:13:38:5D:82:A7:CC:F1:16:3B:60:85";

export const notes = {
	app: {
		background: "#0d1117",
		collects: ["Name", "EmailAddress"],
		icon: "native/icon.png",
		id: "com.example.notes",
		mark: "native/mark.png",
		name: "Notes",
		origin: "https://notes.example.com",
	} satisfies NativeApp,
	association: { appleTeam: "ABCDE12345", playCertificates: [CERTIFICATE] } satisfies NativeApp["association"],
	certificate: CERTIFICATE,
	// What a health reader, a barcode scanner and a voice recorder of the app's own would need, and its widgets.
	ios: {
		entitlements: {
			"com.apple.developer.healthkit": true,
			"com.apple.developer.healthkit.access": [],
			"com.apple.developer.healthkit.background-delivery": true,
		},
		purposes: {
			"NSCameraUsageDescription": "Notes scans a barcode into a note.",
			"NSHealthShareUsageDescription": "Notes shows your steps beside your notes of the day.",
			"NSHealthUpdateUsageDescription": "Notes saves the walks you note down.",
			"NSMicrophoneUsageDescription": "Notes records a voice note.",
		},
		widgets: "native/widgets",
	} satisfies NativeApp["ios"],
	// How the app declares each part.
	parts: {
		haptics: true,
		push: {
			actions: {
				usual: [
					{ id: "log", title: "Log it" },
					{ id: "other", opens: true, title: "Something else" },
					{ id: "note", reply: "What did you do?", title: "Write" },
				],
			},
			channel: "Reminders",
			sounds: { chime: "native/chime.wav" },
		},
		storeUpdates: true,
		tabBar: {
			dark: { background: "#161b22", badge: "#f2cc60", badgeText: "#0d1117", inactive: "#8b949e", tint: "#4ade80" },
			light: { background: "#ffffff", inactive: "#57606a", tint: "#15803d" },
		},
		updates: {
			minimumBuild: { android: 1, ios: 1 },
			publicKey:
				"MIIBIjANBgkqhkiG9w0BAQEFAAOCAQ8AMIIBCgKCAQEAhMdxZRj53Z2PorumlGlTG/ZFFAxMGD9urJw0bdlys/XH61CxlsbWvqkaQTDOomYY7P5S77cfsCrvWgKEBrRO8hll9U0Mla7HrgoU+Q5t3rGbiphcdZbu2o4aNZWp2oAWczvmCnGPwNmbjac/5t0iDVPCc36/80rfwcrpiwLqr05XYVvR86vlCVFefBYWDuy6du6h5HG02CzEQJt3iOR2qhmQYhxrqnawbm/fXCFOoZq39xAZg/2kiwzLrXP/hRpb/DHu/GbRXjMlMDRkWAUe+DKvhUpeGcqcQtxzXmesdXEmf9fh+kr749kKIS6z7WPeMhU92y7eMV7P9KvvJj3V0QIDAQAB",
		},
	} satisfies Required<NonNullable<NativeApp["parts"]>>,
};
