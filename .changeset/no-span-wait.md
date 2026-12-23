---
"@shivaedev/test-story": minor
---

### Breaking

- `@shivaedev/test-story`: `spanRecorder` no longer has `whenSpanEnds`. Wait for the work that opens the span instead, and then read the span. Before: `yield* recorder.whenSpanEnds((span) => span.name === "slow work")`. After: `yield* Fiber.join(work)`, where `work` is the fiber that runs the slow work, and then `recorder.spans` or `recorder.spansNamed("slow work")`.
