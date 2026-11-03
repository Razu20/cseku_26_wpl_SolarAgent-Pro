import bangla from './bn.json';

export type Locale = 'en' | 'bn';
export const LOCALE_COOKIE = 'solaragent.locale';
const normalize = (text: string) => text.replace(/\s+/g, ' ').trim();
const dictionary = new Map(Object.entries(bangla).map(([key, value]) => [normalize(key).toLowerCase(), value]));
const escapePattern = (text: string) => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const templates = Object.entries(bangla).filter(([key]) => /\{\d+\}/.test(key)).map(([key, value]) => {
  const indices: string[] = [];
  const parts = normalize(key).split(/(\{\d+\})/g);
  const pattern = parts.map(part => /^\{\d+\}$/.test(part) ? (indices.push(part.slice(1, -1)), '(.+?)') : escapePattern(part)).join('');
  return { pattern: new RegExp(`^${pattern}$`, 'i'), indices, value };
});

export function localizeDigits(text: string): string {
  return text.replace(/\d/g, digit => '০১২৩৪৫৬৭৮৯'[Number(digit)]);
}

/** Only display text is translated. Form values, URLs, names and identifiers stay intact. */
export function translate(text: string, locale: Locale): string {
  if (locale === 'en' || !text.trim()) return text;
  const key = normalize(text);
  const direct = dictionary.get(key.toLowerCase());
  let result = direct;
  let formattedTemplate = false;
  if (result === undefined) {
    for (const template of templates) {
      const match = key.match(template.pattern);
      if (!match) continue;
      formattedTemplate = true;
      result = template.value.split(/(\{\d+\})/g).map(part => {
        const placeholder = part.match(/^\{(\d+)\}$/);
        if (!placeholder) return localizeDigits(part);
        const captured = match[template.indices.indexOf(placeholder[1]) + 1];
        return captured ? dictionary.get(captured.toLowerCase()) ?? (/^[\d,.]+$/.test(captured) ? localizeDigits(captured) : captured) : part;
      }).join('');
      break;
    }
  }
  if (result === undefined) {
    // Numbers, money and standard engineering units are display values, not identifiers.
    if (/^[\d\s.,%৳°×+−–/():·-]+$/.test(key) || /^(?:৳|BDT\s*)[\d,.]+$/.test(key) || /^[\d,.]+\s*(?:kWh|kWp|kW|W|m²|sq ft|hrs|km\/h)(?:\/day|\/mo|\/month)?$/i.test(key)) result = key.replace(/BDT/g, 'টাকা');
    else return text;
  }
  const leading = text.match(/^\s*/)?.[0] ?? '';
  const trailing = text.match(/\s*$/)?.[0] ?? '';
  return `${leading}${formattedTemplate ? result : localizeDigits(result)}${trailing}`;
}
