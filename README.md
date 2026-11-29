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

Accessibility is designed in from the start, not added later, so disabled people are never an afterthought:

- **Interactive transcript.** Built from the captions file (or a dedicated transcript file): each line highlights as the media plays, and selecting a line plays the media from that moment. For a poetry reading or an audiobook sample, a reader can read along, or read instead. For YouTube and Vimeo embeds, supply your own transcript or captions file and the panel works with the embedded player too.
- **Audio description, two ways.** A descriptions file (WebVTT) spoken aloud by the visitor's own device voice, no server and no account involved; and a described version of the media file, offered as a switch for self-hosted media.
- **Chapter list.** A clickable list beside the player, with the current chapter marked as it plays.
- **Keyboard and screen readers.** Full keyboard operation and screen reader support through the Plyr engine, with clear visible focus on every control the plugin adds, and captions on every media type.

## Usage

Upload the plugin zip in Plugins > Add New > Upload Plugin, then activate. Shortcodes `[mitro_player]` and `[wng_player]` are both registered:

```
[wng_player youtube="VIDEO_ID"]
[wng_player vimeo="VIDEO_ID"]
[wng_player src="https://example.com/film.mp4" poster="https://example.com/poster.jpg" captions="https://example.com/captions.vtt"]
[wng_player audio="https://example.com/sample.mp3"]
[wng_player youtube="ID1" playlist="ID2,ID3"]
[wng_player src="https://example.com/film.mp4" captions="https://example.com/captions.vtt" chapters="https://example.com/chapters.vtt" descriptions="https://example.com/descriptions.vtt" described="https://example.com/film-described.mp4"]
```

An example captions file that doubles as a transcript lives in `examples/demo-captions.vtt`, written for the short CC0 sample film at MDN (interactive-examples.mdn.mozilla.net/media/cc0-videos/flower.mp4), so the transcript panel can be tried in seconds.

## Security

See [SECURITY.md](SECURITY.md). The plugin takes no input from site visitors: no forms, no AJAX endpoints, no upload handlers, no front-end database writes. Every shortcode value is escaped on output, URLs are filtered, and video IDs are restricted to the characters YouTube and Vimeo use. The Plyr engine is bundled, so no code loads from a third-party CDN at runtime. Please report vulnerabilities privately, as SECURITY.md explains.

## Licence

GPL-3.0-or-later, see [LICENSE](LICENSE). Plyr is MIT licensed and bundled in `assets/`.
