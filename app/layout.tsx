import type { Metadata } from "next";
import "./globals.css";
export const metadata: Metadata = { title: "AgentTrust", description: "Agentic web interoperability inspection" };
export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="en"><body>{children}</body></html>;
}
