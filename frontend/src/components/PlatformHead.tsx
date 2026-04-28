import { useEffect } from "react";
import { Helmet } from "react-helmet-async";
import { usePlatformSettings } from "@/hooks/usePlatformLogo";

/**
 * Sets the browser tab favicon and title dynamically.
 * Uses both react-helmet-async AND direct DOM manipulation because
 * browsers aggressively cache favicons and often ignore SPA-driven
 * <link> updates.
 */
export default function PlatformHead() {
  const { logoUrl, platformName } = usePlatformSettings();

  // Direct DOM favicon injection — forces the browser to reload it
  useEffect(() => {
    if (!logoUrl) return;
    const href = `${logoUrl}?t=${Date.now()}`;
    // Remove all existing icon links first
    document
      .querySelectorAll<HTMLLinkElement>("link[rel~='icon']")
      .forEach((el) => el.remove());
    const link = document.createElement("link");
    link.rel = "icon";
    link.type = "image/png";
    link.href = href;
    document.head.appendChild(link);
  }, [logoUrl]);

  return (
    <Helmet>
      <title>{platformName}</title>
    </Helmet>
  );
}
