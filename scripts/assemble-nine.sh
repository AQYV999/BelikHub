#!/usr/bin/env bash
# Assemble the static site served at https://deploytovercel-nine.vercel.app into $1 (default: ./.nine-dist):
#   /      landing (landing/index.html, 404.html, robots.txt, assets, optimised images)
#   /board design board page (React and htm are vendored in board/vendor, no CDN)
#   /app   web app (run `node scripts/sync-mobile-web.mjs` first so app/ is current)
# Then deploy with: cd <dir> && vercel link --project deploy_to_vercel && vercel deploy --prod
#
# What differs from the root deployment (belikhubweb), on purpose:
#   - no serverless functions, no install/build step
#   - a CSP with only the origins this static site really loads (no Firebase, maps or CDN hosts)
#   - landing CSS/JS get a content hash in the URL (?v=...), so the one-year immutable cache can never serve a stale file
#   - /app/_expo and /board/vendor are cached for a year (their file names already carry the version)
#   - unknown paths return the real 404.html instead of the landing page with status 200
#   - the translation check (scripts/i18n-check.cjs) runs first
set -euo pipefail
node scripts/i18n-check.cjs   # every key in index.html needs an Indonesian string; stops here if not
OUT="${1:-.nine-dist}"
rm -rf "$OUT" && mkdir -p "$OUT/images"
cp -r landing/index.html landing/404.html landing/robots.txt landing/assets landing/board "$OUT"/
cp landing/images/*.webp "$OUT/images/" 2>/dev/null || true   # landing/images/src (the JPEG originals) is not deployed
cp -r landing/images/app "$OUT/images/app"   # real prototype screens used in #platform
[ -d landing/videos ] && mkdir -p "$OUT/videos" && cp landing/videos/* "$OUT/videos/" || true
cp -r app "$OUT"/app
cp share.jpg "$OUT"/ 2>/dev/null || true
python3 - "$OUT" <<'PY'
import hashlib, json, os, re, sys

out = sys.argv[1]

# 1. content-hash the landing's own CSS/JS so a changed file always has a new URL
def version_assets(html_name):
    path = os.path.join(out, html_name)
    html = open(path, encoding='utf-8').read()
    def stamp(m):
        file = os.path.join(out, m.group(2).lstrip('/'))
        digest = hashlib.sha1(open(file, 'rb').read()).hexdigest()[:10]
        return f'{m.group(1)}="{m.group(2)}?v={digest}"'
    html = re.sub(r'(href|src)="(/assets/[A-Za-z0-9._-]+\.(?:css|js))"', stamp, html)
    open(path, 'w', encoding='utf-8').write(html)

for name in ('index.html', '404.html'):
    version_assets(name)

# 2. every local reference in the pages must exist in the folder
missing = []
for name in ('index.html', '404.html', 'board/index.html'):
    html = open(os.path.join(out, name), encoding='utf-8').read()
    for ref in re.findall(r'(?:src|href|poster)="(/[^"#?]*)', html):
        if ref in ('/', '/app'):
            continue
        if not os.path.exists(os.path.join(out, ref.lstrip('/'))):
            missing.append(f'{name}: {ref}')
if missing:
    sys.exit('missing files referenced by the pages:\n  ' + '\n  '.join(missing))

# 3. vercel.json derived from the root one
v = json.load(open('vercel.json'))
v.pop('functions', None)
v.update(installCommand='echo skip', buildCommand='echo skip', framework=None, outputDirectory='.')

# keep the /app routes, drop the catch-all that served the landing for every unknown path
v['rewrites'] = [r for r in v['rewrites'] if r['source'] in ('/app', '/app/(.*)')]

CSP = (
    "default-src 'self'; "
    "script-src 'self'; "
    "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; "
    "font-src 'self' data: https://fonts.gstatic.com; "
    "img-src 'self' data: blob:; "
    "media-src 'self'; "
    "connect-src 'self'; "
    "object-src 'none'; frame-src 'none'; frame-ancestors 'none'; base-uri 'self'; form-action 'self'"
)
for rule in v['headers']:
    for h in rule['headers']:
        if h['key'] == 'Content-Security-Policy':
            h['value'] = CSP

for source in ('/app/_expo/(.*)', '/board/vendor/(.*)'):
    v['headers'].append({'source': source, 'headers': [
        {'key': 'Cache-Control', 'value': 'public, max-age=31536000, immutable'}]})

json.dump(v, open(os.path.join(out, 'vercel.json'), 'w'), indent=2)
PY
echo "assembled in $OUT"
