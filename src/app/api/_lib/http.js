import { NextResponse } from "next/server";

const MAX_BODY_BYTES = 16 * 1024;

export function json(data, status = 200) {
  return NextResponse.json(data, { status, headers: { "Cache-Control": "no-store" } });
}

export function invalid(message) {
  return json({ message }, 400);
}

class RequestError extends Error {
  constructor(message, status) {
    super(message);
    this.status = status;
  }
}

export async function readJson(request) {
  const contentType = request.headers.get("content-type")?.split(";")[0].trim().toLowerCase();
  if (request.headers.get("sec-fetch-site") === "cross-site" || contentType !== "application/json") {
    throw new RequestError("Send a same-origin JSON request.", 415);
  }

  const reader = request.body?.getReader();
  if (!reader) throw new RequestError("Invalid request body.", 400);
  const decoder = new TextDecoder();
  let text = "";
  let size = 0;
  try {
    while (true) {
      const { value, done } = await reader.read();
      if (done) break;
      size += value.byteLength;
      if (size > MAX_BODY_BYTES) {
        await reader.cancel();
        throw new RequestError("Invalid request body.", 413);
      }
      text += decoder.decode(value, { stream: true });
    }
    const body = JSON.parse(text + decoder.decode());
    if (!body || typeof body !== "object" || Array.isArray(body)) throw new SyntaxError();
    return body;
  } catch (error) {
    if (error instanceof RequestError) throw error;
    throw new RequestError("Invalid request body.", 400);
  } finally {
    reader.releaseLock();
  }
}

export function route(handler) {
  return async (request, context) => {
    try {
      return await handler(request, context);
    } catch (error) {
      if (error instanceof RequestError) return json({ message: error.message }, error.status);
      console.error("Kirana API request failed:", error.name);
      return json({ message: "Service temporarily unavailable." }, 503);
    }
  };
}
