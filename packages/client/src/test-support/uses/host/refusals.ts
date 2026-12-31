import { Schema } from "effect";
import { RpcClientError } from "effect/rpc/RpcClientError";
import { SocketCloseError, SocketOpenError } from "effect/socket/Socket";
import { Version } from "#test/uses/records.ts";

// Refusals that a module of an app declares itself: a call has to say what they show.
export class ChangesetNotOpen extends Schema.TaggedError<ChangesetNotOpen>()("ChangesetNotOpen", { message: Schema.String }) {}
export class GitHubUnavailable extends Schema.TaggedError<GitHubUnavailable>()("GitHubUnavailable", { message: Schema.String }) {}
export class MicrophoneFailed extends Schema.TaggedError<MicrophoneFailed>()("MicrophoneFailed", {}) {}
export class NoteLocked extends Schema.TaggedError<NoteLocked>()("NoteLocked", { by: Schema.String }) {}

export class EditedMeanwhile extends Schema.TaggedError<EditedMeanwhile>()("EditedMeanwhile", { current: Version }) {}
export class GeocoderDown extends Schema.TaggedError<GeocoderDown>()("GeocoderDown", { message: Schema.String }) {}
export class SimulationFailed extends Schema.TaggedError<SimulationFailed>()("SimulationFailed", { message: Schema.String }) {}
export class NoPhotoChosen extends Schema.TaggedError<NoPhotoChosen>()("NoPhotoChosen", {}) {}

// What a contract's command fails with: one that waited ten seconds for a connection was never sent, and one whose connection broke was.
export const neverSent = new RpcClientError({ reason: new SocketOpenError({ cause: "Waiting for a live connection", kind: "Timeout" }) });
export const connectionLost = new RpcClientError({ reason: new SocketCloseError({ code: 1006 }) });
