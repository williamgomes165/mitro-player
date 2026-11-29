# Mitro Player

A free, open source WordPress media player for video and audio, built on the open source [Plyr](https://plyr.io) engine (MIT). *Mitro* is the Bengali word for friend.

By William Nicholas Gomes. Licensed GPL-3.0-or-later.

## What it does

Mitro Player gives a WordPress site a single, consistent player for:

- YouTube and Vimeo films, behind a light click-to-play facade in the site's own styling, so pages stay fast until a reader presses play
- Self-hosted video files, with poster images, WebVTT captions and WebVTT chapters
- Audio, for readings and audiobook samples, with optional caption tracks
- Playlists of YouTube or Vimeo parts, switched without leaving the page
- One accent colour, set once in Settings, applied to every player on the site

## Accessibility

The player is fully keyboard operable and works with screen readers, through the Plyr engine. Accessibility is designed in from the start, not added later: captions, full keyboard access and screen reader support, so disabled people are never an afterthought.

## Usage

Upload the plugin zip in Plugins > Add New > Upload Plugin, then activate. Shortcodes `[mitro_player]` and `[wng_player]` are both registered:

```
[wng_player youtube="VIDEO_ID"]
[wng_player vimeo="VIDEO_ID"]
[wng_player src="https://example.com/film.mp4" poster="https://example.com/poster.jpg" captions="https://example.com/captions.vtt"]
[wng_player audio="https://example.com/sample.mp3"]
[wng_player youtube="ID1" playlist="ID2,ID3"]
```

## Security

See [SECURITY.md](SECURITY.md). The plugin takes no input from site visitors: no forms, no AJAX endpoints, no upload handlers, no front-end database writes. Every shortcode value is escaped on output, URLs are filtered, and video IDs are restricted to the characters YouTube and Vimeo use. The Plyr engine is bundled, so no code loads from a third-party CDN at runtime. Please report vulnerabilities privately, as SECURITY.md explains.

## Licence

GPL-3.0-or-later, see [LICENSE](LICENSE). Plyr is MIT licensed and bundled in `assets/`.
