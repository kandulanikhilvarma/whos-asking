import type { Metadata, Viewport } from "next";
import { Schibsted_Grotesk } from "next/font/google";
import { Footer, Header } from "@/components/Shell";
import { SITE } from "@/content/site";
import "./globals.css";

const sans = Schibsted_Grotesk({ subsets: ["latin"], variable: "--sans", display: "swap" });

export const metadata: Metadata = {
  metadataBase: new URL(SITE.url),
  title: { default: "Who's Asking: voice agents that stand between you and a scam call", template: "%s | Who's Asking" },
  description: SITE.line,
  openGraph: { type: "website", siteName: SITE.name, title: SITE.name, description: SITE.line, url: "/" },
  twitter: { card: "summary_large_image" },
};

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#F2F4F1" },
    { media: "(prefers-color-scheme: dark)", color: "#0E1714" },
  ],
};

/** Applies the saved text size before the first paint, so the page doesn't jump. */
const early = `try{var k=JSON.parse(localStorage.getItem("whos-asking")||"{}"),d=document.documentElement.dataset;if(k.size)d.size=k.size;if(k.still)d.still=""}catch(e){}`;

export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={sans.variable} suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: early }} />
      </head>
      <body>
        <a className="skip" href="#main">
          Skip to the page
        </a>
        <Header />
        <main id="main" tabIndex={-1}>
          {children}
        </main>
        <Footer />
      </body>
    </html>
  );
}
