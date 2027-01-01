// What fewer screens share waits for them. A lower number makes every screen of a large app wait for code that only a few use, and a higher one
// leaves many small files, which a phone asks for one by one even when it has them stored.
const SCREENS_THAT_SHARE = 8;

export const scriptGroups = [
	{ name: "libraries", tags: ["$initial" as const], test: /node_modules/u },
	{ name: "start", tags: ["$initial" as const] },
	{ minShareCount: SCREENS_THAT_SHARE, name: "shared" },
];
