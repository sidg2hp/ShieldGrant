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
    const input = await readRequest(req);
    backend ??= service();
    return reply(await backend.handle(input));
  } catch (e) {
    return reply(
      {
        error:
          e.message==="Amount" ? "Enter a positive ZEC amount with at most eight decimals."
          :e.message==="Pilot limits" ? "The pilot requires 0.0015 ZEC and a quote covering the goal."
          :e.message==="Expired" ? "Quote expired. Request a fresh preview."
          :e.message === "Unknown receipt"
            ? "Receipt unavailable. A local demo resets when restarted."
            : e.message === "Closed"
              ? "This campaign is closed."
              : "Unable to verify the request. Check the network and amount. If you already sent funds, check the receipt instead of resending.",
      },
      400,
    );
  }
}
