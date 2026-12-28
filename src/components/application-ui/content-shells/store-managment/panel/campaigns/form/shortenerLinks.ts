/** Acortadores que los operadores marcan como spam: un mensaje con uno de estos no se envía. */
const SHORTENER_DOMAINS = new Set([
  'bit.ly',
  'bitly.com',
  'j.mp',
  'tinyurl.com',
  't.co',
  'goo.gl',
  'ow.ly',
  'buff.ly',
  'is.gd',
  'v.gd',
  'rebrand.ly',
  'cutt.ly',
  'shorturl.at',
  'tiny.cc',
  'rb.gy',
  's.id',
  'lnkd.in',
  'amzn.to',
  'fb.me',
  'youtu.be',
  'wp.me',
  'trib.al',
  'dlvr.it',
  'ift.tt',
  'adf.ly',
  'bit.do',
  'mcaf.ee',
  'qr.ae',
  'po.st',
  'su.pr',
  'linktr.ee',
]);

const URL_DOMAIN_REGEX =
  /(?:https?:\/\/)?(?:www\.)?([a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?(?:\.[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?)+)(?::\d+)?(?:\/[^\s]*)?/gi;

/** Dominios acortadores presentes en el mensaje (incluye subdominios: `x.bit.ly`). */
export const findShortenerDomains = (message: string) => {
  const found = new Set<string>();
  for (const match of message.matchAll(URL_DOMAIN_REGEX)) {
    const parts = (match[1] || '').toLowerCase().split('.');
    for (let i = 0; i < parts.length - 1; i += 1) {
      const suffix = parts.slice(i).join('.');
      if (SHORTENER_DOMAINS.has(suffix)) {
        found.add(suffix);
        break;
      }
    }
  }
  return Array.from(found);
};
