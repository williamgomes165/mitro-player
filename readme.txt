=== Mitro Player ===
Contributors: williamgomes
Tags: video, audio, player, youtube, vimeo, accessibility
Requires at least: 6.0
Tested up to: 6.9
Stable tag: 1.1.0
License: GPL-3.0-or-later
License URI: https://www.gnu.org/licenses/gpl-3.0.html

A free, open source media player for video and audio, built on the open source Plyr engine (MIT).

== Description ==

Mitro Player gives a WordPress site a single, consistent player for:

* YouTube and Vimeo films, behind a light click-to-play facade in the site's own styling, so pages stay fast until a reader presses play
* Self-hosted video files, with poster images, WebVTT captions and WebVTT chapters
* Audio, for readings and audiobook samples, with optional caption tracks
* Playlists of YouTube or Vimeo parts, switched without leaving the page
* One accent colour, set once in Settings, applied to every player on the site

Accessibility is designed in from the start:

* An interactive transcript, built from the captions file (or a dedicated transcript file): each line highlights as the media plays, and selecting a line plays the media from that moment. For a poetry reading or an audiobook sample, a reader can read along, or read instead.
* Audio description in two forms: a descriptions file (WebVTT) spoken aloud by the visitor's own device voice, and a described version of the media file, offered as a switch.
* A clickable chapter list alongside the player, with the current chapter marked.
* Full keyboard operation and screen reader support, through the Plyr engine, with clear visible focus on every control the plugin adds.

For YouTube and Vimeo embeds, supply a transcript or captions file of your own (transcript="...") and the transcript panel works with the embedded player too.

== Installation ==

Upload the plugin zip in Plugins, Add New, Upload Plugin, then activate. Use the [wng_player] shortcode:

[wng_player youtube="VIDEO_ID"]
[wng_player vimeo="VIDEO_ID"]
[wng_player src="https://example.com/film.mp4" poster="https://example.com/poster.jpg" captions="https://example.com/captions.vtt"]
[wng_player audio="https://example.com/sample.mp3"]
[wng_player youtube="ID1" playlist="ID2,ID3"]
[wng_player src="https://example.com/film.mp4" captions="https://example.com/captions.vtt" chapters="https://example.com/chapters.vtt" descriptions="https://example.com/descriptions.vtt" described="https://example.com/film-described.mp4"]

== Changelog ==

= 1.1.0 =
* Interactive transcript panel (from the captions file, or a dedicated transcript file), with follow-along highlighting and click-to-play lines.
* Audio description: a descriptions WebVTT spoken by the visitor's own device voice, and a described-version switch for self-hosted media.
* Clickable chapter list with the current chapter marked.
* Visible focus styling on every control the plugin adds.

= 1.0.0 =
* First release: YouTube, Vimeo, self-hosted video and audio; facades; captions and chapters; playlists; accent colour setting.
