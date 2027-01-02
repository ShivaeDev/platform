import { describe, expect, it } from "vitest";
import { defineNativeApp } from "#defineNativeApp.ts";
import { notes } from "#test/notes.ts";

function declaring(app: object) {
	return () => Reflect.apply(defineNativeApp, undefined, [app]);
}

describe("defineNativeApp", () => {
	it("answers an accepted declaration as it was written", () => {
		const app = {
			...notes.app,
			association: { ...notes.association, links: ["/", "/join/*", "/reset-password", "/help/getting-started"] },
			ios: { ...notes.ios, purposes: { ...notes.ios.purposes, "NFCReaderUsageDescription": "Notes reads a tag into a note." } },
			origin: "https://notes.example.com:8443",
			parts: notes.parts,
		} as const;

		expect(defineNativeApp(app)).toStrictEqual(app);
	});

	it("reports every wrong field and every unknown key at once", () => {
		const wrong = {
			appScheme: false,
			asociation: notes.association,
			association: { appleTeam: "ABCDE1234", links: ["join"], playCertificates: ["0A:2F"] },
			background: "navy",
			collects: ["Email"],
			icon: "/pictures/icon.png",
			id: "notes",
			ios: {
				entitlements: { "com.apple.developer.associated-domains": [], "health kit": true },
				purposes: { "NSCameraUsageDescription": "" },
				widgets: "../widgets",
			},
			mark: "native/mark.svg",
			name: "",
			origin: "http://notes.example.com",
			parts: {
				haptics: false,
				push: { channel: "", looks: { evening: { color: "violet", icon: "native/evening.svg", pictures: {} } } },
				storeUpdates: false,
				tabBar: { dark: notes.parts.tabBar.dark, light: { ...notes.parts.tabBar.light, tint: "green" } },
				updates: { minimumBuild: { android: 0, ios: 1 }, publicKey: "none" },
			},
		};

		expect(declaring(wrong)).toThrowErrorMatchingInlineSnapshot(`
			[SchemaError: Expected no excess property
			  at ["asociation"]
			Expected true
			  at ["appScheme"]
			Expected an Apple team id of ten capital letters and digits, such as ABCDE12345
			  at ["association"]["appleTeam"]
			Expected a string matching template literal parts
			  at ["association"]["links"][0]
			Expected a SHA-256 certificate fingerprint as Play Console shows it: 32 pairs of capital hex digits joined by colons
			  at ["association"]["playCertificates"][0]
			Expected a color written as # and six hex digits, such as #0d1117
			  at ["background"]
			Expected "AdvertisingData" | "AudioData" | "BrowsingHistory" | "CoarseLocation" | "Contacts" | "CrashData" | "CreditInfo" | "CustomerSupport" | "DeviceID" | "EmailAddress" | "EmailsOrTextMessages" | "EnvironmentScanning" | "Fitness" | "GameplayContent" | "Hands" | "Head" | "Health" | "Name" | "OtherDataTypes" | "OtherDiagnosticData" | "OtherFinancialInfo" | "OtherUsageData" | "OtherUserContactInfo" | "OtherUserContent" | "PaymentInfo" | "PerformanceData" | "PhoneNumber" | "PhotosorVideos" | "PhysicalAddress" | "PreciseLocation" | "ProductInteraction" | "PurchaseHistory" | "SearchHistory" | "SensitiveInfo" | "UserID"
			  at ["collects"][0]
			Expected the path of a PNG file from the application's folder, such as native/icon.png
			  at ["icon"]
			Expected an app id both stores accept, such as com.example.notes: names of letters and digits joined by dots, each starting with a letter
			  at ["id"]
			Expected an entitlement that the declaration does not write itself; com.apple.developer.associated-domains comes from association
			  at ["ios"]["entitlements"]["com.apple.developer.associated-domains"]
			Expected the name of an entitlement, words joined by dots, such as com.apple.developer.healthkit
			  at ["ios"]["entitlements"]["health kit"]
			Expected the sentence iOS shows the person: one line without a space at either end
			  at ["ios"]["purposes"]["NSCameraUsageDescription"]
			Expected the path of a folder from the application's folder, such as native/widgets: letters, digits, - and _
			  at ["ios"]["widgets"]
			Expected the path of a PNG file from the application's folder, such as native/icon.png
			  at ["mark"]
			Expected the name under the app's icon: one line without a space at either end
			  at ["name"]
			Expected an https origin in lower case with nothing after the host but a port other than 443, such as https://notes.example.com
			  at ["origin"]
			Expected true
			  at ["parts"]["haptics"]
			Expected the name of the notification channel that Android shows in its settings: one line without a space at either end
			  at ["parts"]["push"]["channel"]
			Expected a color written as # and six hex digits, such as #0d1117
			  at ["parts"]["push"]["looks"]["evening"]["color"]
			Expected the path of a PNG file from the application's folder, such as native/icon.png
			  at ["parts"]["push"]["looks"]["evening"]["icon"]
			Expected at least one picture, which a message with this look shows
			  at ["parts"]["push"]["looks"]["evening"]["pictures"]
			Expected true
			  at ["parts"]["storeUpdates"]
			Expected a color written as # and six hex digits, such as #0d1117
			  at ["parts"]["tabBar"]["light"]["tint"]
			Expected the number of a store build, from 1
			  at ["parts"]["updates"]["minimumBuild"]["android"]
			Expected the public key that shivaedev-native updates keys printed, in one line
			  at ["parts"]["updates"]["publicKey"]]
		`);
	});

	it.each([
		["an id with a word of Java", { id: "com.example.new" }, /"new" is a word of the Java/u],
		["a link with a star inside a name", { association: { ...notes.association, links: ["/join*"] } }, /Expected an exact path/u],
		["a link with a star before its end", { association: { ...notes.association, links: ["/*/edit"] } }, /Expected an exact path/u],
		["an origin with the port that a browser leaves out", { origin: "https://notes.example.com:443" }, /Expected an https origin/u],
		["an origin with a password", { origin: "https://user:password@notes.example.com" }, /Expected an https origin/u],
		[
			"a certificate without colons",
			{ association: { ...notes.association, playCertificates: [notes.certificate.replaceAll(":", "")] } },
			/Expected a SHA-256 certificate fingerprint/u,
		],
		[
			"a purpose string that iOS does not know",
			{ ios: { purposes: { "CameraUsage": "Notes scans a barcode." } } },
			/Expected the name of a purpose string/u,
		],
		[
			"a look whose name Android takes for no file",
			{ parts: { push: { channel: "Reminders", looks: { "Evening walk": notes.parts.push.looks.garden } } } },
			/Expected the name of a look/u,
		],
		[
			"a question about the camera in two places",
			{ asks: notes.asks, ios: { purposes: { "NSCameraUsageDescription": "Notes takes photos." } } },
			/NSCameraUsageDescription comes from asks\.camera/u,
		],
		[
			"the Keychain's groups beside widgets, which write them",
			{ ios: { entitlements: { "keychain-access-groups": ["group"] }, widgets: "native/widgets" } },
			/keychain-access-groups comes from ios\.widgets/u,
		],
	])("refuses %s, which only a store or one phone would refuse", (_, change, message) => {
		expect(declaring({ ...notes.app, ...change })).toThrow(message);
	});
});
