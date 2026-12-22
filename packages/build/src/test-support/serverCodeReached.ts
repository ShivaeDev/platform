// Reads a failed build the way its author does: each piece of server code the browser reaches, why it is one and the way there.
export function serverCodeReached(built: "built" | { readonly failed: string }): readonly string[] {
	const failed = built === "built" ? built : built.failed;
	return failed
		.split("Server code reached the browser bundle: ")
		.slice(1)
		.map((block) => {
			const lines = block.split("\n");
			const chain = lines.filter((line) => /^ {2}(?:→|\S+\.html$)/u.test(line));
			return `${(lines[0] ?? "").replace(". The import chain from the client entry:", "")}: ${chain.map((line) => line.trim()).join(" ")}`;
		});
}
