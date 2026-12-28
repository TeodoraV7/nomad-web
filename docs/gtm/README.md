# GTM container `GTM-5GCZSMR9`

Exports of every published version of the Google Tag Manager container for hipnomad.com. GTM is
edited by hand in its own interface, so these files are the record of what was live and the way to
restore it. The event contract is in [`00_data_architecture.md`](../00_data_architecture.md) §5, the
setup in [`soft_launch_tracking_spec.md`](../soft_launch_tracking_spec.md), Appendix A.

| File                                           | Version name     | GTM version number | Published  |
| ---------------------------------------------- | ---------------- | ------------------ | ---------- |
| [`GTM-5GCZSMR9_v1.json`](GTM-5GCZSMR9_v1.json) | v1 – soft launch | 2                  | 2026-12-21 |

The file name follows the version **name**. GTM's own number is one higher, so its download is
called `GTM-5GCZSMR9_v2.json`.

## What v1 holds

**Tags.** All of them need `analytics_storage` consent and use the firing option **Once per event**.

| Tag                         | Trigger                                            | Parameters besides the shared ones |
| --------------------------- | -------------------------------------------------- | ---------------------------------- |
| `GA4 - Google tag`          | Initialization - All Pages; `CE - consent_granted` | `traffic_type` only                |
| `GA4 - ab_exposure`         | `CE - ab_exposure`                                 | —                                  |
| `GA4 - cta_click`           | `CE - cta_click`                                   | `cta_location`                     |
| `GA4 - section_view`        | `CE - section_view`                                | `section_id`                       |
| `GA4 - waitlist_form_start` | `CE - waitlist_form_start`                         | `form_location`                    |
| `GA4 - waitlist_submit`     | `CE - waitlist_submit`                             | `form_location`                    |
| `GA4 - waitlist_error`      | `CE - waitlist_error`                              | `error_type`                       |

- **Shared parameters** on every event tag: `variant`, `experiment_id`, `lang`, `traffic_type`.
- **Once per event** matters for the Google tag: with Once per page, GTM counts the attempt that
  consent blocked at Initialization, and the tag never fires on `consent_granted`.
- **Triggers:** one Custom Event trigger (`CE - …`) per event name above, plus `consent_granted`.
- **Variables:** one Data Layer Variable (`DLV - …`) per parameter, and `CONST - GA4 ID` with the
  GA4 Measurement ID (public).
- **Not sent to GA4:** `language_switch`, `faq_open` and `share_click` have no tag. Neither
  `cta_text` nor the form values on `waitlist_submit` (`country`, `child_age`, `main_use`,
  `first_accessory`) are passed on.
- **Google tag settings** (`gtagConfig`): automatic event detection is on, and so is automatic
  detection of user-provided data (`ogt_1p_data_v2`: email, phone, address). It has no
  effect in GA4 while **User-provided data collection** is off in the property (Admin → Data
  collection), which it was on 2026-12-28. Keep it off: the site must never send personal data to
  analytics. Switch the tag setting off too in the next version.

## Exporting a new version

1. Publish the version in GTM with a name (`v2 – hero test`).
2. Admin → Export Container, choose that **version** (not a workspace), export.
3. Save the file here, unchanged, as `GTM-5GCZSMR9_<v…>.json`, with the `v…` from the version name.
4. Check that it holds nothing secret (this repository is public). Custom HTML tags and API tokens
   are the usual risks. IDs (account, container, Measurement ID) are public.
5. Add a row to the table above and update "What … holds".

**Rule:** every published version is committed here under its version name. Never edit an export.
To restore one: Admin → Import Container, into a new workspace, then publish it as a new version.
