import type { Metadata, Viewport } from "next";
import { DM_Sans, Oswald, Pinyon_Script, Shrikhand } from "next/font/google";
import "./globals.css";

const groovy = Shrikhand({ weight: "400", subsets: ["latin"], variable: "--f-groovy" });
const script = Pinyon_Script({ weight: "400", subsets: ["latin"], variable: "--f-script" });
const cond = Oswald({ weight: ["300", "500"], subsets: ["latin"], variable: "--f-cond" });
const texto = DM_Sans({ subsets: ["latin"], variable: "--f-texto" });

export const metadata: Metadata = {
  metadataBase: new URL(process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000"),
  title: "BESO bookclub · Club de lectura en Granada",
  description: "El libro del mes, las próximas quedadas y talleres de BESO bookclub en Granada. Apúntate en 30 segundos.",
  openGraph: { title: "BESO bookclub", description: "Tu nuevo club de lectura en Granada", locale: "es_ES", type: "website" },
};

export const viewport: Viewport = { themeColor: "#EBAAAC" };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="es" className={`${groovy.variable} ${script.variable} ${cond.variable} ${texto.variable}`}>
      <body>{children}</body>
    </html>
  );
}
