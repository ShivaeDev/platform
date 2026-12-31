import type { NativeApp } from "@shivaedev/native/NativeApp.ts";
import type { Phone, PhoneSystem } from "#native/adapters/phonePlugins.ts";
import type { FakePart } from "#native/FakePart.ts";

interface NewPhone {
	readonly app: NativeApp;
	readonly hasShareSheet: boolean;
	readonly parts: readonly FakePart[];
	readonly stored: Phone["stored"];
	readonly system: PhoneSystem;
}

export function newPhone({ app, hasShareSheet, parts, stored, system }: NewPhone): Phone {
	return {
		app: { id: app.id, name: app.name },
		background: undefined,
		bars: undefined,
		build: () => parts.find(({ build }) => build !== undefined)?.build?.() ?? 1,
		hasShareSheet,
		inFront: true,
		link: undefined,
		locked: false,
		shared: [],
		signInPage: undefined,
		silent: new Map(),
		spoiled: false,
		storageAnswers: undefined,
		stored,
		system,
	};
}
