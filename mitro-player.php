<?php
/**
 * Plugin Name:       Mitro Player
 * Description:       A free, open source media player for video and audio: YouTube, Vimeo and self-hosted files, with chapters, captions, playlists, lazy facades, an interactive transcript and audio description. Built first for disabled people, and for children and young people with SEND: captions, transcripts and audio description are the point, not an extra.
 * Version:           1.2.1
 * Author:            William Gomes
 * License:           GPL-3.0-or-later
 * License URI:       https://www.gnu.org/licenses/gpl-3.0.html
 * Text Domain:       mitro-player
 * Domain Path:       /languages
 * Requires at least: 6.0
 * Requires PHP:      7.4
 */

if (!defined('ABSPATH')) { exit; }

define('WNG_PLAYER_VERSION', '1.2.1');
define('WNG_PLAYER_URL', plugin_dir_url(__FILE__));

add_action('init', function () {
    load_plugin_textdomain('mitro-player', false, dirname(plugin_basename(__FILE__)) . '/languages');
});

/* ---------- Settings: accent colour, presets and default behaviour ---------- */

function wng_player_sanitize_presets($input) {
    $clean = [];
    if (!is_array($input)) { return $clean; }
    foreach ($input as $slot) {
        if (!is_array($slot)) { continue; }
        $name = isset($slot['name']) ? sanitize_text_field($slot['name']) : '';
        $accent = isset($slot['accent']) ? sanitize_hex_color($slot['accent']) : '';
        $ratio = isset($slot['ratio']) && in_array($slot['ratio'], ['16:9', '4:3', '21:9', '1:1'], true) ? $slot['ratio'] : '16:9';
        $clean[] = ['name' => $name, 'accent' => $accent ? $accent : '', 'ratio' => $ratio];
    }
    return $clean;
}

add_action('admin_init', function () {
    register_setting('wng_player', 'wng_player_accent', [
        'type' => 'string', 'sanitize_callback' => 'sanitize_hex_color', 'default' => '#b5352a',
    ]);
    register_setting('wng_player', 'wng_player_ratio', [
        'type' => 'string', 'sanitize_callback' => 'sanitize_text_field', 'default' => '16:9',
    ]);
    register_setting('wng_player', 'wng_player_resume', [
        'type' => 'string', 'sanitize_callback' => 'sanitize_text_field', 'default' => '0',
    ]);
    register_setting('wng_player', 'wng_player_presets', [
        'type' => 'array', 'sanitize_callback' => 'wng_player_sanitize_presets', 'default' => [],
    ]);
});

add_action('admin_menu', function () {
    add_options_page('Mitro Player', 'Mitro Player', 'manage_options', 'wng-player', function () {
        if (!current_user_can('manage_options')) { return; }
        $accent = get_option('wng_player_accent', '#b5352a');
        $ratio  = get_option('wng_player_ratio', '16:9');
        $resume = get_option('wng_player_resume', '0');
        $presets = get_option('wng_player_presets', []);
        while (count($presets) < 3) { $presets[] = ['name' => '', 'accent' => '', 'ratio' => '16:9']; }
        echo '<div class="wrap"><h1>' . esc_html__('Mitro Player', 'mitro-player') . '</h1><p>' . esc_html__('Built first for disabled people, and for children and young people with SEND. Captions, transcripts and audio description are the point of this player, not an extra.', 'mitro-player') . '</p><form method="post" action="options.php">';
        settings_fields('wng_player');
        echo '<table class="form-table"><tr><th scope="row">' . esc_html__('Accent colour', 'mitro-player') . '</th><td><input type="text" name="wng_player_accent" value="' . esc_attr($accent) . '" class="regular-text" /><p class="description">' . esc_html__('Used for the progress bar, controls and facade play mark.', 'mitro-player') . '</p></td></tr>';
        echo '<tr><th scope="row">' . esc_html__('Default ratio', 'mitro-player') . '</th><td><select name="wng_player_ratio">';
        foreach (['16:9', '4:3', '21:9', '1:1'] as $r) {
            echo '<option value="' . esc_attr($r) . '"' . selected($ratio, $r, false) . '>' . esc_html($r) . '</option>';
        }
        echo '</select></td></tr>';
        echo '<tr><th scope="row">' . esc_html__('Resume playback', 'mitro-player') . '</th><td><label><input type="checkbox" name="wng_player_resume" value="1"' . checked($resume, '1', false) . ' /> ' . esc_html__('Remember where each visitor stopped, on their own device, and offer to carry on from there. Nothing is sent anywhere; the position is stored only in the visitor\'s browser.', 'mitro-player') . '</label></td></tr></table>';
        echo '<h2>' . esc_html__('Presets', 'mitro-player') . '</h2><p>' . wp_kses(__('Name a look once and use it on any player with <code>preset="Name"</code>. Changing a preset here changes every player that uses it. A shortcode attribute always wins over the preset.', 'mitro-player'), ['code' => []]) . '</p>';
        echo '<table class="form-table">';
        foreach ([0, 1, 2] as $i) {
            $p = $presets[$i];
            echo '<tr><th scope="row">' . esc_html(sprintf(__('Preset %d', 'mitro-player'), $i + 1)) . '</th><td>';
            echo '<input type="text" name="wng_player_presets[' . $i . '][name]" value="' . esc_attr($p['name']) . '" placeholder="' . esc_attr__('Name', 'mitro-player') . '" /> ';
            echo '<input type="text" name="wng_player_presets[' . $i . '][accent]" value="' . esc_attr($p['accent']) . '" placeholder="#b5352a" /> ';
            echo '<select name="wng_player_presets[' . $i . '][ratio]">';
            foreach (['16:9', '4:3', '21:9', '1:1'] as $r) {
                echo '<option value="' . esc_attr($r) . '"' . selected($p['ratio'], $r, false) . '>' . esc_html($r) . '</option>';
            }
            echo '</select></td></tr>';
        }
        echo '</table>';
        submit_button();
        echo '</form><h2>' . esc_html__('Usage', 'mitro-player') . '</h2><p><code>[wng_player youtube="VIDEO_ID"]</code> &nbsp; <code>[wng_player vimeo="VIDEO_ID"]</code> &nbsp; <code>[wng_player src="https://.../film.mp4" poster="https://.../poster.jpg"]</code> &nbsp; <code>[wng_player audio="https://.../sample.mp3"]</code></p><p>' . wp_kses(__('Optional attributes: <code>captions="URL.vtt"</code>, <code>chapters="URL.vtt"</code>, <code>transcript="URL.vtt"</code> (an interactive transcript panel; the captions file is used when no transcript file is given), <code>descriptions="URL.vtt"</code> (audio description, spoken by the visitor\'s own device voice), <code>described="URL"</code> (a described version of the media file, offered as a switch), <code>playlist="id1,id2,id3"</code> (YouTube ids), <code>preset="Name"</code>, <code>accent="#b5352a"</code>, <code>ratio="16:9"</code>, <code>start="90"</code> (begin at that second), <code>resume="yes|no"</code>, <code>sticky="yes"</code> (keep a playing video in the corner while the reader scrolls), <code>preview="yes"</code> (a silent moving preview for self-hosted video, until the reader chooses to watch), <code>endcard_text="..."</code> with <code>endcard_url="..."</code> and <code>endcard_label="..."</code> (a calm closing panel with one link, shown when the media ends), <code>facade="yes|no"</code>, <code>title="..."</code>.', 'mitro-player'), ['code' => []]) . '</p></div>';
    });
});

