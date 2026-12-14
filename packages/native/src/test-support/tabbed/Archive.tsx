import { useEffect, useState } from "react";
import { TabBar } from "#client/TabBar.ts";
import { ICONS_LOADED } from "#test/tabbed/iconsLoaded.ts";

// An icon that its library loads after the screen is there, without a new render of the bar.
function LateIcon() {
	const [loaded, setLoaded] = useState(false);
	useEffect(() => {
		function handleLoad() {
			setLoaded(true);
		}
		window.addEventListener(ICONS_LOADED, handleLoad);
		return () => window.removeEventListener(ICONS_LOADED, handleLoad);
	}, []);
	if (!loaded) {
		return null;
	}
	return (
		<svg aria-hidden="true" viewBox="0 0 24 24">
			<path d="M4 4h16" />
		</svg>
	);
}

export function Archive() {
	return (
		<main>
			<h1>Old notes</h1>
			<TabBar onSelect={() => undefined} selected="archive" tabs={[{ icon: <LateIcon />, id: "archive", title: "Archive" }]}>
				<nav>Archive</nav>
			</TabBar>
		</main>
	);
}
