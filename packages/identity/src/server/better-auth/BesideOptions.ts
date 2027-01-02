// Better Auth ignores an option that it does not know, so `signUp: false` among its options would leave the app open to everybody. An object
// says so, because a text in its place would meet `false` and leave only `never` in the message.
export type BesideOptions = {
	readonly [K in "codes" | "defaultRole" | "guests" | "nativeOrigins" | "providers" | "roles" | "signUp"]?: Readonly<
		Record<`Write \`${K}\` beside the options and not in them`, true>
	>;
};
