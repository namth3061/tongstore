/**
 * reCAPTCHA v3 utilities
 * Set NEXT_PUBLIC_RECAPTCHA_SITE_KEY in your .env.local
 */
const SITE_KEY = process.env.NEXT_PUBLIC_RECAPTCHA_SITE_KEY || '';

/** Load the reCAPTCHA script once */
let scriptLoaded = false;
export function loadRecaptchaScript() {
  if (scriptLoaded || !SITE_KEY) return Promise.resolve();
  return new Promise((resolve) => {
    const script = document.createElement('script');
    script.src = `https://www.google.com/recaptcha/api.js?render=${SITE_KEY}`;
    script.async = true;
    script.onload = () => { scriptLoaded = true; resolve(); };
    document.head.appendChild(script);
  });
}

/** Execute reCAPTCHA and return the token */
export async function executeRecaptcha(action = 'login') {
  if (!SITE_KEY) {
    console.warn('[reCAPTCHA] Site key not configured — skipping verification.');
    return null;
  }

  if (typeof window === 'undefined' || !window.grecaptcha) {
    await loadRecaptchaScript();
  }

  return new Promise((resolve, reject) => {
    try {
      window.grecaptcha.ready(async () => {
        try {
          const token = await window.grecaptcha.execute(SITE_KEY, { action });
          resolve(token);
        } catch (err) {
          reject(err);
        }
      });
    } catch (err) {
      reject(err);
    }
  });
}
