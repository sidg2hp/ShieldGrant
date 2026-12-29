import {readRequest} from "../../../lib/request.mjs";
import { service } from "../../../lib/service.mjs";
export const runtime = "nodejs";
let backend;
export async function POST(req) {
  const reply = (body, status = 200) =>
    Response.json(body, {
      status,
      headers: { "Cache-Control": "private, no-store" },
    });
  if (
    req.headers.get("content-type")?.split(";")[0].trim().toLowerCase()!=="application/json" ||
    Number(req.headers.get("content-length")) > 2048 ||
    req.headers.get("origin") !==
      new URL(req.url).protocol + "//" + req.headers.get("host")
  )
    return reply({}, 403);
  try {
    backend ??= service();
    const input = await readRequest(req);
    if (typeof input.id !== "undefined" && !/^[0-9a-f]{48}$/.test(input.id))
      return reply({}, 400);
    return reply(await backend.handle(input));
  } catch (e) {
    return reply(
      {
        error:
          e.message === "Unknown receipt"
            ? "Receipt unavailable. A local demo resets when restarted."
            : e.message === "Closed"
              ? "This campaign is closed."
              : "Unable to verify the request. Check the network and amount. If you already sent funds, check the receipt instead of resending.",
      },
      400,
    );
  }
}
