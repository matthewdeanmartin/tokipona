# Hosting

GitHub Pages serves the site at https://matthewdeanmartin.github.io/tokipona/. The Pages source is
"GitHub Actions", so every push to `main` tests, builds and deploys.

The build makes plain files with relative links, so the same `dist` works at any other address too, on
any host that can serve files.

**If the site ever gets a domain of its own, serve a second copy there. Don't set it as the custom domain
in the GitHub Pages settings.** GitHub would then redirect the github.io address to it, and if the domain
expires both addresses are gone. Two independent copies don't have that problem.

## Search engines

Every page names its github.io address as canonical, so a second copy wouldn't compete with it. To prefer
another address, change `CANONICAL` in `src/site/pages.ts`. It is used for the canonical links, the
sitemap, robots.txt and the social previews.

Search engines only read robots.txt at the root of a host, so the one under `/tokipona/` does nothing on
github.io. Submit `sitemap.xml` in Google Search Console, or list it in the sitemap index of the user site.
