# @shivaedev/build

You are changing the package that owns an application's build setup. Its first job is the generator. An operation is written as `payload` and `*run`, and types are erased, but the schemas that the server encodes with and the browser decodes with must exist as values. So the generator reads `run`'s types through the type checker and writes those schemas into one file per defined module. Nobody reviews that file, so what the type says and what the browser receives must be exactly the same. The files stay out of Git, so everything that reads them generates first.

When goals conflict, lean in this order:

1. **Exact or refused.** Every wire form has a schema whose `Type` is exactly the TypeScript type and a round-trip test that its values survive Effect's JSON codec. A type without one is refused with a message that names the operation, the type, its path and what to write instead. Never emit a looser schema, and never add a leniency the maintainer has not decided.
2. **By declaration, not by shape.** The type system compares classes by shape; the generator does not. A rejection is the class `run` raises, imported from where it is declared, and a class instance travels as its class while a same-shaped interface travels as a struct.
3. **Copied as written.** Payloads and the module's middleware and subject are the application's own code with their own imports. Refuse what the generated file cannot import rather than rewriting it. Keys stay on the server, where the module that the host serves announces its changes, so the browser's contract copies no `reads` or `invalidates`.
4. **Cheap to run again.** A project generates before it reads the files, so an unchanged run must start no compiler and write nothing, and a run that starts one waits for no other command. The record of a run covers every input that can change the output, and the compiler, a process of its own, ends with the command, the build or the dev server that started it.
5. **Effect at the core, the tools at the edge.** The core decides from plain facts, such as the bundler's module graph.

`contract` owns the operation, module and wire types and the compiler checks that keep a generated file current. What only applications on React need stands in `docs/react.md`, which goes away with React.
