# Phase 4 email-design source notes

Verified: 2026-07-23. These notes distinguish sourced constraints from project decisions. They are not copied templates.

## Verified facts

- Shopify Messaging exposes section types including text, button, image, image-with-text, multi-column, product, collection, discount, header, and footer. Image sections support alt text; image-with-text padding is optimized for mobile. Source: https://help.shopify.com/en/manual/promoting-marketing/create-marketing/shopify-messaging/email/create-email/templates
- Shopify advises putting important information near the top, avoiding critical text that exists only inside images, supplying alt text, and maintaining at least 4.5:1 text contrast. Shopify Messaging template branding supports web-safe fonts. Source: https://help.shopify.com/en/manual/promoting-marketing/create-marketing/shopify-messaging/email/best-practices/writing-best-practices
- Mailchimp's email design reference explicitly warns against designing email like a website and describes single-column layouts as well suited to focused CTA-led messages. Source: https://templates.mailchimp.com/design/layout-and-purpose/
- WCAG 2.2 defines 4.5:1 minimum contrast for normal text and 3:1 for large text, plus meaningful sequence, use-of-color, images-of-text, reflow, and non-text contrast requirements. Source: https://www.w3.org/TR/WCAG22/
- `prefers-color-scheme` has partial email-client support, so a readable baseline cannot depend on it. Source: https://www.caniemail.com/features/css-at-media-prefers-color-scheme/

## Community reference

- CosmoBlk/email-design, pinned in `docs/REFERENCE_MATRIX.yaml`, demonstrates explicit archetype selection and anti-template critique. We borrow those concepts, not its prose, visual rules, or tool-specific workflow.

## Project decisions

- Six Phase 4 archetypes are strategic layout systems, not fixed templates.
- The conservative content container set is 600, 620, or 640 pixels; exact coding behavior remains Phase 6.
- Primary tap targets use a project minimum of 44 by 44 pixels. This is stricter than the WCAG 2.2 minimum target size and is a mobile-email design policy, not a claim about every client.
- A Design Brief must remain understandable with images disabled and must not depend on dark-mode media-query support.
- Material differentiation requires at least two campaign-specific visual decisions beyond logo, color, rounded cards, and generic icon rows.

## Known limits

- Design decisions do not prove HTML/client compatibility; engineering and inbox QA remain later gates.
- Shopify editor capabilities do not establish Code Your Own HTML support.
- Dark-mode behavior varies by client and composition; Phase 4 specifies resilience, not pixel-identical rendering.
