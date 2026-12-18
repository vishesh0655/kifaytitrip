export function trustedOrigin(origin: string) {
  return origin === "https://vishesh0655.github.io" || origin === "https://kifaytitrip.pages.dev" ||
    /^http:\/\/(localhost|127\.0\.0\.1):\d+$/.test(origin);
}

// Limit streamed bytes too, including requests without Content-Length.
export async function readJson(request: Request, limit: number) {
  const tooLarge = { ok: false, status: 413 } as const;
  const invalid = { ok: false, status: 400 } as const;
  if (Number(request.headers.get("content-length")) > limit) return tooLarge;
  const reader = request.body?.getReader();
  if (!reader) return invalid;
  const decoder = new TextDecoder("utf-8", { fatal: true });
  let size = 0;
  let text = "";
  try {
    while (true) {
      const { value, done } = await reader.read();
      if (done) break;
      size += value.byteLength;
      if (size > limit) {
        await reader.cancel();
        return tooLarge;
      }
      text += decoder.decode(value, { stream: true });
    }
    return { ok: true, data: JSON.parse(text + decoder.decode()) as unknown } as const;
  } catch {
    return invalid;
  } finally {
    reader.releaseLock();
  }
}

// Best-effort per-worker throttling. Forwarded IPs are never used for authorization.
export function minuteLimit(perAddress: number, perWorker: number) {
  let start = Date.now();
  let total = 0;
  const counts = new Map<string, number>();
  return (request: Request) => {
    if (Date.now() - start >= 60000) {
      start = Date.now();
      counts.clear();
      total = 0;
    }
    const ip = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim().slice(0, 64) || "unknown";
    const count = counts.get(ip) ?? 0;
    if (count >= perAddress || total >= perWorker) return false;
    counts.set(ip, count + 1);
    total++;
    return true;
  };
}
