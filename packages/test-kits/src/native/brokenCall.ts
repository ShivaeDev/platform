export type BrokenPlugin = "refuses" | "silent";

// A call to a plugin on a phone where it does not work: it is refused, or never answered.
export function brokenCall(plugin: string, broken: BrokenPlugin): () => Promise<never> {
	return () => (broken === "silent" ? Promise.race<never>([]) : Promise.reject(new Error(`"${plugin}" plugin is not implemented on this phone`)));
}
