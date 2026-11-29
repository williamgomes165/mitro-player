<?php
/**
 * Plugin Name:       Mitro Player
 * Description:       A free, open source media player for video and audio: YouTube, Vimeo and self-hosted files, with chapters, captions, playlists, lazy facades, an interactive transcript and audio description. Built for williamnicholasgomes.com.
 * Version:           1.1.0
 * Author:            William Gomes
 * License:           GPL-3.0-or-later
 * License URI:       https://www.gnu.org/licenses/gpl-3.0.html
 * Text Domain:       wng-player
 */

if (!defined('ABSPATH')) { exit; }

define('WNG_PLAYER_VERSION', '1.1.0');
define('WNG_PLAYER_URL', plugin_dir_url(__FILE__));

/* ---------- Settings: accent colour and default behaviour ---------- */

add_action('admin_init', function () {
    register_setting('wng_player', 'wng_player_accent', [
        'type' => 'string', 'sanitize_callback' => 'sanitize_hex_color', 'default' => '#b5352a',
    ]);
    register_setting('wng_player', 'wng_player_ratio', [
        'type' => 'string', 'sanitize_callback' => 'sanitize_text_field', 'default' => '16:9',
    ]);
});

add_action('admin_menu', function () {
    add_options_page('Mitro Player', 'Mitro Player', 'manage_options', 'wng-player', function () {
        if (!current_user_can('manage_options')) { return; }
        $accent = get_option('wng_player_accent', '#b5352a');
        $ratio  = get_option('wng_player_ratio', '16:9');
        echo '<div class="wrap"><h1>Mitro Player</h1><form method="post" action="options.php">';
        settings_fields('wng_player');
        echo '<table class="form-table"><tr><th scope="row">Accent colour</th><td><input type="text" name="wng_player_accent" value="' . esc_attr($accent) . '" class="regular-text" /><p class="description">Used for the progress bar, controls and facade play mark.</p></td></tr>';
        echo '<tr><th scope="row">Default ratio</th><td><select name="wng_player_ratio">';
        foreach (['16:9', '4:3', '21:9'] as $r) {
            echo '<option value="' . esc_attr($r) . '"' . selected($ratio, $r, false) . '>' . esc_html($r) . '</option>';
        }
        echo '</select></td></tr></table>';
        submit_button();
        echo '</form><h2>Usage</h2><p><code>[wng_player youtube="VIDEO_ID"]</code> &nbsp; <code>[wng_player vimeo="VIDEO_ID"]</code> &nbsp; <code>[wng_player src="https://.../film.mp4" poster="https://.../poster.jpg"]</code> &nbsp; <code>[wng_player audio="https://.../sample.mp3"]</code></p><p>Optional attributes: <code>captions="URL.vtt"</code>, <code>chapters="URL.vtt"</code>, <code>transcript="URL.vtt"</code> (an interactive transcript panel; the captions file is used when no transcript file is given), <code>descriptions="URL.vtt"</code> (audio description, spoken by the visitor\'s own device voice), <code>described="URL"</code> (a described version of the media file, offered as a switch), <code>playlist="id1,id2,id3"</code> (YouTube ids), <code>facade="yes|no"</code>, <code>ratio="16:9"</code>, <code>title="..."</code>.</p></div>';
    });
});

/* ---------- Assets (registered once, enqueued by the shortcode) ---------- */

add_action('wp_enqueue_scripts', function () {
    wp_register_style('plyr', WNG_PLAYER_URL . 'assets/plyr.css', [], '3.7.8');
    wp_register_script('plyr', WNG_PLAYER_URL . 'assets/plyr.min.js', [], '3.7.8', true);
    wp_register_style('wng-player', WNG_PLAYER_URL . 'assets/wng-player.css', ['plyr'], WNG_PLAYER_VERSION);
    wp_register_script('wng-player', WNG_PLAYER_URL . 'assets/wng-player.js', ['plyr'], WNG_PLAYER_VERSION, true);
});

/* ---------- Shortcode ---------- */

