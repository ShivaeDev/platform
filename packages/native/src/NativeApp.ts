import { Result, Schema, Struct } from "effect";
import { ASKED } from "#asked.ts";
import { CollectedData } from "#CollectedData.ts";
import { IosSettings, PurposeText } from "#IosSettings.ts";
import { isJavaWord } from "#isJavaWord.ts";
import { PUSH_ENTITLEMENTS, Push } from "#Push.ts";

// Android allows no hyphen and Apple no underscore, so an id both stores accept has neither.
const AppId = Schema.String.check(
	Schema.isPattern(/^[a-z][\da-z]*(?:\.[a-z][\da-z]*)+$/iu, {
		expected: "an app id both stores accept, such as com.example.notes: names of letters and digits joined by dots, each starting with a letter",
	}),
	Schema.makeFilter((id) => {
		const word = id.split(".").find(isJavaWord);
		return word === undefined || `Expected an app id Android can name a Java package after, and "${word}" is a word of the Java language`;
	}),
);

const HttpsOrigin = Schema.String.check(
	Schema.makeFilter(
		(value) =>
			/^https:\/\/(?:[\da-z](?:[\da-z-]*[\da-z])?\.)+[a-z][\da-z-]*(?::[1-9]\d*)?$/u.test(value)
			&& Result.getOrUndefined(Result.try(() => new URL(value).origin)) === value,
		{ expected: "an https origin in lower case with nothing after the host but a port other than 443, such as https://notes.example.com" },
	),
);

const AppleTeam = Schema.String.check(
	Schema.isPattern(/^[\dA-Z]{10}$/u, { expected: "an Apple team id of ten capital letters and digits, such as ABCDE12345" }),
);

const PlayCertificate = Schema.String.check(
	Schema.isPattern(/^(?:[\dA-F]{2}:){31}[\dA-F]{2}$/u, {
		expected: "a SHA-256 certificate fingerprint as Play Console shows it: 32 pairs of capital hex digits joined by colons",
	}),
);

// Apple reads *, ? and $ in a path as patterns, which an Android intent filter cannot repeat, so only a final /* is a pattern here.
// Apple compares a path as it is encoded and Android as it is decoded, so a path with a % would open in only one of them.
const Link = Schema.TemplateLiteral(["/", Schema.String]).check(
	Schema.isPattern(/^\/(?:[\w!&'()+,.:;=@~-]+\/)*(?:[\w!&'()+,.:;=@~-]+|\*)?$/u, {
		expected: "an exact path such as /reset-password, or a path ending in /* such as /join/*",
	}),
);

const AppName = Schema.String.check(
	Schema.isPattern(/^\S(?:.*\S)?$/u, { expected: "the name under the app's icon: one line without a space at either end" }),
);

const Color = Schema.String.check(Schema.isPattern(/^#[\da-f]{6}$/iu, { expected: "a color written as # and six hex digits, such as #0d1117" }));

const Png = Schema.String.check(
	Schema.isPattern(/^[^/\\].*\.png$/u, { expected: "the path of a PNG file from the application's folder, such as native/icon.png" }),
);

const TabBarColors = Schema.Struct({
	background: Color,
	badge: Schema.optionalKey(Color),
	badgeText: Schema.optionalKey(Color),
	inactive: Color,
	tint: Color,
});

const RSA_2048_PUBLIC_KEY_PREFIX = "MIIBIjANBgkqhkiG9w0BAQEFAAOCAQ8AMIIBCgKCAQEA";

const UpdateKey = Schema.String.check(
	Schema.isPattern(new RegExp(`^${RSA_2048_PUBLIC_KEY_PREFIX}[\\d+/a-z]{342}IDAQAB$`, "iu"), {
		expected: "the public key that shivaedev-native updates keys printed, in one line",
	}),
);

const StoreBuild = Schema.Int.check(Schema.isGreaterThan(0, { expected: "the number of a store build, from 1" }));

const Updates = Schema.Struct({ minimumBuild: Schema.Struct({ android: StoreBuild, ios: StoreBuild }), publicKey: UpdateKey });

const Parts = Schema.Struct({
	haptics: Schema.optionalKey(Schema.Literal(true)),
	push: Schema.optionalKey(Push),
	storeUpdates: Schema.optionalKey(Schema.Literal(true)),
	tabBar: Schema.optionalKey(Schema.Struct({ dark: TabBarColors, light: TabBarColors })),
	updates: Schema.optionalKey(Updates),
});

export const NativeApp = Schema.Struct({
	appScheme: Schema.optionalKey(Schema.Literal(true)),
	asks: Schema.optionalKey(Schema.Struct({ camera: Schema.optionalKey(PurposeText), microphone: Schema.optionalKey(PurposeText) })),
	association: Schema.optionalKey(
		Schema.Struct({
			appleTeam: AppleTeam,
			links: Schema.optionalKey(Schema.NonEmptyArray(Link)),
			playCertificates: Schema.Array(PlayCertificate),
		}),
	),
	background: Color,
	collects: Schema.Array(CollectedData),
	icon: Png,
	id: AppId,
	ios: Schema.optionalKey(IosSettings),
	mark: Png,
	name: AppName,
	origin: HttpsOrigin,
	parts: Schema.optionalKey(Parts),
}).check(
	Schema.makeFilter(({ asks = {}, ios }) =>
		Struct.keys(asks)
			.filter((each) => ios?.purposes?.[ASKED[each].purpose] !== undefined)
			.map((each) => ({
				issue: `Expected a purpose that the declaration does not write itself; ${ASKED[each].purpose} comes from asks.${each}`,
				path: ["ios", "purposes", ASKED[each].purpose],
			})),
	),
	Schema.makeFilter(({ ios, parts }) =>
		[
			...(parts?.push === undefined ? [] : PUSH_ENTITLEMENTS.map((name) => ({ from: "parts.push", name }))),
			...(ios?.widgets === undefined || parts?.push !== undefined ? [] : [{ from: "ios.widgets", name: "keychain-access-groups" }]),
		]
			.filter(({ name }) => ios?.entitlements?.[name] !== undefined)
			.map(({ from, name }) => ({
				issue: `Expected an entitlement that the declaration does not write itself; ${name} comes from ${from}`,
				path: ["ios", "entitlements", name],
			})),
	),
);

export const STRICTLY = { errors: "all", onExcessProperty: "error" } as const;

export type NativeApp = typeof NativeApp.Type;

export type PartName = keyof typeof Parts.Type;

export type TabBarColors = typeof TabBarColors.Type;
