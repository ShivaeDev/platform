function module(name: string) {
	return { import: `./${name}.js`, types: `./${name}.d.ts` };
}

export const contractManifest = {
	exports: {
		"./contract.ts": module("contract"),
		"./gone.css": "./gone.css",
		"./keys.ts": module("keys"),
		"./operation.ts": module("operation"),
		"./resume.ts": module("resume"),
		"./theme.css": "./theme.css",
	},
	name: "@shivaedev/contract",
	type: "module",
	version: "0.1.0",
};

// It lacks gone.css, and its types declare a resumeToken that the module does not have.
export const contractFiles = {
	"contract.d.ts": "export interface Contract { readonly name: string }\n",
	"contract.js": "export {};\n",
	"keys.d.ts": "export declare const key: string;\n",
	"keys.js": 'export const key = "key";\n',
	"operation.d.ts": "export declare const query: number;\nexport interface Streaming { readonly value: string }\n",
	"operation.js": "export const query = 42;\n",
	"resume.d.ts": "export declare const resumeSignal: string;\nexport declare const resumeToken: string;\n",
	"resume.js": 'export const resumeSignal = "resume";\n',
	"theme.css": ":root { --accent: teal; }\n",
};
