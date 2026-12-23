import sys
p=sys.argv[1]+'/packages/quality/src/compiler/'
s=open(p+'packageProgram.ts').read()
s=s.replace('export function packageProgram({ api }: Effect.Success<typeof initializeCompiler>) {','export function packageProgram(state: Effect.Success<typeof initializeCompiler>) {\n	const { api } = state;')
s=s.replace('({ program }) => Effect.sync(() => program.dispose()),','''({ program }) =>
				Effect.sync(() => {
					state.previous?.dispose();
					state.previous = program;
				}),''')
open(p+'packageProgram.ts','w').write(s)
s=open(p+'initialize.ts').read()
s=s.replace('Effect.sync(() => ({ api: new API(), trees: new Map<string, SharedTree>() })),','Effect.sync((): CompilerState => ({ api: new API(), previous: undefined, trees: new Map() })),')
s=s.replace('// The compiler is','interface CompilerState {\n	readonly api: API;\n	// Packages share most library files, and the compiler reads those again once no open program holds them.\n	previous: Program | undefined;\n	readonly trees: Map<string, SharedTree>;\n}\n\n// The compiler is').replace('import type { RetainedSourceFile }','import type { Program, RetainedSourceFile }')
open(p+'initialize.ts','w').write(s)
