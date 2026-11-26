'use client';
import { LocaleElement as L } from '../i18n/LocaleProvider';

/* global Blob, HTMLImageElement */

import { useState, type ImgHTMLAttributes } from 'react';

/** Keep external catalog images usable when a supplier URL is missing or fails. */
export function SiteImage({ src, alt, fallback = '/images/equipment-placeholder.svg', onError, ...props }: ImgHTMLAttributes<HTMLImageElement> & { fallback?: string }) {
  const [failedSource, setFailedSource] = useState<string | Blob>();
  const imageSource = !src || src === failedSource ? fallback : src;
  return <L as="img" {...props} src={imageSource} alt={alt} onError={event => {
    if (imageSource !== fallback) setFailedSource(src);
    onError?.(event);
  }} />;
}
