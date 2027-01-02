import { expect } from "vitest";
import { effectUi } from "#rules/screens/effectUi.ts";
import { repositoryShows, ruleStory } from "#test/ruleStory.ts";

const APP = {
	"src/client/Panel.tsx": "// reported: Is a file for React. Platform draws every screen with Effect UI\nexport const Panel = () => null;\n",
	"src/client/page.ts": `import { page } from "@shivaedev/client/ui/page.ts";
import { HomeIcon } from "lucide-react";
import { useState } from "react"; // reported: Imports React.
import { createRoot } from "react-dom/client"; // reported: Imports React.

export const shown = [page, HomeIcon, useState, createRoot, "react"];
export const later = () => import("react"); // reported: Imports React.
`,
	"src/client/panel.jsx": "// reported: Is a file for React.\nexport const panel = () => null;\n",
};

ruleStory.it("screens/effect-ui refuses a file for React and an import of it", [repositoryShows(APP)], function* ({ check, marked }) {
	yield* check(effectUi);

	expect(yield* marked()).toStrictEqual(APP);
});
