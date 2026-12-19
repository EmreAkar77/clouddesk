import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "CLOUD DESK — Kişisel Bulut Masaüstü",
  description: "Dosyalarınız ve üretkenlik araçlarınız için kişisel bulut çalışma alanınız.",
  icons: { icon: "/icon.svg" },
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="tr"><body>{children}</body></html>;
}
