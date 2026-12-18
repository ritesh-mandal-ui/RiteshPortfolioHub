"use client";

import { useEffect, useState } from "react";
import {
  Menu,
  X,
  ArrowUpRight,
  Sun,
  Moon,
} from "lucide-react";
import { useSettings } from "@/context/SettingsProvider";
import Image from "next/image";
import { API_BASE_URL } from "@/lib/api";

const links = [
  { label: "Home", href: "#home" },
  { label: "About", href: "#about" },
  { label: "Skills", href: "#skills" },
  { label: "Internships & Certifications", href: "#certificates" },
  { label: "Projects", href: "#projects" },
  { label: "Services", href: "#services" },
  { label: "Contact", href: "#contact" },
];

export default function Navbar() {
  const [menuOpen, setMenuOpen] = useState(false);
  const [logoUrl, setLogoUrl] = useState<string | null>(null);
  const { theme, toggleTheme } = useSettings();

  useEffect(() => {
    let active = true;

    async function loadLogo() {
      try {
        const response = await fetch(
          `${API_BASE_URL}/api/v1/media/public`,
          { cache: "no-store" }
        );

        if (!response.ok) return;

        const assets: {
          key: string;
          url: string;
          updated_at: string | null;
        }[] = await response.json();

        const logo = assets.find((asset) => asset.key === "site-logo");

        if (active && logo) {
          const version = encodeURIComponent(
            logo.updated_at ?? String(Date.now())
          );
          setLogoUrl(`${API_BASE_URL}${logo.url}?v=${version}`);
        }
      } catch {
        if (active) setLogoUrl(null);
      }
    }

    void loadLogo();

    return () => {
      active = false;
    };
  }, []);

  return (
    <header className="site-header">
      <nav className="navbar container" aria-label="Main navigation">
        <a
          href="#home"
          className="brand"
          aria-label="Ritesh home"
          onClick={() => setMenuOpen(false)}
        >
          {logoUrl ? (
            <Image
              src={logoUrl}
              alt="RiteshHub Logo"
              width={35}
              height={35}
              unoptimized
              className="brand-logo-image"
            />
          ) : (
            <span className="brand-mark">R</span>
          )}
          <span>ritesh<span className="brand-dot">.</span></span>
        </a>

        <div className={`nav-links ${menuOpen ? "nav-links-open" : ""}`}>
          {links.map((link) => (
            <a
              href={link.href}
              key={link.label}
              onClick={() => setMenuOpen(false)}
            >
              {link.label}
            </a>
          ))}
          <a
            href="#contact"
            className="nav-mobile-cta"
            onClick={() => setMenuOpen(false)}
          >
            Let&apos;s talk <ArrowUpRight size={15} />
          </a>
        </div>

        <div className="nav-preference-controls">

          <button
            type="button"
            className="nav-preference-button nav-theme-button"
            onClick={toggleTheme}
            aria-label={`Switch to ${theme === "dark" ? "light" : "dark"} theme`}
            title={`Switch to ${theme === "dark" ? "light" : "dark"} theme`}
          >
            {theme === "dark" ? <Sun size={17} /> : <Moon size={17} />}
          </button>
        </div>

        <a href="#contact" className="nav-cta">
          Let&apos;s talk <ArrowUpRight size={15} />
        </a>

        <button
          type="button"
          className="menu-toggle"
          aria-label={menuOpen ? "Close menu" : "Open menu"}
          aria-expanded={menuOpen}
          onClick={() => setMenuOpen((open) => !open)}
        >
          {menuOpen ? <X size={23} /> : <Menu size={23} />}
        </button>
      </nav>
    </header>
  );
}


