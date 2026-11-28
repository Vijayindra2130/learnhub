import { NextResponse } from "next/server";

export const ok = (data, status = 200) => NextResponse.json(data, { status });
export const fail = (message, status = 400) => NextResponse.json({ error: message }, { status });

/** Wrap a route handler so unexpected errors come back as readable JSON instead of a blank 500. */
export function handler(fn) {
  return async (request, ctx) => {
    try {
      return await fn(request, ctx);
    } catch (err) {
      console.error(err);
      return fail(err.message || "Internal server error", 500);
    }
  };
}
