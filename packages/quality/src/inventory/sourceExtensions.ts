export const SOURCE_EXTENSIONS: readonly string[] = [".ts", ".tsx", ".mts", ".cts", ".js", ".jsx", ".mjs", ".cjs"];

export function isSource(path: string): boolean {
	return SOURCE_EXTENSIONS.some((extension) => path.endsWith(extension));
}
