/** GET em JSON estático em `/dados`, com cache-bust opcional na rede. */
export async function fetchDadosJson<T>(
  path: string,
  opts?: { bust?: boolean; signal?: AbortSignal },
): Promise<T> {
  const url = opts?.bust
    ? `${path}${path.includes('?') ? '&' : '?'}_=${Date.now()}`
    : path;
  const res = await fetch(url, {
    signal: opts?.signal,
    cache: opts?.bust ? 'no-store' : 'default',
  });
  if (!res.ok) throw new Error(`Falha ao carregar ${path}: ${res.status}`);
  return res.json() as Promise<T>;
}