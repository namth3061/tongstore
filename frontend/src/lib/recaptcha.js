/**
 * reCAPTCHA v3 — invisible score-based token; no checkbox UI.
 * NEXT_PUBLIC_RECAPTCHA_SITE_KEY must be present at `next build` time
 * (client bundle inlining). In Google Cloud Console, add your production
 * host (e.g. tongsport.com) to the key’s allowed domains.
 */
const SITE_KEY = (process.env.NEXT_PUBLIC_RECAPTCHA_SITE_KEY || '').trim();

/** Client-only; `DEBUG=true` in env is forwarded via next.config `env.NEXT_PUBLIC_DEBUG`. */
export function isPublicDebug() {
  const v = String(process.env.NEXT_PUBLIC_DEBUG ?? '').toLowerCase();
  return v === 'true' || v === '1' || v === 'yes';
}

/** True in the client bundle when the site key was set at build time */
export function isRecaptchaConfigured() {
  return SITE_KEY.length > 0;
}

let scriptLoaded = false;
/** @type {Promise<void> | null} */
let loadPromise = null;

const SCRIPT_ID = 'grecaptcha-v3-script';

/** Load the reCAPTCHA v3 script once; safe to call concurrently */
export function loadRecaptchaScript() {
  if (!SITE_KEY) return Promise.resolve();

  if (typeof document === 'undefined') return Promise.resolve();

  if (scriptLoaded && window.grecaptcha) return Promise.resolve();

  const existing = document.getElementById(SCRIPT_ID);
  if (existing && window.grecaptcha) {
    scriptLoaded = true;
    return Promise.resolve();
  }

  if (loadPromise) return loadPromise;

  loadPromise = new Promise((resolve, reject) => {
    const finishOk = () => {
      scriptLoaded = true;
      resolve();
    };

    if (existing && !window.grecaptcha) {
      const onErr = () => {
        loadPromise = null;
        existing.remove();
        reject(new Error('Không tải được reCAPTCHA.'));
      };
      existing.addEventListener('load', finishOk, { once: true });
      existing.addEventListener('error', onErr, { once: true });
      return;
    }

    const script = document.createElement('script');
    script.id = SCRIPT_ID;
    script.src = `https://www.google.com/recaptcha/api.js?render=${encodeURIComponent(SITE_KEY)}`;
    script.async = true;
    script.defer = true;
    script.onload = finishOk;
    script.onerror = () => {
      loadPromise = null;
      script.remove();
      reject(new Error('Không tải được reCAPTCHA (mạng hoặc bị chặn).'));
    };
    document.head.appendChild(script);
  });

  return loadPromise;
}

/** Execute reCAPTCHA and return the token (or null if not configured) */
export async function executeRecaptcha(action = 'login') {
  if (!SITE_KEY) {
    if (
      isPublicDebug() &&
      typeof console !== 'undefined' &&
      console.warn
    ) {
      console.warn('[reCAPTCHA] NEXT_PUBLIC_RECAPTCHA_SITE_KEY missing — skipping.');
    }
    return null;
  }

  await loadRecaptchaScript();

  if (typeof window === 'undefined' || !window.grecaptcha?.ready) {
    throw new Error('reCAPTCHA chưa sẵn sàng. Thử lại sau.');
  }

  return new Promise((resolve, reject) => {
    try {
      window.grecaptcha.ready(async () => {
        try {
          const token = await window.grecaptcha.execute(SITE_KEY, { action });
          resolve(token);
        } catch (err) {
          reject(err instanceof Error ? err : new Error('reCAPTCHA thất bại.'));
        }
      });
    } catch (err) {
      reject(err instanceof Error ? err : new Error('reCAPTCHA thất bại.'));
    }
  });
}
