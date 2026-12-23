---
"@shivaedev/quality": minor
---

### Breaking

- `files/named-after-export` and `files/folder-names` no longer read the options of TanStack Router's file routes from `tsr.config.json` or `vite.config.*`. An app that declares its routes in code has nothing to do. An app with file routes names them in `quality.config.ts`; the finding ends with the entry to copy:

  ```ts
  exceptions: [
  	{
  		files: ["src/routes/posts.$postId.tsx", "src/routes/(account)/index.tsx"],
  		reason: "TanStack Router reads the URL from the file name.",
  		rules: ["files/named-after-export"],
  	},
  	{
  		files: ["src/routes/(account)"],
  		reason: "TanStack Router reads the URL from the folder name.",
  		rules: ["files/folder-names"],
  	},
  ],
  ```