/* ---------- Assets (registered once, enqueued by the shortcode) ---------- */

add_action('wp_enqueue_scripts', function () {
    wp_register_style('plyr', WNG_PLAYER_URL . 'assets/plyr.css', [], '3.7.8');
    wp_register_script('plyr', WNG_PLAYER_URL . 'assets/plyr.min.js', [], '3.7.8', true);
    wp_register_style('wng-player', WNG_PLAYER_URL . 'assets/wng-player.css', ['plyr'], WNG_PLAYER_VERSION);
    wp_register_script('wng-player', WNG_PLAYER_URL . 'assets/wng-player.js', ['plyr'], WNG_PLAYER_VERSION, true);
    wp_localize_script('wng-player', 'MitroPlayerL10n', [
        'tools'            => __('Accessibility tools', 'mitro-player'),
        'transcript'       => __('Transcript', 'mitro-player'),
        'chapters'         => __('Chapters', 'mitro-player'),
        'audioDescription' => __('Audio description', 'mitro-player'),
        'describedVersion' => __('Described version', 'mitro-player'),
        'standardVersion'  => __('Standard version', 'mitro-player'),
        'loadingTranscript' => __('Loading the transcript...', 'mitro-player'),
        'transcriptFailed' => __('The transcript could not be loaded.', 'mitro-player'),
        'chaptersFailed'   => __('The chapter list could not be loaded.', 'mitro-player'),
        'follow'           => __('Follow the playing media', 'mitro-player'),
        'close'            => __('Close', 'mitro-player'),
        'closeFloating'    => __('Close the floating player', 'mitro-player'),
        'endOfMedia'       => __('End of the media', 'mitro-player'),
        'watchAgain'       => __('Watch again', 'mitro-player'),
        'readMore'         => __('Read more', 'mitro-player'),
    ]);
});

/* ---------- Shortcode ---------- */

