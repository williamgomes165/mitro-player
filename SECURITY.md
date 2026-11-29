# Security policy for Mitro Player

Mitro Player is open source under the GPL-3.0. Its code is public on purpose,
and it is written to be safe in public:

* The plugin takes no input from site visitors. There are no forms, no AJAX
  endpoints, no upload handlers and no front-end database writes.
* Its only inputs are shortcode attributes written by a site's own editors.
  Every value is escaped on output, every URL is filtered, and video ids are
  restricted to the characters YouTube and Vimeo use.
* Its single settings page is available only to administrators and is saved
  through the WordPress settings API with its nonce checks.
* The player engine (Plyr, MIT licensed) is bundled with the plugin, so no
  code is loaded from a third-party CDN at runtime.

## Reporting a vulnerability

If you find a security problem, please do not open a public issue. Write
privately to william@williamnicholasgomes.com with the details, and you will
get a reply. Fixes are released as plugin updates.
