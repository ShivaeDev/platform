import { Data } from "effect";

export class NonLocalSeedDatabase extends Data.TaggedError("NonLocalSeedDatabase") {
	override readonly message = "Demo seeding requires a local PostgreSQL database URL";
}
