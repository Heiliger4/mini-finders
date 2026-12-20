// Only for pages/500.tsx. Every other page is in app/.
import "@fontsource-variable/inter";
import "@fontsource-variable/source-serif-4/opsz.css";
import "../app/globals.css";
import type { AppProps } from "next/app";

export default function App({ Component, pageProps }: AppProps) {
  return <Component {...pageProps} />;
}
