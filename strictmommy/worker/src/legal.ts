import { APP_NAME, CONTACT_EMAIL, LEGAL_ENTITY, PRIVACY_POLICY, TERMS_OF_USE } from "../../src/legal/documents";

/**
 * Public web pages: the Privacy Policy and Terms URLs App Store Connect asks
 * for, a Support URL, and a tiny landing page. Same text as in the app.
 */

export function escapeHtml(s: string): string {
  return s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&#39;");
}

function inline(s: string): string {
  return escapeHtml(s)
    .replace(/\*\*(.+?)\*\*/g, "<strong>$1</strong>")
    .replace(/\b([A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,})\b/g, '<a href="mailto:$1">$1</a>')
    .replace(/\b(https:\/\/[^\s<)]+)/g, '<a href="$1">$1</a>');
}

/** The small subset of Markdown the documents use: #, ##, - lists, **bold**, paragraphs. */
export function markdownToHtml(md: string): string {
  const out: string[] = [];
  let list = false;
  let para: string[] = [];
  const flushPara = () => {
    if (para.length) out.push(`<p>${inline(para.join(" "))}</p>`);
    para = [];
  };
  const closeList = () => {
    if (list) out.push("</ul>");
    list = false;
  };
  for (const raw of md.split("\n")) {
    const line = raw.trimEnd();
    if (!line.trim()) {
      flushPara();
      closeList();
    } else if (line.startsWith("# ")) {
      flushPara();
      closeList();
      out.push(`<h1>${inline(line.slice(2))}</h1>`);
    } else if (line.startsWith("## ")) {
      flushPara();
      closeList();
      out.push(`<h2>${inline(line.slice(3))}</h2>`);
    } else if (line.startsWith("- ")) {
      flushPara();
      if (!list) out.push("<ul>");
      list = true;
      out.push(`<li>${inline(line.slice(2))}</li>`);
    } else {
      closeList();
      para.push(line.trim());
    }
  }
  flushPara();
  closeList();
  return out.join("\n");
}

const HEART = `<svg width="56" height="56" viewBox="0 0 100 100" aria-hidden="true"><rect width="100" height="100" rx="24" fill="#E8A598"/><path d="M50 84C24 67 10 52 10 35C10 22 20 13 32 13C40 13 46 17 50 24C54 17 60 13 68 13C80 13 90 22 90 35C90 52 76 67 50 84Z" transform="translate(20 22) scale(.6)" fill="#FFF8F1"/></svg>`;

export function page(title: string, bodyHtml: string): string {
  return `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>${escapeHtml(title)}</title>
<style>
:root{color-scheme:light dark}
body{margin:0;background:#FFF8F1;color:#3D2C2A;font:17px/1.6 -apple-system,BlinkMacSystemFont,"Segoe UI",Roboto,sans-serif}
main{max-width:720px;margin:0 auto;padding:32px 20px 64px}
h1{font-family:Georgia,"Times New Roman",serif;font-weight:600;font-size:32px;line-height:1.2;margin:16px 0 8px}
h2{font-family:Georgia,"Times New Roman",serif;font-weight:600;font-size:22px;margin:32px 0 8px}
a{color:#A8584B}
ul{padding-left:22px}
li{margin:4px 0}
nav{display:flex;gap:16px;flex-wrap:wrap;margin-top:40px;font-size:15px}
.muted{color:#7A6763}
@media (prefers-color-scheme:dark){body{background:#1F1715;color:#F3E6E1}a{color:#F0B3A6}.muted{color:#B9A6A1}}
</style></head>
<body><main>${HEART}
${bodyHtml}
<nav><a href="/">Home</a><a href="/privacy">Privacy Policy</a><a href="/terms">Terms of Use</a><a href="/support">Support</a></nav>
<p class="muted">© ${new Date().getUTCFullYear()} ${escapeHtml(LEGAL_ENTITY)}</p>
</main></body></html>`;
}

export const PRIVACY_HTML = page(`${APP_NAME} Privacy Policy`, markdownToHtml(PRIVACY_POLICY));
export const TERMS_HTML = page(`${APP_NAME} Terms of Use`, markdownToHtml(TERMS_OF_USE));

export function supportHtml(email = CONTACT_EMAIL): string {
  return page(
    `${APP_NAME} Support`,
    markdownToHtml(`# ${APP_NAME} Support

We're happy to help. Email **${email}** and we'll reply within two business days.

## Common questions

- **Cancel or change your subscription:** on iPhone, open Settings, tap your name, then Subscriptions, then ${APP_NAME}. Deleting the app doesn't cancel it.
- **Restore a purchase on a new phone:** open ${APP_NAME}, and on the subscription screen tap Restore Purchases.
- **Move your data to a new phone:** turn on Backup in Profile, then Account, on your old phone. On the new phone, sign in with the same Apple ID.
- **Delete your account and data:** in the app, open Profile, then Account, then Delete account. This removes your data from our servers too.
- **Is this medical advice?** No. ${APP_NAME} is general education based on published guidance. Always follow your own provider's advice.

## Urgent symptoms

If you have heavy bleeding, a severe headache or vision changes, trouble breathing, chest pain, a seizure, or thoughts of harming yourself, don't wait for email. Call your provider, call 911, or call or text 988.`)
  );
}

export function landingHtml(): string {
  return page(
    APP_NAME,
    markdownToHtml(`# ${APP_NAME}

Calm, cited guidance for every week of pregnancy: what's safe, the nutrients your baby is building with, and the numbers to watch.

Questions? Email **${CONTACT_EMAIL}**.`)
  );
}
