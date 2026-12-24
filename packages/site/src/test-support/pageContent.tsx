import { renderToStaticMarkup } from "react-dom/server";
import { ShownPage } from "#test/ShownPage.tsx";

const STYLE = `
	@layer base { * { margin: 0; padding: 0; box-sizing: border-box; list-style: none } }
`;

export function pageContent() {
	return `<!doctype html>${renderToStaticMarkup(
		<html lang="en">
			<head>
				<meta content="width=device-width" name="viewport" />
				<link href="/site.css" rel="stylesheet" />
				<style>{STYLE}</style>
				<script defer src="/hydrate.js" />
			</head>
			<body>
				<ShownPage />
			</body>
		</html>,
	)}`;
}
