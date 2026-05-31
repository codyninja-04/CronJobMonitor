"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useSession, signOut } from "next-auth/react";
import styles from "./Navbar.module.css";

const LINKS = [
  { href: "/dashboard", label: "Monitors" },
  { href: "/new", label: "New" },
  { href: "/status", label: "Status page" },
];

export default function Navbar() {
  const pathname = usePathname();
  const { data: session } = useSession();

  return (
    <header className={styles.bar}>
      <div className={`container ${styles.inner}`}>
        <Link href="/dashboard" className={styles.brand}>
          <span className={styles.pulse} aria-hidden />
          <span>Cron Monitor</span>
        </Link>

        <nav className={styles.nav}>
          {LINKS.map((link) => {
            const active = pathname === link.href || pathname.startsWith(link.href + "/");
            return (
              <Link
                key={link.href}
                href={link.href}
                className={`${styles.link} ${active ? styles.active : ""}`}
              >
                {link.label}
              </Link>
            );
          })}
        </nav>

        <div className={styles.right}>
          {session?.user?.email && (
            <span className={styles.email} title={session.user.email}>
              {session.user.email}
            </span>
          )}
          <button
            className="btn btn-ghost btn-sm"
            onClick={() => signOut({ callbackUrl: "/login" })}
          >
            Sign out
          </button>
        </div>
      </div>
    </header>
  );
}
