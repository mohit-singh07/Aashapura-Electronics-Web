(() => {
  "use strict";

  const SUPABASE_URL = "https://snslxlzpazaemwhldjxp.supabase.co";
  const SUPABASE_PUBLISHABLE_KEY = "sb_publishable_ysMzuPejdkkg_ZgXcECbcQ_YmUqrbbI";
  const STORAGE_BUCKET = "product-images";
  const CATEGORIES = ["Fans", "TV", "Speakers", "Appliances"];

  let clientInstance = null;

  function getClient() {
    if (clientInstance) return clientInstance;
    if (!window.supabase || typeof window.supabase.createClient !== "function") {
      throw new Error("Supabase JS client library failed to load.");
    }
    clientInstance = window.supabase.createClient(SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY);
    return clientInstance;
  }

  function formatPrice(amount) {
    const numeric = Number(amount);
    return new Intl.NumberFormat("en-IN", {
      style: "currency",
      currency: "INR",
      maximumFractionDigits: 0
    }).format(Number.isFinite(numeric) ? numeric : 0);
  }

  function sanitizeImageUrl(url) {
    if (typeof url !== "string") return "";
    const trimmed = url.trim();
    if (!trimmed) return "";

    if (
      trimmed.startsWith("https://") ||
      trimmed.startsWith("http://") ||
      trimmed.startsWith("data:image/")
    ) {
      return trimmed;
    }
    return "";
  }

  function escapeXml(str) {
    return String(str)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&apos;");
  }

  function createPlaceholderImage({ bg, accent, label, glyph }) {
    const safeLabel = escapeXml(label);
    const safeUpperLabel = escapeXml(String(label).toUpperCase());
    const svg = `
      <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 640 480" role="img" aria-label="${safeLabel}">
        <defs>
          <linearGradient id="g" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stop-color="${bg}" />
            <stop offset="100%" stop-color="#e7e4dc" />
          </linearGradient>
        </defs>
        <rect width="640" height="480" fill="url(#g)" />
        <circle cx="320" cy="215" r="118" fill="${accent}" fill-opacity="0.12" />
        <circle cx="320" cy="215" r="84" fill="${accent}" fill-opacity="0.16" />
        <g transform="translate(260, 155)" stroke="${accent}" stroke-width="5" stroke-linecap="round" stroke-linejoin="round" fill="none">
          ${glyph}
        </g>
        <text x="320" y="392" text-anchor="middle" font-family="Inter, -apple-system, BlinkMacSystemFont, sans-serif" font-size="18" font-weight="600" letter-spacing="2" fill="#52525b">
          ${safeUpperLabel}
        </text>
      </svg>
    `.trim();

    return `data:image/svg+xml;charset=UTF-8,${encodeURIComponent(svg)}`;
  }

  const CATEGORY_FALLBACKS = {
    Fans: {
      bg: "#eef3f5",
      accent: "#0f4c5c",
      label: "Fans & Air",
      glyph:
        '<circle cx="60" cy="60" r="10" /><path d="M60 50c-8-20 8-34 0-34s-8 14 0 34z" /><path d="M68 65c20-6 30 10 28 18s-18 2-28-18z" /><path d="M52 65c-20-6-30 10-28 18s18 2 28-18z" />'
    },
    TV: {
      bg: "#eef1f4",
      accent: "#284b63",
      label: "TV & Display",
      glyph:
        '<rect x="10" y="24" width="100" height="62" rx="6" /><line x1="60" y1="86" x2="60" y2="100" /><path d="M38 100h44" />'
    },
    Speakers: {
      bg: "#f0f2ef",
      accent: "#2d5a4c",
      label: "Speakers & Audio",
      glyph:
        '<rect x="28" y="14" width="64" height="94" rx="10" /><circle cx="60" cy="44" r="12" /><circle cx="60" cy="80" r="18" />'
    },
    Appliances: {
      bg: "#f5efe6",
      accent: "#8c5a2b",
      label: "Home Appliances",
      glyph:
        '<rect x="14" y="22" width="92" height="76" rx="8" /><circle cx="60" cy="54" r="20" /><circle cx="60" cy="54" r="9" /><line x1="34" y1="86" x2="86" y2="86" />'
    }
  };

  function getProductImage(product) {
    const safeUrl = sanitizeImageUrl(product && product.image_url);
    if (safeUrl) return safeUrl;

    const preset = CATEGORY_FALLBACKS[product && product.category] || CATEGORY_FALLBACKS.Appliances;
    return createPlaceholderImage(preset);
  }

  function applyProductImage(imgEl, product) {
    const fallback = createPlaceholderImage(
      CATEGORY_FALLBACKS[product && product.category] || CATEGORY_FALLBACKS.Appliances
    );
    const primary = sanitizeImageUrl(product && product.image_url) || fallback;

    imgEl.onerror = null;
    if (primary !== fallback) {
      imgEl.onerror = () => {
        imgEl.onerror = null;
        imgEl.src = fallback;
      };
    }
    imgEl.src = primary;
  }

  window.AppSupabase = {
    SUPABASE_URL,
    SUPABASE_PUBLISHABLE_KEY,
    STORAGE_BUCKET,
    CATEGORIES,
    getClient,
    formatPrice,
    sanitizeImageUrl,
    getProductImage,
    applyProductImage
  };
})();
