import type { Metadata, Viewport } from "next"
import "./globals.css"

export const metadata: Metadata = {
  applicationName: "Kâğıt kura",
  title: "Kâğıt kura — Yaz, katla, şansa bırak",
  description: "Seçeneklerinizi kâğıda yazın, iki kez katlayın ve karıştırıp rastgele bir kâğıt çekin.",
}

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: "#151c18",
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return <html lang="tr"><body>{children}</body></html>
}
