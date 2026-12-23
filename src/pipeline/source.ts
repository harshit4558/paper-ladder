/** Turns a pasted link into a PDF address. arXiv pages become their PDF. */
export function pdfLink(raw: string): { pdf: string; abs: string } | null {
  const s = raw.trim(), bare = s.match(/^(?:arxiv:)?(\d{4}\.\d{4,5}(?:v\d+)?|[a-z-]+(?:\.[A-Z]{2})?\/\d{7}(?:v\d+)?)$/i)
  let u: URL
  try { u = new URL(bare ? `https://arxiv.org/abs/${bare[1]}` : /^[a-z]+:/i.test(s) ? s : `https://${s}`) } catch { return null }
  if (!/^https?:$/.test(u.protocol) || !u.hostname.includes('.')) return null
  u.protocol = 'https:'
  if (/(^|\.)arxiv\.org$/.test(u.hostname)) {
    const id = u.pathname.match(/^\/(?:abs|pdf|html)\/(.+?)(?:\.pdf)?\/?$/)?.[1]
    return id ? { pdf: `https://arxiv.org/pdf/${id}`, abs: `https://arxiv.org/abs/${id}` } : null
  }
  return { pdf: u.href, abs: u.href }
}
const MAX = 60e6
export function checkPdf(bytes: Uint8Array): Uint8Array {
  if (bytes.length > MAX) throw new Error('That PDF is over 60 MB, which is too big to send.')
  if (!new TextDecoder('latin1').decode(bytes.subarray(0, 1024)).includes('%PDF-')) throw new Error('That isn’t a PDF. Paste a link to the PDF itself, or drop the file here.')
  return bytes
}
export async function fetchPdf(url: string, signal?: AbortSignal): Promise<Uint8Array> {
  let r: Response
  try { r = await fetch(url, { signal, credentials: 'omit', referrerPolicy: 'no-referrer' }) } catch (e) {
    if (signal?.aborted) throw new Error('Stopped.')
    throw new Error('That site doesn’t let other pages open its files. Download the PDF, then drop it here.')
  }
  if (!r.ok) throw new Error(r.status === 404 ? 'There’s no paper at that link.' : 'That site wouldn’t send the file. Download the PDF, then drop it here.')
  return checkPdf(new Uint8Array(await r.arrayBuffer()))
}
export function base64(b: Uint8Array): string {
  let s = ''
  for (let i = 0; i < b.length; i += 0x8000) s += String.fromCharCode(...b.subarray(i, i + 0x8000))
  return btoa(s)
}