function wng_player_render($atts) {
    $a = shortcode_atts([
        'youtube'  => '', 'vimeo' => '', 'src' => '', 'audio' => '',
        'poster'   => '', 'captions' => '', 'chapters' => '',
        'transcript' => '', 'descriptions' => '', 'described' => '',
        'playlist' => '', 'facade' => 'yes', 'ratio' => '', 'title' => '',
    ], $atts, 'wng_player');

    wp_enqueue_style('plyr'); wp_enqueue_script('plyr');
    wp_enqueue_style('wng-player'); wp_enqueue_script('wng-player');

    // Hardening: video ids are restricted to the characters those services
    // use, so nothing else can be carried into the page through an attribute.
    $id_ok = function ($id) { return preg_match('/^[A-Za-z0-9_-]{1,32}$/', $id) ? $id : ''; };
    $a['youtube'] = $id_ok($a['youtube']);
    $a['vimeo']   = $id_ok($a['vimeo']);
    if ($a['playlist'] !== '') {
        $kept = [];
        foreach (explode(',', $a['playlist']) as $pid) {
            $pid = $id_ok(trim($pid));
            if ($pid !== '') { $kept[] = $pid; }
        }
        $a['playlist'] = implode(',', $kept);
    }

    $accent = get_option('wng_player_accent', '#b5352a');
    $ratio  = $a['ratio'] !== '' ? $a['ratio'] : get_option('wng_player_ratio', '16:9');
    $uid    = 'wngp-' . wp_unique_id();
    $style  = '--plyr-color-main:' . esc_attr($accent) . ';--wng-accent:' . esc_attr($accent) . ';';
    $ratio_attr = esc_attr(str_replace(':', '/', $ratio));

    $data = '';
    if ($a['transcript'] !== '')   { $data .= ' data-transcript="' . esc_url($a['transcript']) . '"'; }
    if ($a['descriptions'] !== '') { $data .= ' data-descriptions="' . esc_url($a['descriptions']) . '"'; }
    if ($a['described'] !== '')    { $data .= ' data-described="' . esc_url($a['described']) . '"'; }
    if ($a['captions'] !== '')     { $data .= ' data-captions-file="' . esc_url($a['captions']) . '"'; }
    if ($a['chapters'] !== '')     { $data .= ' data-chapters-file="' . esc_url($a['chapters']) . '"'; }

    $out = '<div class="wng-player" id="' . esc_attr($uid) . '" style="' . $style . '" data-ratio="' . $ratio_attr . '"' . $data . '">';

    if ($a['audio'] !== '') {
        $out .= '<audio class="wng-media" controls preload="metadata">';
        $out .= '<source src="' . esc_url($a['audio']) . '" type="audio/mpeg" />';
        if ($a['captions'] !== '') {
            $out .= '<track kind="captions" label="English" srclang="en" src="' . esc_url($a['captions']) . '" />';
        }
        if ($a['descriptions'] !== '') {
            $out .= '<track kind="descriptions" label="Audio description" srclang="en" src="' . esc_url($a['descriptions']) . '" />';
        }
        $out .= '</audio>';
    } elseif ($a['youtube'] !== '' || $a['vimeo'] !== '') {
        $provider = $a['youtube'] !== '' ? 'youtube' : 'vimeo';
        $first_id = $a['youtube'] !== '' ? $a['youtube'] : $a['vimeo'];
        $ids = [$first_id];
        if ($a['playlist'] !== '') {
            foreach (explode(',', $a['playlist']) as $pid) {
                $pid = trim($pid); if ($pid !== '') { $ids[] = $pid; }
            }
        }
        if ($a['facade'] === 'yes' && $provider === 'youtube') {
            $thumb = $a['poster'] !== '' ? $a['poster'] : 'https://i.ytimg.com/vi/' . rawurlencode($first_id) . '/hqdefault.jpg';
            $out .= '<button type="button" class="wng-facade" data-provider="youtube" data-id="' . esc_attr($first_id) . '" aria-label="Play video">';
            $out .= '<img src="' . esc_url($thumb) . '" alt="" loading="lazy" />';
            $out .= '<span class="wng-facade-play" aria-hidden="true"></span>';
            if ($a['title'] !== '') { $out .= '<span class="wng-facade-title">' . esc_html($a['title']) . '</span>'; }
            $out .= '</button>';
            $out .= '<div class="wng-stage" hidden></div>';
        } else {
            $out .= '<div class="wng-stage"><div class="plyr__video-embed wng-media" data-plyr-provider="' . esc_attr($provider) . '" data-plyr-embed-id="' . esc_attr($first_id) . '"></div></div>';
        }
        if (count($ids) > 1) {
            $out .= '<div class="wng-playlist" role="list">';
            foreach ($ids as $i => $pid) {
                $out .= '<button type="button" class="wng-playlist-item' . ($i === 0 ? ' is-active' : '') . '" data-provider="' . esc_attr($provider) . '" data-id="' . esc_attr($pid) . '">Part ' . ($i + 1) . '</button>';
            }
            $out .= '</div>';
        }
    } elseif ($a['src'] !== '') {
        $out .= '<video class="wng-media" controls playsinline preload="metadata"' . ($a['poster'] !== '' ? ' poster="' . esc_url($a['poster']) . '"' : '') . '>';
        $out .= '<source src="' . esc_url($a['src']) . '" type="video/mp4" />';
        if ($a['captions'] !== '') {
            $out .= '<track kind="captions" label="English" srclang="en" src="' . esc_url($a['captions']) . '" default />';
        }
        if ($a['chapters'] !== '') {
            $out .= '<track kind="chapters" label="Chapters" srclang="en" src="' . esc_url($a['chapters']) . '" />';
        }
        if ($a['descriptions'] !== '') {
            $out .= '<track kind="descriptions" label="Audio description" srclang="en" src="' . esc_url($a['descriptions']) . '" />';
        }
        $out .= '</video>';
    } else {
        return '';
    }

    $out .= '</div>';
    return $out;
}
add_shortcode('wng_player', 'wng_player_render');
add_shortcode('mitro_player', 'wng_player_render');
