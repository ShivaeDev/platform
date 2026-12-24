import { existsSync } from "node:fs";
import { join } from "node:path";
import type { Plugin } from "vite";

// On a computer the safe areas are 0, so nobody would see what slides under a phone's clock. These are the properties that Capacitor sets.
const PHONE_BARS = `@media (width < 40rem) {
	:root { --safe-area-inset-top: 40px; --safe-area-inset-bottom: 24px }
	body::after { content: "12:00"; position: fixed; inset: 0 0 auto; z-index: 2147483647; padding-inline: 24px; font: 600 14px/40px system-ui; pointer-events: none }
}`;

export function phoneBarsPlugin(): Plugin {
	let onPhones = false;
	return {
		apply: "serve",
		configResolved({ root }) {
			onPhones = existsSync(join(root, "src", "nativeApp.ts"));
		},
		name: "shivaedev:build-phone-bars",
		transformIndexHtml: () => (onPhones ? [{ children: PHONE_BARS, injectTo: "head", tag: "style" }] : []),
	};
}
