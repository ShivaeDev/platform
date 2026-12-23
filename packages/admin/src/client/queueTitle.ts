export function queueTitle(name: string): string {
	const words = name
		.replaceAll(/(?<=[a-z\d])(?=[A-Z])/gu, " ")
		.split(/[^\p{L}\p{N}]+/u)
		.filter((word) => word !== "")
		.join(" ")
		.toLowerCase();
	return `${words.slice(0, 1).toUpperCase()}${words.slice(1)}`;
}