function wng_player_render($atts) {
    $a = shortcode_atts([
        'youtube'  => '', 'vimeo' => '', 'src' => '', 'audio' => '',
        'poster'   => '', 'captions' => '', 'chapters' => '',
        'transcript' => '', 'descriptions' => '', 'described' => '',
        'playlist' => '', 'facade' => 'yes', 'ratio' => '', 'title' => '',
        'preset' => '', 'accent' => '', 'start' => '', 'resume' => '',
        'sticky' => '', 'preview' => '',
        'endcard_text' => '', 'endcard_url' => '', 'endcard_label' => '',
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

    // Presets: a named look saved in Settings. A shortcode attribute always
    // wins over the preset, and the preset wins over the site defaults.
    $preset_accent = '';
    $preset_ratio  = '';
    if ($a['preset'] !== '') {
        foreach ((array) get_option('wng_player_presets', []) as $p) {
            if (is_array($p) && isset($p['name']) && strcasecmp($p['name'], $a['preset']) === 0 && $p['name'] !== '') {
                $preset_accent = isset($p['accent']) ? $p['accent'] : '';
                $preset_ratio  = isset($p['ratio']) ? $p['ratio'] : '';
                break;
            }
        }
    }

    $accent = sanitize_hex_color($a['accent']);
    if (!$accent) { $accent = $preset_accent !== '' ? $preset_accent : get_option('wng_player_accent', '#b5352a'); }
    $ratio  = $a['ratio'] !== '' ? $a['ratio'] : ($preset_ratio !== '' ? $preset_ratio : get_option('wng_player_ratio', '16:9'));
    $resume = $a['resume'] !== '' ? $a['resume'] : (get_option('wng_player_resume', '0') === '1' ? 'yes' : 'no');
    $uid    = 'wngp-' . wp_unique_id();
    $style  = '--plyr-color-main:' . esc_attr($accent) . ';--wng-accent:' . esc_attr($accent) . ';';
    $ratio_attr = esc_attr(str_replace(':', '/', $ratio));

    $data = '';
    if ($a['transcript'] !== '')   { $data .= ' data-transcript="' . esc_url($a['transcript']) . '"'; }
    if ($a['descriptions'] !== '') { $data .= ' data-descriptions="' . esc_url($a['descriptions']) . '"'; }
    if ($a['described'] !== '')    { $data .= ' data-described="' . esc_url($a['described']) . '"'; }
    if ($a['captions'] !== '')     { $data .= ' data-captions-file="' . esc_url($a['captions']) . '"'; }
    if ($a['chapters'] !== '')     { $data .= ' data-chapters-file="' . esc_url($a['chapters']) . '"'; }
    if ($a['start'] !== '' && is_numeric($a['start']) && floatval($a['start']) > 0) { $data .= ' data-start="' . esc_attr($a['start']) . '"'; }
    $data .= ' data-resume="' . ($resume === 'yes' ? 'yes' : 'no') . '"';
    if ($a['sticky'] === 'yes')    { $data .= ' data-sticky="yes"'; }
    if ($a['preview'] === 'yes')   { $data .= ' data-preview="yes"'; }
    if ($a['endcard_text'] !== '') {
        $data .= ' data-endcard-text="' . esc_attr($a['endcard_text']) . '"';
        if ($a['endcard_url'] !== '')   { $data .= ' data-endcard-url="' . esc_url($a['endcard_url']) . '"'; }
        if ($a['endcard_label'] !== '') { $data .= ' data-endcard-label="' . esc_attr($a['endcard_label']) . '"'; }
    }

    $out = '<div class="wng-player" id="' . esc_attr($uid) . '" style="' . $style . '" data-ratio="' . $ratio_attr . '"' . $data . '">';

    if ($a['audio'] !== '') {
        $out .= '<audio class="wng-media" controls preload="metadata">';
        $out .= '<source src="' . esc_url($a['audio']) . '" type="audio/mpeg" />';
        if ($a['captions'] !== '') {
            $out .= '<track kind="captions" label="' . esc_attr__('English', 'mitro-player') . '" srclang="en" src="' . esc_url($a['captions']) . '" />';
        }
        if ($a['descriptions'] !== '') {
            $out .= '<track kind="descriptions" label="' . esc_attr__('Audio description', 'mitro-player') . '" srclang="en" src="' . esc_url($a['descriptions']) . '" />';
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
            $out .= '<button type="button" class="wng-facade" data-provider="youtube" data-id="' . esc_attr($first_id) . '" aria-label="' . esc_attr__('Play video', 'mitro-player') . '">';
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
                $out .= '<button type="button" class="wng-playlist-item' . ($i === 0 ? ' is-active' : '') . '" data-provider="' . esc_attr($provider) . '" data-id="' . esc_attr($pid) . '">' . esc_html(sprintf(__('Part %d', 'mitro-player'), $i + 1)) . '</button>';
            }
            $out .= '</div>';
        }
    } elseif ($a['src'] !== '') {
        $out .= '<video class="wng-media" controls playsinline preload="metadata"' . ($a['poster'] !== '' ? ' poster="' . esc_url($a['poster']) . '"' : '') . '>';
        $out .= '<source src="' . esc_url($a['src']) . '" type="video/mp4" />';
        if ($a['captions'] !== '') {
            $out .= '<track kind="captions" label="' . esc_attr__('English', 'mitro-player') . '" srclang="en" src="' . esc_url($a['captions']) . '" default />';
        }
        if ($a['chapters'] !== '') {
            $out .= '<track kind="chapters" label="' . esc_attr__('Chapters', 'mitro-player') . '" srclang="en" src="' . esc_url($a['chapters']) . '" />';
        }
        if ($a['descriptions'] !== '') {
            $out .= '<track kind="descriptions" label="' . esc_attr__('Audio description', 'mitro-player') . '" srclang="en" src="' . esc_url($a['descriptions']) . '" />';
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
