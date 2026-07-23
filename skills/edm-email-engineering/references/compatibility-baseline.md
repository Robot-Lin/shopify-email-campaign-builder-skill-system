# Compatibility baseline

Use semantic reading order, table-based layout, inline essential styles, web-safe fonts, explicit dimensions, informative Alt Text, visible text for essential meaning, and a single-column mobile baseline. Preserve MJML Outlook conditionals and responsive media queries.

Block script, form, iframe, fixed positioning, flex/grid dependency, CSS-variable dependency, non-HTTPS campaign links, missing informative Alt, horizontal-overflow assumptions, and output above Shopify's limit. Warn above 102,400 bytes because Gmail clipping depends on delivered message details.

Dark-mode media queries and advanced CSS are enhancements only. Static validation and local preview cannot prove Gmail, Outlook, Apple Mail, image proxy, accessibility-tool, or Shopify-editor behavior; Gate 4 requires human platform and representative-client testing.