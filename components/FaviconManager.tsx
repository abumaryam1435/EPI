
import React, { useEffect, useContext } from 'react';
import { AppContext } from '../App';

export const FaviconManager: React.FC = () => {
  const context = useContext(AppContext);
  const customLogo = context?.customLogo;

  useEffect(() => {
    const updateFavicon = (href: string) => {
      // Update standard favicon
      let link: HTMLLinkElement | null = document.querySelector("link[rel~='icon']");
      if (!link) {
        link = document.createElement('link');
        link.rel = 'icon';
        document.getElementsByTagName('head')[0].appendChild(link);
      }
      link.href = href;

      // Update apple-touch-icon
      let appleLink: HTMLLinkElement | null = document.querySelector("link[rel~='apple-touch-icon']");
      if (!appleLink) {
        appleLink = document.createElement('link');
        appleLink.rel = 'apple-touch-icon';
        document.getElementsByTagName('head')[0].appendChild(appleLink);
      }
      appleLink.href = href;
    };

    if (customLogo) {
      updateFavicon(customLogo);
    } else {
      // Fallback to default logo with versioning matching index.html/manifest
      updateFavicon(`/logo.png?v=20`);
    }
    
    // Ensure document title is set correctly
    if (document.title !== "Expand Program on Immunization - EPI") {
      document.title = "Expand Program on Immunization - EPI";
    }
  }, [customLogo]);

  return null;
};
