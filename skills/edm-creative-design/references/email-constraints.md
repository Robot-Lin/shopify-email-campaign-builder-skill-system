# Email design constraints

## Hierarchy

- One primary objective and CTA intent come from Strategy.
- First-screen comprehension names the message, product/Offer relationship, and next action without relying on an image.
- Modules form a single reading sequence. Desktop columns must have a declared mobile order.
- Repeated cards are allowed only when the content is genuinely parallel and mobile scanning remains clear.

## Mobile baseline

- Use a single-column-compatible baseline even when desktop uses limited columns.
- Body text is at least 16 px in the Design Brief; touch targets use the project 44 × 44 px minimum.
- Module order and CTA prominence cannot change meaning on stack.
- Comparison content needs a linearized mobile presentation, not horizontal scrolling as the only path.

## Images off

- No claim, Offer value, deadline, eligibility, CTA label, or instruction may exist only in imagery.
- Every informative image has a purpose and planned alt text; decorative images are marked decorative.
- Each image-dependent module declares a textual fallback. The whole message remains understandable without images.

## Accessibility

- Normal text/background contrast is at least 4.5:1; large text at least 3:1.
- Color is never the only differentiator. Reading order and headings remain logical.
- Avoid essential images of text and inaccessible pseudo-interaction.
- Alt text describes purpose in context; it does not repeat adjacent copy mechanically.

## Dark mode

- `resilient-baseline` is mandatory: logo, text, CTA, dividers, and key surfaces remain legible if clients transform colors.
- `enhanced-where-supported` may add dark-mode hints later but cannot be required for comprehension.
- Avoid transparent assets whose edges disappear on unknown backgrounds unless a safe container is planned.

## Medium boundary

This stage specifies intent, hierarchy, roles, fallbacks, and measurable constraints. It does not select CSS techniques, table markup, MJML components, Liquid, or client hacks.
