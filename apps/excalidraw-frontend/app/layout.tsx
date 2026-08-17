import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "DrawApp — Collaborative Drawing Canvas",
  description:
    "A real-time collaborative drawing workspace. Draw shapes, freehand sketches, text, and arrows together with your team.",
  keywords: ["drawing", "collaborate", "whiteboard", "canvas", "excalidraw", "real-time"],
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body className="antialiased">{children}</body>
    </html>
  );
}
