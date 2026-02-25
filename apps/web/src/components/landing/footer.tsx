import Link from "next/link";

const footerLinks = {
  Product: [
    { label: "Features", href: "#features" },
    { label: "Pricing", href: "#pricing" },
    { label: "Docs", href: "/docs" },
    { label: "Changelog", href: "/changelog" },
  ],
  Company: [
    { label: "About", href: "/about" },
    { label: "Blog", href: "/blog" },
    { label: "Careers", href: "/careers" },
  ],
  Legal: [
    { label: "Privacy", href: "/privacy" },
    { label: "Terms", href: "/terms" },
    { label: "Security", href: "/security" },
  ],
  Connect: [
    { label: "Twitter", href: "https://twitter.com/kanvas" },
    { label: "GitHub", href: "https://github.com/kanvas" },
    { label: "Discord", href: "https://discord.gg/kanvas" },
  ],
};

export function Footer() {
  return (
    <footer className="border-t border-border-primary bg-bg-surface">
      <div className="mx-auto max-w-7xl px-6 py-12">
        {/* Link columns */}
        <div className="grid grid-cols-2 gap-8 md:grid-cols-4">
          {Object.entries(footerLinks).map(([category, links]) => (
            <div key={category}>
              <h4 className="text-sm font-semibold text-text-primary">
                {category}
              </h4>
              <ul className="mt-4 space-y-3">
                {links.map((link) => (
                  <li key={link.label}>
                    {link.href.startsWith("http") ? (
                      <a
                        href={link.href}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-sm text-text-tertiary transition-colors duration-200 hover:text-text-primary"
                      >
                        {link.label}
                      </a>
                    ) : (
                      <Link
                        href={link.href}
                        className="text-sm text-text-tertiary transition-colors duration-200 hover:text-text-primary"
                      >
                        {link.label}
                      </Link>
                    )}
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>

        {/* Bottom bar */}
        <div className="mt-12 flex flex-col items-center justify-between gap-4 border-t border-border-secondary pt-8 sm:flex-row">
          <p className="text-sm text-text-tertiary">
            &copy; 2024 Kanvas. All rights reserved.
          </p>
          <p className="text-sm text-text-tertiary">
            Built with &hearts; for vibe coders.
          </p>
        </div>
      </div>
    </footer>
  );
}
