import type { Metadata } from "next";
import "./globals.css";

import { AuthProvider } from "./auth-provider";

export const metadata: Metadata = {
  title: "Signmate | Khmer Sign Language Translation",
  description: "A new, privacy-minded Khmer Sign Language translation workspace.",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="en"><body><AuthProvider>{children}</AuthProvider></body></html>;
}
