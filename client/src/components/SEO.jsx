import { useEffect } from 'react';

const DEFAULT_TITLE = 'SpeakMate – Practice English Speaking with Real People';
const DEFAULT_DESCRIPTION = 'Build English speaking confidence with free, audio-only conversations matched to your level.';

function setMeta(name, content, attribute = 'name') {
  let element = document.head.querySelector(`meta[${attribute}="${name}"]`);
  if (!element) {
    element = document.createElement('meta');
    element.setAttribute(attribute, name);
    document.head.appendChild(element);
  }
  element.setAttribute('content', content);
}

export function SEO({ title = DEFAULT_TITLE, description = DEFAULT_DESCRIPTION, index = false }) {
  useEffect(() => {
    const canonicalUrl = new URL(window.location.pathname, window.location.origin).href;
    document.title = title;
    setMeta('description', description);
    setMeta('robots', index ? 'index,follow,max-image-preview:large' : 'noindex,nofollow');
    setMeta('googlebot', index ? 'index,follow,max-image-preview:large' : 'noindex,nofollow');
    setMeta('og:title', title, 'property');
    setMeta('og:description', description, 'property');
    setMeta('og:url', canonicalUrl, 'property');

    let canonical = document.head.querySelector('link[rel="canonical"]');
    if (!canonical) {
      canonical = document.createElement('link');
      canonical.rel = 'canonical';
      document.head.appendChild(canonical);
    }
    canonical.href = canonicalUrl;
  }, [title, description, index]);

  return null;
}

export { DEFAULT_TITLE, DEFAULT_DESCRIPTION };
