import { writeFileSync } from "node:fs";
export const shown = (name: string, text: unknown) =>
	writeFileSync(
		`/tmp/claude-0/-home-user/43472742-8c5c-54ae-b984-96b783a57dd7/scratchpad/out/${name}.txt`,
		typeof text === "string" ? text : JSON.stringify(text, null, 1),
	);
export function messageOf(run: () => unknown) {
	try {
		run();
		return "nothing was thrown";
	} catch (error) {
		return String(error);
	}
}
