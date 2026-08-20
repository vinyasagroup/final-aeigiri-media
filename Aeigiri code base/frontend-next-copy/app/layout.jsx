import "./globals.css";
import "slick-carousel/slick/slick.css";
import "slick-carousel/slick/slick-theme.css";
import { Inter, Poppins, Roboto, Anek_Kannada } from "next/font/google";
import ClientLayout from "./client-layout";
import Providers from "./providers";

const inter = Inter({ subsets: ["latin"], variable: "--font-inter" });
const poppins = Poppins({
  subsets: ["latin"],
  weight: ["300", "400", "500", "600", "700", "800"],
  variable: "--font-poppins",
});
const roboto = Roboto({
  subsets: ["latin"],
  weight: ["300", "400", "500", "700", "900"],
  variable: "--font-roboto",
});
const kannada = Anek_Kannada({
  subsets: ["kannada"],
  weight: ["300", "400", "500", "600", "700", "800"],
  variable: "--font-kannada",
});

export const viewport = {
  width: "device-width",
  initialScale: 1,
  maximumScale: 1,
};

export const metadata = {
  title: {
    default: "Aeigiri Media - Latest News",
    template: "%s | Aeigiri Media",
  },
  description:
    "Get latest news from Aeigiri Media. Breaking news, sports, business, technology and more.",
  metadataBase: new URL(
    process.env.NEXT_PUBLIC_SITE_URL || "https://aeigirimedia.com",
  ),
  openGraph: {
    title: "Aeigiri Media - Latest News",
    description:
      "Get latest news from Aeigiri Media. Breaking news, sports, business, technology and more.",
    url: "/",
    siteName: "Aeigiri Media",
    locale: "en_US",
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
    title: "Aeigiri Media",
    description: "Breaking news and latest updates.",
  },
  icons: {
    icon: "/favicon.png",
    shortcut: "/favicon.png",
    apple: "/favicon.png",
  },
  robots: {
    index: true,
    follow: true,
  },
};

export default function RootLayout({ children }) {
  return (
    <html
      lang="en"
      className={`${roboto.variable} ${poppins.variable} ${kannada.variable}`}
    >
      <body className="font-sans text-neutral-800 bg-background">
        <Providers>
          <ClientLayout>{children}</ClientLayout>
        </Providers>
      </body>
    </html>
  );
}
