import type { Metadata } from "next";
import { Inter } from "next/font/google";
import "./globals.css";
import { Providers } from "./providers";

const inter = Inter({ subsets: ["latin"] });

export const metadata: Metadata = {
  title: "AboreanFi Yield Vaults - Automated Yield Optimization",
  description: "Automated Yield Optimization for ETH and PENGU on AboreanFi. Self-compounding liquidity vaults with boosted emissions.",
  keywords: ["DeFi", "Yield Farming", "Abstract", "AGW", "AboreanFi", "ETH", "PENGU"],
  openGraph: {
    title: "AboreanFi Yield Vaults",
    description: "Automated Yield Optimization for ETH and PENGU",
    type: "website",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body className={inter.className}>
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
