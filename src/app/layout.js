import "./globals.css";

export const metadata = {
  title: "CEVA Community Development Organization",
  description: "CEVA helps women, young people and vulnerable children in Iganga, Uganda.",
  icons: { icon: "/icon.png" },
};

export default function RootLayout({ children }) {
  return (
    <html lang="en" className="h-full antialiased">
      <body className="flex min-h-full flex-col">{children}</body>
    </html>
  );
}
