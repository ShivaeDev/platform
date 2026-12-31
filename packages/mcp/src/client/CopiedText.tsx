import { Option } from "effect";
import { useCopy } from "@shivaedev/react/client/useCopy.ts";
import { pageLook } from "#client/pageLook.ts";

export function CopiedText({ text }: { readonly text: string }) {
	const copy = useCopy();
	return (
		<div style={{ display: "grid", gap: "0.5rem" }}>
			<div style={{ alignItems: "center", display: "flex", gap: "0.75rem" }}>
				<code style={{ flex: 1, minWidth: 0, userSelect: "all" }}>{text}</code>
				<button onClick={() => copy.dispatch(text)} style={pageLook.button} type="button">
					Copy
				</button>
			</div>
			<Outcome copy={copy} />
		</div>
	);
}

function Outcome({ copy }: { readonly copy: ReturnType<typeof useCopy> }) {
	if (Option.isSome(copy.cause)) {
		return (
			<p role="alert" style={{ margin: 0 }}>
				That did not work. Select the text and copy it.
			</p>
		);
	}
	if (Option.isSome(copy.data)) {
		return (
			<p role="status" style={{ ...pageLook.muted, margin: 0 }}>
				Copied.
			</p>
		);
	}
	return null;
}
