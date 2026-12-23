import Link from "next/link";
import { SITE } from "@/content/site";
import css from "./shell.module.css";

const LINKS = [
  { href: "/try", name: "Try it" },
  { href: "/#agents", name: "Agents" },
  { href: "/lineup", name: "Lineup" },
  { href: "/how", name: "How it works" },
  { href: "/research", name: "Research" },
] as const;

export function Header() {
  return (
    <header className={`${css.header} no-print`}>
      <div className={`wrap ${css.bar}`}>
        <Link href="/" className={css.mark}>
          Who&rsquo;s Asking
        </Link>
        <nav aria-label="Main" className={css.nav}>
          {LINKS.map(({ href, name }) => (
            <Link key={href} href={href}>
              {name}
            </Link>
          ))}
        </nav>
        <Link href="/now" className={`button solid ${css.now}`}>
          I&rsquo;m on a call now
        </Link>
      </div>
    </header>
  );
}

export function Footer() {
  return (
    <footer className={`${css.footer} no-print`}>
      <div className={`wrap ${css.foot}`}>
        <p className={css.promise}>
          Who&rsquo;s Asking gives you a reason to pause. It misses scams, it sometimes doubts honest callers, and it never tells you a call is safe.
        </p>
        <nav aria-label="More">
          <Link href="/card">Fridge card</Link>
          <Link href="/privacy">Privacy</Link>
          <a href={SITE.repo}>Source code</a>
        </nav>
      </div>
    </footer>
  );
}
