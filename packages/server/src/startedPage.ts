import { OPENS_SOCKET } from "@shivaedev/contract/adapters/earlySocket.ts";

// A signed-in person's page asks who they are and opens its connection at once, instead of after the app's code has loaded and run.
// This stands before the styles, because a script after them waits until they have loaded.
const STARTS = `<link rel="preload" as="fetch" crossorigin="use-credentials" href="/api/auth/get-session"/><script>${OPENS_SOCKET}</script>`;

export function startedPage(html: string): string {
	return html.replace(/<head\b[^>]*>/iu, (head) => `${head}${STARTS}`);
}
