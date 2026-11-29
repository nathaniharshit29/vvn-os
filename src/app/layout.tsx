import type { Metadata } from "next";
import "./globals.css";
export const metadata: Metadata = { title: "VVN OS | President's Workspace", description: "AIESEC in VVN operating workspace" };
export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="en"><body>{children}</body></html>;
}
