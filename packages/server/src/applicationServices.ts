// A service the host's deferred application builds, such as one that needs the mounted auth, exists only after appModules runs.
// Naming it here lets appModules count it, while the module's handlers, and so the host's Layer, still require it until the application's services provide it.
// The declaration names services by type alone, so a registration carries no service key.
export interface ApplicationServices<out TServices> {
	readonly _tag: "ApplicationServices";
	readonly "~services"?: () => TServices;
}

export function applicationServices<TServices>(): ApplicationServices<TServices> {
	return { _tag: "ApplicationServices" };
}
