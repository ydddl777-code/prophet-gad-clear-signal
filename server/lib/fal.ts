// Talks to fal.ai, the outside service that splits a song into parts
// (Demucs) and writes down the words (Whisper).
//
// The key comes only from the FAL_KEY environment variable on the server.
// It is never sent to the browser, never printed and never logged.

const REST = "https://rest.fal.ai";
const QUEUE = "https://queue.fal.run";

export function falConfigured(): boolean {
  return !!(process.env.FAL_KEY && process.env.FAL_KEY.trim());
}

function authHeader(): Record<string, string> {
  const key = (process.env.FAL_KEY || "").trim();
  if (!key) throw new Error("fal_not_configured");
  return { Authorization: `Key ${key}` };
}

// How long fal keeps the files we send it and the files it makes, in seconds.
function lifecycle(seconds: number): string {
  return JSON.stringify({ expiration_duration_seconds: seconds });
}

async function readError(res: Response): Promise<string> {
  // Only the status and a short piece of the reply: never the request.
  let body = "";
  try {
    body = (await res.text()).slice(0, 200);
  } catch {}
  return `fal responded ${res.status} ${body}`;
}

/** Puts one file on fal's storage and returns the address fal can read it from. */
export async function falUpload(
  data: Buffer,
  fileName: string,
  contentType: string,
  keepSeconds: number,
): Promise<string> {
  const init = await fetch(`${REST}/storage/upload/initiate?storage_type=fal-cdn-v3`, {
    method: "POST",
    headers: {
      ...authHeader(),
      "Content-Type": "application/json",
      "X-Fal-Object-Lifecycle": lifecycle(keepSeconds),
    },
    body: JSON.stringify({ content_type: contentType, file_name: fileName }),
  });
  if (!init.ok) throw new Error(await readError(init));
  const { upload_url, file_url } = (await init.json()) as { upload_url: string; file_url: string };
  if (!upload_url || !file_url) throw new Error("fal upload gave no address");

  const put = await fetch(upload_url, {
    method: "PUT",
    headers: { "Content-Type": contentType },
    body: data,
  });
  if (!put.ok) throw new Error(await readError(put));
  return file_url;
}

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

/**
 * Runs one fal model through its queue and waits for the answer.
 * Gives up after `timeoutMs`.
 */
export async function falRun<T>(
  endpoint: string,
  input: Record<string, unknown>,
  opts: { keepSeconds: number; timeoutMs: number },
): Promise<T> {
  const submit = await fetch(`${QUEUE}/${endpoint}`, {
    method: "POST",
    headers: {
      ...authHeader(),
      "Content-Type": "application/json",
      "X-Fal-Object-Lifecycle-Preference": lifecycle(opts.keepSeconds),
    },
    body: JSON.stringify(input),
  });
  if (!submit.ok) throw new Error(await readError(submit));
  const sub = (await submit.json()) as {
    request_id: string;
    status_url?: string;
    response_url?: string;
  };
  const statusUrl = sub.status_url || `${QUEUE}/${endpoint}/requests/${sub.request_id}/status`;
  const responseUrl = sub.response_url || `${QUEUE}/${endpoint}/requests/${sub.request_id}`;

  const deadline = Date.now() + opts.timeoutMs;
  let wait = 1500;
  for (;;) {
    if (Date.now() > deadline) throw new Error("fal took too long");
    await sleep(wait);
    wait = Math.min(4000, wait + 500);
    const st = await fetch(statusUrl, { headers: authHeader() });
    if (!st.ok && st.status !== 202) {
      // A passing hiccup while waiting is retried; a refusal is not.
      if (st.status >= 500) continue;
      throw new Error(await readError(st));
    }
    const s = (await st.json()) as { status?: string };
    if (s.status === "COMPLETED") break;
  }

  const out = await fetch(responseUrl, { headers: authHeader() });
  if (!out.ok) throw new Error(await readError(out));
  return (await out.json()) as T;
}
