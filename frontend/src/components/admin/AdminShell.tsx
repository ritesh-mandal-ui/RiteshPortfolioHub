"use client";

import { useEffect, useState, type ReactNode } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  LayoutDashboard,
  MessageSquare,
  FolderKanban,
  Award,
  BriefcaseBusiness,
  FileText,
  Images,
  ExternalLink,
  LogOut,
  ShieldCheck,
  Menu,
  X,
} from "lucide-react";
import { API_BASE_URL } from "@/lib/api";

type AdminShellProps = {
  children: ReactNode;
};

export default function AdminShell({ children }: AdminShellProps) {
  const router = useRouter();
  const pathname = usePathname();

  const [isChecking, setIsChecking] = useState(true);
  const [isLoggingOut, setIsLoggingOut] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [adminUsername, setAdminUsername] = useState("Administrator");
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;

    async function verifySession() {
      try {
        const response = await fetch(
          `${API_BASE_URL}/api/v1/auth/me`,
          {
            credentials: "include",
            cache: "no-store",
          }
        );

        if (response.status === 401) {
          router.replace("/admin/login");
          return;
        }

        if (!response.ok) {
          throw new Error("Unable to verify admin session.");
        }

        const admin = await response.json();

        if (active) {
          setAdminUsername(admin.username);
          setIsChecking(false);
        }
      } catch {
        if (active) {
          setError("Unable to connect to the portfolio backend. Please check that the API server is running.");
          setIsChecking(false);
        }
      }
    }

    verifySession();

    return () => {
      active = false;
    };
  }, [router]);

  async function handleLogout() {
    if (isLoggingOut) return;

    setIsLoggingOut(true);

    try {
      const response = await fetch(
        `${API_BASE_URL}/api/v1/auth/logout`,
        {
          method: "POST",
          credentials: "include",
        }
      );

      if (!response.ok) {
        throw new Error("Logout failed. Please try again.");
      }

      router.replace("/admin/login");
      router.refresh();
    } catch {
      setError("Unable to log out. Please try again.");
      setIsLoggingOut(false);
    }
  }

  const navigation = [
    {
      label: "Overview",
      href: "/admin/dashboard",
      icon: LayoutDashboard,
    },
    {
      label: "Inquiries",
      href: "/admin/inquiries",
      icon: MessageSquare,
    },
    {
      label: "Projects",
      href: "/admin/projects",
      icon: FolderKanban,
    },
    {
      label: "Certificates",
      href: "/admin/certificates",
      icon: Award,
    },
    {
      label: "Internships",
      href: "/admin/internships",
      icon: BriefcaseBusiness,
    },
    {
      label: "Media & Branding",
      href: "/admin/media",
      icon: Images,
    },
    {
      label: "Resume",
      href: "/admin/resume",
      icon: FileText,
    },
  ];

  if (isChecking) {
    return (
      <main className="admin-checking-page">
        <ShieldCheck size={26} />
        <p>Verifying secure admin session...</p>
      </main>
    );
  }

  if (error) {
    return (
      <main className="admin-checking-page">
        <p className="admin-shell-error">{error}</p>
        <button onClick={() => router.replace("/admin/login")}>
          Return to Login
        </button>
      </main>
    );
  }

  return (
    <div className="admin-layout">
      <div
        className={`admin-mobile-overlay ${mobileOpen ? "active" : ""}`}
        onClick={() => setMobileOpen(false)}
      />

      <aside className={`admin-sidebar ${mobileOpen ? "open" : ""}`}>
        <div className="admin-sidebar-brand">
          <div className="admin-brand-icon">
            <ShieldCheck size={22} />
          </div>
          <div>
            <strong>Ritesh<span>Hub.</span></strong>
            <small>ADMIN WORKSPACE</small>
          </div>
          <button
            className="admin-mobile-close"
            onClick={() => setMobileOpen(false)}
            aria-label="Close navigation"
          >
            <X size={19} />
          </button>
        </div>

        <div className="admin-sidebar-section-label">
          WORKSPACE
        </div>

        <nav className="admin-navigation">
          {navigation.map((item) => {
            const Icon = item.icon;
            const active = pathname === item.href;

            return (
              <Link
                key={item.href}
                href={item.href}
                className={`admin-nav-link ${active ? "active" : ""}`}
                onClick={() => setMobileOpen(false)}
              >
                <Icon size={18} />
                <span>{item.label}</span>
              </Link>
            );
          })}
        </nav>

        <div className="admin-sidebar-bottom">
          <Link href="/" className="admin-nav-link">
            <ExternalLink size={17} />
            <span>View Portfolio</span>
          </Link>

          <div className="admin-sidebar-user">
            <div className="admin-user-avatar">
              {adminUsername.charAt(0).toUpperCase()}
            </div>
            <div className="admin-user-info">
              <strong>{adminUsername}</strong>
              <small>Administrator</small>
            </div>
          </div>

          <button
            className="admin-logout-button"
            onClick={handleLogout}
            disabled={isLoggingOut}
          >
            <LogOut size={17} />
            <span>{isLoggingOut ? "Signing out..." : "Sign Out"}</span>
          </button>
        </div>
      </aside>

      <div className="admin-main">
        <header className="admin-topbar">
          <button
            className="admin-mobile-menu"
            onClick={() => setMobileOpen(true)}
            aria-label="Open navigation"
          >
            <Menu size={21} />
          </button>

          <div>
            <span className="admin-topbar-label">PRIVATE WORKSPACE</span>
            <strong>Portfolio Management</strong>
          </div>

          <div className="admin-topbar-status">
            <span />
            Secure Session
          </div>
        </header>

        {error && (
          <div className="admin-inline-error" role="alert">
            {error}
          </div>
        )}

        {children}
      </div>
    </div>
  );
}


