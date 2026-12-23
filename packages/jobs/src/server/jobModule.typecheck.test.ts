import { Context, Effect, type Layer, Schema } from "effect";
import { expectTypeOf } from "vitest";
import { defineQueue } from "#server/definition.ts";
import { jobModule } from "#server/jobModule.ts";
import type { PgBoss } from "#server/PgBoss.ts";
import { makePgBoss } from "#server/service.ts";

class Port extends Context.Service<Port, string>()("@shivaedev/jobs/test/module/Port") {}
const Queue = defineQueue({ name: "module", schema: Schema.Struct({ value: Schema.NumberFromString }) });
const Jobs = makePgBoss("test/ModuleJobs");
const module = jobModule(Jobs.layer, { jobs: [Queue.handle(() => Port.pipe(Effect.asVoid))] });

expectTypeOf<Layer.Services<typeof module.workers>>().toEqualTypeOf<PgBoss | Port>();
expectTypeOf<Layer.Success<typeof module.workers>>().toEqualTypeOf<"test/ModuleJobs">();

expectTypeOf<Layer.Services<typeof module.producer>>().toEqualTypeOf<PgBoss>();
expectTypeOf<Layer.Success<typeof module.producer>>().toEqualTypeOf<"test/ModuleJobs">();

expectTypeOf<(typeof module.queues)[number]["schema"]>().toEqualTypeOf<typeof Queue.schema>();

const producer = jobModule(Jobs.layer, { jobs: [Queue] });
expectTypeOf<(typeof producer.queues)[number]>().toEqualTypeOf<typeof Queue>();
