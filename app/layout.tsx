import type { Metadata, Viewport } from "next";
import { Poppins } from "next/font/google";
import { preconnect } from "react-dom";
import { config } from "@fortawesome/fontawesome-svg-core";
import "@fortawesome/fontawesome-svg-core/styles.css";
import "bootstrap/dist/css/bootstrap.min.css";
import "./globals.css";
import { CartProvider } from "@/components/cart/CartProvider";
import { DistributorRateProvider } from "@/components/catalogue/DistributorRateProvider";
import { SITE_URL } from "@/lib/site";

config.autoAddCss = false;

const poppins = Poppins({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  display: "swap",
  variable: "--font-poppins",
});

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: { default: "MedsWell Distributors", template: "%s | MedsWell Distributors" },
};

export const viewport: Viewport = {
  themeColor: "#0d2c54",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  preconnect("https://res.cloudinary.com");
  return (
    <html lang="en" className={poppins.variable}>
      <body>
        <CartProvider>
          <DistributorRateProvider>{children}</DistributorRateProvider>
        </CartProvider>
      </body>
    </html>
  );
}
