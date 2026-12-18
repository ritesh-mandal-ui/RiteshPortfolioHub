"use client";

import { useState } from "react";
import {
  Menu,
  X,
  ArrowUpRight,
  Sun,
  Moon,
} from "lucide-react";
import { useSettings } from "@/context/SettingsProvider";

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
  const { theme, toggleTheme } = useSettings();

  return (
    <header className="site-header">
      <nav className="navbar container" aria-label="Main navigation">
        <a
          href="#home"
          className="brand"
          aria-label="Ritesh home"
          onClick={() => setMenuOpen(false)}
        >
          <svg
            className="brand-symbol"
            viewBox="0 0 40 40"
            width="32"
            height="32"
            aria-hidden="true"
            xmlns="http://www.w3.org/2000/svg"
          >
            <defs>
              <linearGradient
                id="riteshhub-brand-gradient"
                x1="0"
                y1="0"
                x2="1"
                y2="1"
              >
                <stop offset="0%" stopColor="#38BDF8" />
                <stop offset="100%" stopColor="#7667FF" />
              </linearGradient>
            </defs>

            <rect
              x="1"
              y="1"
              width="38"
              height="38"
              rx="11"
              fill="currentColor"
              opacity=".08"
            />

            <rect
              x="1"
              y="1"
              width="38"
              height="38"
              rx="11"
              fill="none"
              stroke="url(#riteshhub-brand-gradient)"
              strokeOpacity=".55"
            />

            <path
              d="M11 29V11h10.2c5.2 0 8.1 2.7 8.1 7.1 0 3.3-1.8 5.5-5 6.4L30 29h-7l-4.8-6.1H17V29h-6Zm6-11h4.1c1.6 0 2.3-.6 2.3-1.8s-.7-1.8-2.3-1.8H17V18Z"
              fill="url(#riteshhub-brand-gradient)"
            />
          </svg>

          <span className="brand-wordmark">
            Ritesh<span className="brand-wordmark-accent">Hub</span>
          </span>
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
            Let's talk <ArrowUpRight size={15} />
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
          Let's talk <ArrowUpRight size={15} />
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
