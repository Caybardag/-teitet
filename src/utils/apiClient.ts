export async function postJson<T>(
  url: string,
  payload: unknown,
  options?: { timeoutMs?: number; fallbackError?: string }
): Promise<T> {
  const timeoutMs = options?.timeoutMs ?? 55_000;
  const controller = new AbortController();
  const timer = window.setTimeout(() => controller.abort(), timeoutMs);

  try {
    const res = await fetch(url, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Accept: 'application/json',
      },
      body: JSON.stringify(payload),
      signal: controller.signal,
    });

    const rawText = await res.text();
    const contentType = res.headers.get('content-type') || '';
    const trimmed = rawText.trim();
    const looksLikeHtml =
      contentType.includes('text/html') ||
      trimmed.startsWith('<!doctype') ||
      trimmed.startsWith('<!DOCTYPE') ||
      trimmed.startsWith('<html');

    let parsed: Record<string, unknown> | null = null;
    if (trimmed && !looksLikeHtml) {
      try {
        parsed = JSON.parse(trimmed) as Record<string, unknown>;
      } catch {
        parsed = null;
      }
    }

    if (!res.ok) {
      if (looksLikeHtml) {
        if (res.status === 413) {
          throw new Error(
            'Audio recording exceeded the upload size limit (413). Please record a shorter clip or retry.'
          );
        }
        if (res.status === 502 || res.status === 503 || res.status === 504) {
          throw new Error(
            `The analysis server timed out or is temporarily busy (HTTP ${res.status}). Please retry in a few seconds.`
          );
        }
        throw new Error(
          `Server returned an HTML response instead of JSON (HTTP ${res.status}). Refresh the page if your preview session expired, then try again.`
        );
      }

      const apiMsg = typeof parsed?.error === 'string' ? parsed.error : '';
      throw new Error(apiMsg || options?.fallbackError || `Request failed (HTTP ${res.status}).`);
    }

    if (looksLikeHtml || parsed === null) {
      throw new Error(
        'Received an unexpected HTML/non-JSON response from the server. Please refresh the page and try again.'
      );
    }

    return parsed as T;
  } catch (err) {
    if (err instanceof DOMException && err.name === 'AbortError') {
      throw new Error(
        'Voice analysis took too long and timed out. Please try a shorter recording or retry.'
      );
    }
    throw err;
  } finally {
    window.clearTimeout(timer);
  }
}
