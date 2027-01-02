import "./globals.css";

import { MAKER } from "@/lib/maker";
import { NAME } from "@/lib/sharing";

export const metadata = {
  title: "CEVA Community Development Organization",
  description: "CEVA helps women, young people and vulnerable children in Iganga, Uganda.",
  authors: [MAKER],
  creator: MAKER.name,
  publisher: NAME,
  icons: { icon: "/icon.png" },
};

export default function RootLayout({ children }) {
  return (
    <html lang="en" className="h-full antialiased">
      <body className="flex min-h-full flex-col">{children}</body>
    </html>
  );
}
