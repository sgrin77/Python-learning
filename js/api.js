export async function post(path, data = {}) {
  const res = await fetch(`/api/${path}`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(data),
  });
  const reply = await res.json().catch(() => ({}));
  if (res.status === 429) throw new Error("Too many tries. Wait a minute, then try again.");
  if (!res.ok) throw new Error(reply.error ?? "Could not reach the server. Try again.");
  return reply;
}
