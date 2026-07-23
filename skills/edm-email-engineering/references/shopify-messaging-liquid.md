# Shopify Messaging Liquid

Use only the selected, dated Liquid profile. Never infer Messaging variables from Theme, Notification, Flow, Order Printer, or another campaign context.

For the MVP general-campaign profile, generated footer expressions are `shop.name`, typed `shop.address.*` fields, exactly one `unsubscribe_url`, and `open_tracking` when tracking is enabled. Arbitrary Liquid tags are not generated.

The official page currently has a documentation inconsistency: normative prose and the variable table use `open_tracking`, while one example uses `open_tracking_block`. Generate `open_tracking`; record a manual editor-verification risk rather than emitting both.

Code Your Own output must not exceed 500 KB. The separate Custom Liquid section limit of 50 KB is not the Code Your Own output limit.