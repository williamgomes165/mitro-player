=== Mitro Player ===
Contributors: williamgomes
Tags: video, audio, player, youtube, vimeo, accessibility
Requires at least: 6.0
Tested up to: 6.9
Stable tag: 1.0.0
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

The player is fully keyboard operable and works with screen readers, through the Plyr engine.

== Installation ==

Upload the plugin zip in Plugins, Add New, Upload Plugin, then activate. Use the [wng_player] shortcode:

[wng_player youtube="VIDEO_ID"]
[wng_player vimeo="VIDEO_ID"]
[wng_player src="https://example.com/film.mp4" poster="https://example.com/poster.jpg" captions="https://example.com/captions.vtt"]
[wng_player audio="https://example.com/sample.mp3"]
[wng_player youtube="ID1" playlist="ID2,ID3"]

== Changelog ==

= 1.0.0 =
* First release: YouTube, Vimeo, self-hosted video and audio; facades; captions and chapters; playlists; accent colour setting.
