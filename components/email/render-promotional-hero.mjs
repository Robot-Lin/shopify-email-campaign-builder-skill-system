const esc = (value) => String(value ?? "")
  .replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;")
  .replaceAll('"', "&quot;").replaceAll("'", "&#39;");

const text = (value, attrs = "") => value
  ? `<mj-text ${attrs}>${esc(value)}</mj-text>`
  : "";

export function renderPromotionalHero({ content, design, engineeringAssets, sentinels }) {
  if (design.archetype !== "promotional-hero") {
    throw new Error(`Unsupported archetype: ${design.archetype}`);
  }
  const assetMap = new Map(engineeringAssets.assets.map((asset) => [asset.asset_id, asset]));
  const destinationMap = new Map(engineeringAssets.destinations.map((item) => [item.destination_ref, item.url]));
  const ctaUrl = destinationMap.get(content.plain_text.destination_ref);
  if (!ctaUrl) throw new Error(`Unknown destination_ref: ${content.plain_text.destination_ref}`);

  const modules = content.modules.map((module) => {
    const designModule = design.modules.find((item) => item.module_id === module.module_id);
    if (!designModule || designModule.module_type !== module.module_type) {
      throw new Error(`Module contract mismatch: ${module.module_id}`);
    }
    if (module.module_type === "footer") {
      return `<mj-section background-color="#F2F2F2" padding="28px 24px">
  <mj-column>
    <mj-text align="center" color="#4A4A4A" font-size="13px" line-height="20px">${sentinels.SHOP_NAME}<br/>${sentinels.SHOP_ADDRESS1}, ${sentinels.SHOP_CITY}, ${sentinels.SHOP_PROVINCE} ${sentinels.SHOP_ZIP}, ${sentinels.SHOP_COUNTRY}</mj-text>
    <mj-text align="center" color="#4A4A4A" font-size="13px" line-height="20px"><a href="${sentinels.UNSUBSCRIBE_URL}" style="color:#1C1C1C;text-decoration:underline">Unsubscribe</a></mj-text>
    <mj-raw>${sentinels.OPEN_TRACKING}</mj-raw>
  </mj-column>
</mj-section>`;
    }
    const asset = module.image_alt?.asset_ref ? assetMap.get(module.image_alt.asset_ref) : null;
    if (module.image_alt?.mode === "informative" && !asset) {
      throw new Error(`Missing engineering asset: ${module.image_alt.asset_ref}`);
    }
    const background = module.module_type === "offer" ? "#F7F1E8" : "#FFFFFF";
    const image = asset
      ? `<mj-image src="${esc(asset.src)}" alt="${esc(module.image_alt.text)}" width="${asset.width}px" padding="0 0 24px 0" fluid-on-mobile="true" />`
      : "";
    const bullets = (module.bullets ?? []).length
      ? `<mj-text font-size="16px" line-height="24px"><ul>${module.bullets.map((x) => `<li>${esc(x)}</li>`).join("")}</ul></mj-text>`
      : "";
    const button = module.cta_label
      ? `<mj-button href="${esc(ctaUrl)}" background-color="#173F35" color="#FFFFFF" font-size="16px" font-weight="700" border-radius="2px" inner-padding="14px 24px" padding="12px 0 0" align="left">${esc(module.cta_label)}</mj-button>`
      : "";
    return `<mj-section background-color="${background}" padding="${module.module_type === "hero" ? "32px 20px" : "28px 20px"}">
  <mj-column>
    ${image}
    ${text(module.eyebrow, 'color="#5B5B5B" font-size="13px" font-weight="700" letter-spacing="1px" text-transform="uppercase" padding="0 0 8px"')}
    ${module.headline ? `<mj-text padding="0 0 12px"><h${module.module_type === "hero" ? "1" : "2"} style="margin:0;color:#1C1C1C;font-size:30px;line-height:36px;font-weight:700">${esc(module.headline)}</h${module.module_type === "hero" ? "1" : "2"}></mj-text>` : ""}
    ${text(module.supporting_copy, 'color="#292929" font-size="16px" line-height="24px" padding="0"')}
    ${bullets}
    ${button}
  </mj-column>
</mj-section>`;
  }).join("\n");

  return `<mjml lang="en">
<mj-head>
  <mj-title>${esc(content.subject_line.text)}</mj-title>
  <mj-preview>${esc(content.preview_text.text)}</mj-preview>
  <mj-attributes>
    <mj-all font-family="Arial, Helvetica, sans-serif" />
    <mj-text padding="0" />
  </mj-attributes>
  <mj-style inline="inline">a[x-apple-data-detectors]{color:inherit!important;text-decoration:none!important}</mj-style>
  <mj-style>@media only screen and (max-width:480px){.email-shell{width:100%!important}.email-shell td{box-sizing:border-box}}</mj-style>
</mj-head>
<mj-body background-color="#E9E7E2" width="${design.layout_system.container_width_px}px" css-class="email-shell">
  <mj-section background-color="#FFFFFF" padding="18px 20px">
    <mj-column><mj-text color="#173F35" font-size="18px" font-weight="700">${sentinels.SHOP_NAME}</mj-text></mj-column>
  </mj-section>
  ${modules}
</mj-body>
</mjml>`;
}

