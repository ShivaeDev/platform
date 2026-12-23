export const STYLED_PAGE: Readonly<Record<string, string>> = {
	"index.html": '<!doctype html><html><body><script type="module" src="/src/client/main.ts"></script></body></html>\n',
	"src/client/main.css": `@import "tailwindcss" source("./");

:root {
	--background: #ffffff;
	--border: #d4d4d4;
	--card: #fafafa;
	--foreground: #0a0a0a;
	--muted: #f5f5f5;
	--muted-foreground: #666666;
}
`,
	"src/client/main.ts": `import "./main.css";

document.body.className = "bg-card data-horizontal:block";
`,
};
