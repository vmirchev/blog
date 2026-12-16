import type { APIRoute } from "astro";
import { site } from "../config/site";

export const GET: APIRoute = () =>
  new Response(
    JSON.stringify({
      "@context": "https://schema.org",
      "@type": "WebSite",
      name: site.name,
      url: site.url,
      description: site.description,
      mainEntity: {
        "@type": "Person",
        name: site.name,
        sameAs: [site.github, site.linkedin],
      },
      hasPart: [
        { "@type": "CollectionPage", url: new URL("/projects/", site.url) },
        { "@type": "Blog", url: new URL("/blog/", site.url) },
        { "@type": "DataFeed", url: new URL("/rss.xml", site.url) },
      ],
    }),
    { headers: { "Content-Type": "application/json; charset=utf-8" } },
  );
