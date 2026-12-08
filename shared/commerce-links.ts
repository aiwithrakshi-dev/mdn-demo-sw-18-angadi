/*! Angadi · Design & developed by mydesignnexus — https://www.mydesignnexus.in/ · mydesignnexus */
/** Preserve the server-authored complete message, but use the buyer's actual public origin. */
export function rebaseBuyerWhatsAppUrl(raw: string, origin: string, token: string): string {
  const chat = new URL(raw);
  if (chat.hostname !== 'wa.me') return raw;
  const site = new URL(origin);
  if (!['http:', 'https:'].includes(site.protocol)) throw new Error('Invalid order-link origin');
  const escaped = token.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const text = chat.searchParams.get('text') || '';
  chat.searchParams.set('text', text.replace(new RegExp(`https?://[^\\s]+/o/${escaped}`, 'g'), `${site.origin}/o/${token}`));
  return chat.toString();
}
