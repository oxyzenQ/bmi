<!--
  SPDX-FileCopyrightText: 2025-2026 rezky_nightky (oxyzenQ)
  SPDX-License-Identifier: AGPL-3.0-only OR Commercial
-->

# local tools

Local tooling notes for the repo's own assets — the commands the owner
runs by hand when an asset changes, written down so the next asset pass
does not re-derive them.

## rounded corners for the PWA logo derivatives

The master logo ships 1254x1254 at
[`assets/bmi-original-logo-2026.png`](bmi-original-logo-2026.png);
the manifest and `src/app.html` render the derivatives at 128-1024. Cut
the rounded alpha mask once at the master size (68 px corner radius, the
same recipe as the sibling zelynic notes) and resize afterwards, so every
derivative shares one rounded master. The plate has shipped pre-rounded
since the z pick landed (night-z-pick): re-running the cut on the
committed master is idempotent — `-alpha off` makes CopyOpacity replace
the alpha channel, so the output bytes come out stable.

```sh
magick assets/bmi-original-logo-2026.png \
        \( -size 1254x1254 xc:none -fill white -draw 'roundrectangle 0,0 1253,1253 68,68' \) \
        -alpha off -compose CopyOpacity -composite /tmp/bmi-stellar-round-1254.png

for size in 128 180 192 216 256 512 1024; do
        magick /tmp/bmi-stellar-round-1254.png -filter Lanczos \
                -resize "${size}x${size}" -strip \
                "static/assets/bmi-logo-masters-${size}.png"
done
```

The corners come out fully transparent — probe one to confirm the mask
bit before shipping:

```sh
magick static/assets/bmi-logo-masters-512.png -format '%[pixel:p{0,0}]' info:
# srgba(0,0,0,0)
```

## maskable icon (static/assets/bmi-logo-masters-512-maskable.png)

A maskable icon is cropped to a circle by the launcher, so the emblem
must sit inside the PWA safe zone: scale the master to 368 px (72% of
the 512 tile, inside the d = 0.8 circular safe area), center it on a
canvas filled with the master's own background color — sampled just
outside the 68 px corner cut at `p{127,2}`, because `p{2,2}` on the
pre-rounded plate is transparent alpha — and keep the result fully
opaque and square-cornered: rounded alpha has no business in the tile
itself (the emblem's rounded corners composite over the background, so
the alpha channel stays at 255 everywhere):

```sh
bg=$(magick assets/bmi-original-logo-2026.png -format '%[pixel:p{127,2}]' info:)
magick -size 512x512 xc:"$bg" \
        \( assets/bmi-original-logo-2026.png -filter Lanczos -resize 368x368 \) \
        -gravity center -composite -strip -depth 8 \
        static/assets/bmi-logo-masters-512-maskable.png
```

The `-depth 8` matters: the Q16-HDRI build writes 16-bit PNGs by default
when a `xc:` canvas leads the command, and the tile nearly triples in
size for zero visual gain.

## wallpaper WebP conversion (static/images/)

The wallpaper arts ship as WebP, never PNG — at wallpaper dimensions a
PNG costs an order of magnitude more bytes (the 2026 cosmic plate was a
10.6 MB PNG; the same frame is 234 KB as WebP). Resize to a 1920-wide
cover crop first, then encode with the encoder effort maxed:

```sh
magick upload/oxyzenQ-lite.png -filter Lanczos -resize '1920x1080^' \
        -gravity center -extent 1920x1080 \
        -quality 80 -define webp:method=6 -strip \
        static/images/oxyzenq-lite.webp
```

`-quality 80` keeps cosmic gradients band-free; `-define webp:method=6`
trades encode time for bytes and belongs in every asset encode. The
wallpaper set lives in `static/images/`, which is inside the BLAKE3
signature scope (`assets/`, `static/assets/`, `static/images/`) — the
digest refresh policy below applies to it.

## after any asset change

Every image under `assets/`, `static/assets/`, and `static/images/`
carries a recorded BLAKE3 digest — see
[signature-assets.md](signature-assets.md). Refresh the matching row and
the matching `signature.b3sum` line in the same commit that replaces the
bytes:

```sh
b3sum assets/*.png static/assets/*.png static/images/*.webp | sort -k2
```

<!-- BMI-DISCLAIMER -->
<!--
  Documentation Disclaimer — read before relying on any data point.

  This document may contain stale data, hardcoded counts, or outdated
  file paths and symbol names. Maintainers update source code but may
  forget to sync every doc — perfect sync across every .md file is a
  known maintenance burden with diminishing returns.

  Source code (`src/**/*.ts`, `src/**/*.svelte`) is the single source
  of truth. Always cross-check against the actual source files before
  relying on any specific number (test count, record bound, key
  length), file path, function name, or config key.

  If you find a discrepancy, please open a PR — the doc is wrong, not
  the source.
-->
