'use client';
/* global HTMLAnchorElement */

import React, { createContext, forwardRef, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import NextLink from 'next/link';
import { FiGlobe } from 'react-icons/fi';
import { LOCALE_COOKIE, translate, type Locale } from './translate';

type LocaleContextValue = { locale: Locale; setLocale: (locale: Locale) => void; t: (text: string) => string };
const LocaleContext = createContext<LocaleContextValue>({ locale: 'en', setLocale: () => {}, t: text => text });

export function LocaleProvider({ initialLocale = 'en', children }: { initialLocale?: Locale; children: ReactNode }) {
  const [locale, setLanguage] = useState<Locale>(initialLocale);
  function setLocale(next: Locale) {
    setLanguage(next);
    document.documentElement.lang = next;
    document.cookie = `${LOCALE_COOKIE}=${next}; Path=/; Max-Age=31536000; SameSite=Lax`;
    try { localStorage.setItem(LOCALE_COOKIE, next); } catch { /* Cookie still persists the preference. */ }
  }
  useEffect(() => { document.documentElement.lang = locale; }, [locale]);
  const value = useMemo(() => ({ locale, setLocale, t: (text: string) => translate(text, locale) }), [locale]);
  return <LocaleContext.Provider value={value}>{children}</LocaleContext.Provider>;
}

export const useLocale = () => useContext(LocaleContext);

function displayChildren(children: ReactNode, locale: Locale): ReactNode {
  if (typeof children === 'string') return translate(children, locale);
  if (typeof children === 'number') return translate(String(children), locale);
  if (Array.isArray(children)) {
    if (children.every(child => typeof child === 'string' || typeof child === 'number')) {
      const joined = children.join('');
      const translated = translate(joined, locale);
      if (translated !== joined) return translated;
    }
    return children.map(child => displayChildren(child, locale));
  }
  return children;
}

const displayProps = ['placeholder', 'title', 'alt', 'aria-label', 'label'] as const;
function translatedProps(props: Record<string, unknown>, locale: Locale) {
  const result = { ...props };
  for (const prop of displayProps) if (typeof result[prop] === 'string') result[prop] = translate(result[prop] as string, locale);
  return result;
}

type ElementProps<T extends keyof React.JSX.IntrinsicElements> = { as: T } & React.JSX.IntrinsicElements[T];
/** Explicit native element boundary: keeps native DOM, refs, events and original form values. */
export const LocaleElement = forwardRef(function LocaleElement({ as, children, ...props }: { as: keyof React.JSX.IntrinsicElements; children?: ReactNode; [key: string]: unknown }, ref: React.ForwardedRef<HTMLElement>) {
  const { locale } = useLocale();
  const attributes = translatedProps(props, locale);
  if (as === 'option' && props.value === undefined) {
    // An option without value normally uses its text; preserve the original API value.
    if (typeof children === 'string' || typeof children === 'number') attributes.value = String(children);
    else if (Array.isArray(children) && children.every(child => typeof child === 'string' || typeof child === 'number')) attributes.value = children.join('');
  }
  const content = as === 'textarea' ? children : displayChildren(children, locale);
  return React.createElement(as, { ...attributes, ref }, content);
}) as <T extends keyof React.JSX.IntrinsicElements>(props: ElementProps<T>) => React.ReactElement;

export const LocaleLink = forwardRef<HTMLAnchorElement, React.ComponentProps<typeof NextLink>>(function LocaleLink({ children, ...props }, ref) {
  const { locale } = useLocale();
  return <NextLink {...props} {...translatedProps(props, locale)} ref={ref}>{displayChildren(children, locale)}</NextLink>;
});

export function LanguageSwitcher() {
  const { locale, setLocale } = useLocale();
  return <button type="button" className="language-switcher" onClick={() => setLocale(locale === 'en' ? 'bn' : 'en')} aria-label={locale === 'en' ? 'Switch to Bangla' : 'Switch to English'} lang={locale === 'en' ? 'bn' : 'en'}><FiGlobe aria-hidden="true" /><span>{locale === 'en' ? 'বাংলা' : 'English'}</span></button>;
}
