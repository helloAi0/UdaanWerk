import { Github, Linkedin, Twitter, Youtube } from "lucide-react";
import { FOOTER_CONTENT } from "@/lib/content";

function renderSocialIcon(platform: string) {
  const props = { className: "h-4 w-4", "aria-hidden": true as const };
  switch (platform) {
    case "github":
      return <Github {...props} />;
    case "linkedin":
      return <Linkedin {...props} />;
    case "x":
      return <Twitter {...props} />;
    case "youtube":
      return <Youtube {...props} />;
    default:
      return null;
  }
}

export function Footer() {
  return (
    <footer className="border-t border-border bg-surface pt-16 pb-12">
      <div className="mx-auto max-w-[1200px] px-6 md:px-10">
        <div className="grid grid-cols-1 gap-12 md:grid-cols-12">
          <div className="md:col-span-5">
            <a
              href="#hero"
              className="inline-flex items-center gap-1.5 font-[family-name:var(--font-display)] text-[20px] font-bold tracking-[-0.02em] text-ink"
            >
              <span>{FOOTER_CONTENT.brandName}</span>
              <span
                aria-hidden="true"
                className="mt-1 inline-block h-2 w-2 rounded-full bg-accent"
              />
            </a>
            <p className="mt-4 max-w-[340px] text-sm leading-relaxed text-muted">
              {FOOTER_CONTENT.description}
            </p>
            <div className="mt-6 flex items-center gap-3">
              {FOOTER_CONTENT.socials.map((social) => (
                <a
                  key={social.platform}
                  href={social.href}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label={social.label}
                  className="inline-flex h-10 w-10 items-center justify-center rounded-[12px] border border-border bg-surface text-muted transition-colors duration-150 hover:border-ink/30 hover:text-ink"
                >
                  {renderSocialIcon(social.platform)}
                </a>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-2 gap-8 sm:grid-cols-3 md:col-span-7">
            {FOOTER_CONTENT.columns.map((column) => (
              <div key={column.heading}>
                <p className="text-sm font-semibold text-ink">
                  {column.heading}
                </p>
                <ul className="mt-4 space-y-3">
                  {column.links.map((link) => (
                    <li key={link.label}>
                      <a
                        href={link.href}
                        className="text-sm text-muted transition-colors duration-150 hover:text-ink"
                      >
                        {link.label}
                      </a>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </div>

        <div className="mt-14 flex flex-col items-start justify-between gap-4 border-t border-border pt-8 text-sm text-muted sm:flex-row sm:items-center">
          <p>{FOOTER_CONTENT.copyright}</p>
          <p>{FOOTER_CONTENT.tagline}</p>
        </div>
      </div>
    </footer>
  );
}
