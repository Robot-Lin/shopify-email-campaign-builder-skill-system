# Build contract

The build request binds approved Content and Design by semantic SHA-256 and uses repository-relative paths. Any drift, missing approval, campaign mismatch, path escape, unresolved asset, or unsupported archetype is blocking.

The canonical compiler is exactly MJML 5.4.0 with strict validation, `minify: false`, and no includes. Liquid is never exposed to MJML: typed opaque sentinels compile first, their source/compiled multiplicities must match, and allowlisted Liquid replaces them afterward.

Generated files are immutable evidence for one build: source MJML, compiler HTML, Shopify Liquid HTML, safe preview HTML, and a manifest containing input/output hashes, tokens, configuration, checks, and warnings. Rebuilding unchanged inputs must produce identical code artifacts.