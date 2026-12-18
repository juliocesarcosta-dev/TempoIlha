import type { Metadata, Viewport } from "next";
import RegistrarServiceWorker from "@/componentes/pwa/RegistrarServiceWorker";
import { Fraunces, Instrument_Sans } from "next/font/google";
import "./globals.css";

// Fraunces: serifada com desenho clássico, conversa com as fachadas coloniais.
// Instrument Sans: sem serifa legível para dados e textos de interface.
const fraunces = Fraunces({
  variable: "--font-fraunces",
  subsets: ["latin"],
});

const instrument = Instrument_Sans({
  variable: "--font-instrument",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "Tempo Ilha",
  description: "Clima, marés, risco de alagamento por bairro e condições de pesca na Ilha do Maranhão (São Luís, São José de Ribamar, Paço do Lumiar e Raposa).",
  appleWebApp: { capable: true, title: "Tempo Ilha", statusBarStyle: "default" },
  icons: { apple: "/icone-192.png" },
};

export const viewport: Viewport = {
  themeColor: "#1c3f94",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="pt-BR"
      className={`${fraunces.variable} ${instrument.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col">
        <RegistrarServiceWorker />
        {children}
      </body>
    </html>
  );
}
