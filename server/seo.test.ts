import { describe, expect, it } from "vitest";
import { publicRobots, renderSeoDocument } from "./seo";

const template = "<html><head><!-- seo-head --></head><body><div id=\"root\"></div><!-- seo-body --></body></html>";
const cmsData = {
  content: [
    { key: "site.identity", titleEn: "AL-JAMEATUL QADRIYA", bodyEn: null, data: JSON.stringify({ location: "Jaltolia, Siwan, Bihar, India" }) },
    { key: "home.hero", titleEn: "Knowledge is Light.", bodyEn: "A meaningful public introduction.", data: null },
    { key: "seo.settings", titleEn: "Institution title", bodyEn: "Institution description", data: JSON.stringify({ canonicalUrl: "https://example.org", robots: "index,follow", ogImage: "/campus.webp", pages: { "/gallery": { title: "Gallery custom title", description: "Gallery custom description" } } }) },
  ],
};

describe("CMS-aware SEO documents", () => {
  it("creates escaped home metadata, canonical URL and crawler-visible content", () => {
    const output = renderSeoDocument(template, "/", cmsData);
    expect(output.status).toBe(200);
    expect(output.html).toContain("<title>Institution title</title>");
    expect(output.html).toContain('rel="canonical" href="https://example.org/"');
    expect(output.html).toContain('property="og:image" content="https://example.org/campus.webp"');
    expect(output.html).toContain("<h1>Knowledge is Light.</h1>");
  });

  it("uses the editable per-route override and returns a true 404 for an unknown public path", () => {
    const gallery = renderSeoDocument(template, "/gallery", cmsData);
    const missing = renderSeoDocument(template, "/missing", cmsData);
    expect(gallery.status).toBe(200);
    expect(gallery.html).toContain("Gallery custom title");
    expect(missing.status).toBe(404);
    expect(missing.html).toContain('content="noindex,nofollow"');
  });

  it("escapes CMS metadata and publishes an origin-aware robots sitemap line", () => {
    const unsafe = { content: [{ key: "seo.settings", titleEn: "<unsafe>", bodyEn: "quoted \" description", data: JSON.stringify({ canonicalUrl: "https://example.org" }) }] };
    const output = renderSeoDocument(template, "/", unsafe);
    expect(output.html).toContain("&lt;unsafe&gt;");
    expect(output.html).toContain("&quot; description");
    expect(publicRobots(cmsData)).toContain("Sitemap: https://example.org/sitemap.xml");
  });
});
