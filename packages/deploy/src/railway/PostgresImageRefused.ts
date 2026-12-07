import { Schema } from "effect";

export class PostgresImageRefused extends Schema.TaggedError<PostgresImageRefused>()("PostgresImageRefused", {
	image: Schema.String,
	reason: Schema.String,
}) {
	override get message() {
		return `Cannot deploy Postgres image ${this.image}: startup chain verification failed: ${this.reason}`;
	}
}
