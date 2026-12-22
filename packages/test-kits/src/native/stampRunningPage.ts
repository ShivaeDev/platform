import { PAGE_META } from "@shivaedev/native/feed/PageVersion.ts";
import { bundleOf } from "#native/bundleOf.ts";
import type { UpdaterState } from "#native/UpdaterState.ts";

// The document of the page that runs carries that page's own version, as every page that updates build or sync made does.
export function stampRunningPage(state: UpdaterState): void {
	const meta = document.head.querySelector(`meta[name="${PAGE_META}"]`) ?? document.head.appendChild(document.createElement("meta"));
	meta.setAttribute("name", PAGE_META);
	meta.setAttribute("content", bundleOf(state, state.current).version);
}
