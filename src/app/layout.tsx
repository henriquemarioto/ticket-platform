import type { Metadata, Viewport } from "next";
import { Hanken_Grotesk, Protest_Strike } from "next/font/google";
import "./globals.css";
import { ToastProvider } from "@/components/ui/toast";
import { Navbar } from "@/components/layout/Navbar";
import { Footer } from "@/components/layout/Footer";
import { PortfolioNotice } from "@/components/layout/portfolio-notice";
import { getSession } from "@/lib/auth";

const protestStrike = Protest_Strike({
  variable: "--font-protest-strike",
  weight: "400",
  subsets: ["latin"],
});

const hankenGrotesk = Hanken_Grotesk({
  variable: "--font-hanken-grotesk",
  subsets: ["latin"],
});

const productionHost = process.env.VERCEL_PROJECT_PRODUCTION_URL;
const description =
  "Ingressos para shows, teatro, cinema e festivais. Escolha o setor ou o lugar e receba o ingresso com QR Code.";

export const metadata: Metadata = {
  metadataBase: new URL(productionHost ? `https://${productionHost}` : "http://localhost:3000"),
  title: { default: "Ticket Platform", template: "%s | Ticket Platform" },
  description,
  openGraph: {
    title: "Ticket Platform",
    description,
    siteName: "Ticket Platform",
    locale: "pt_BR",
    type: "website",
  },
};

export const viewport: Viewport = { themeColor: "#151515" };

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const session = await getSession();
  return (
    <html
      lang="pt-BR"
      className={`${protestStrike.variable} ${hankenGrotesk.variable} h-full antialiased`}
    >
      <body className="flex min-h-full flex-col font-sans">
        <a
          href="#conteudo"
          className="sr-only z-[210] rounded-full bg-lime px-6 py-3 text-sm font-bold text-ink focus:not-sr-only focus:fixed focus:left-4 focus:top-3"
        >
          Pular para o conteúdo
        </a>
        <ToastProvider>
          <Navbar user={session} />
          <main id="conteudo" tabIndex={-1} className="flex-1 outline-none">
            {children}
          </main>
          <Footer role={session?.role} />
          <PortfolioNotice />
        </ToastProvider>
      </body>
    </html>
  );
}
