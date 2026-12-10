#!/usr/bin/env bash
# Builds the static site from the current checkout and publishes it to gh-pages.
#
#   scripts/build-and-deploy.sh <main|preview>
#
# Run from the checkout root with dependencies installed. Steps:
#   1. pnpm export:site                  -> site-dist/
#   2. stamp every html page with <meta name="sps-build" content="<git sha of HEAD>">
#      (the compare page reads it to tell whether the deployed site is up to date)
#   3. preview: add <meta name="robots" content="noindex"> to every html page
#      main:    copy cms/compare/index.html to site-dist/compare/index.html (noindex)
#               and the admin portal cms/admin/* (+ scripts/lib/pages-yml.mjs as pages-yml.js) to site-dist/admin/
#   4. scripts/deploy-gh-pages.sh <branch> site-dist
#
# DEPLOY_NO_PUSH / DEPLOY_REMOTE are passed through to deploy-gh-pages.sh.
set -euo pipefail

branch="${1:?usage: build-and-deploy.sh <main|preview>}"
case "$branch" in main | preview) ;; *) echo "build-and-deploy: branch must be main or preview, got '$branch'" >&2; exit 2 ;; esac

cd "$(dirname "$0")/.."
sha="$(git rev-parse HEAD)"

pnpm export:site

# Stamp the build. SPS_BUILD_SHA is substituted by perl from the environment.
SPS_BUILD_SHA="$sha" find site-dist -name '*.html' -exec perl -pi -e 's|<head>|<head><meta name="sps-build" content="$ENV{SPS_BUILD_SHA}">|' {} +
if [ -n "$(grep -rL "name=\"sps-build\" content=\"$sha\"" --include='*.html' site-dist)" ]; then
  echo "build-and-deploy: some html pages have no <head> to stamp:" >&2
  grep -rL "name=\"sps-build\" content=\"$sha\"" --include='*.html' site-dist >&2
  exit 1
fi

if [ "$branch" = "preview" ]; then
  find site-dist -name '*.html' -exec perl -pi -e 's|<head>|<head><meta name="robots" content="noindex">|' {} +
  if [ -n "$(grep -rL 'name="robots" content="noindex"' --include='*.html' site-dist)" ]; then
    echo "build-and-deploy: some preview pages lack the noindex tag:" >&2
    grep -rL 'name="robots" content="noindex"' --include='*.html' site-dist >&2
    exit 1
  fi
else
  # The compare page is its own file (already noindex), served at <site>/compare/.
  [ -f cms/compare/index.html ] || { echo "build-and-deploy: cms/compare/index.html missing" >&2; exit 1; }
  grep -q 'name="robots" content="noindex"' cms/compare/index.html || { echo "build-and-deploy: compare page lacks noindex" >&2; exit 1; }
  mkdir -p site-dist/compare
  cp cms/compare/index.html site-dist/compare/index.html

  # The admin portal (cms/admin) is plain files served at <site>/admin/. Its YAML reader is the same
  # scripts/lib/pages-yml.mjs the scripts use (one source), copied in as pages-yml.js; it must not import Node modules.
  admin_files="index.html styles.css app.js dom.js form.js github.js model.js picker.js"
  for f in $admin_files; do
    [ -f "cms/admin/$f" ] || { echo "build-and-deploy: cms/admin/$f missing" >&2; exit 1; }
  done
  grep -q 'name="robots" content="noindex"' cms/admin/index.html || { echo "build-and-deploy: admin page lacks noindex" >&2; exit 1; }
  if grep -Eq '^[[:space:]]*import[[:space:]]|require\(' scripts/lib/pages-yml.mjs; then
    echo "build-and-deploy: scripts/lib/pages-yml.mjs must not import anything (it also runs in the browser)" >&2; exit 1
  fi
  mkdir -p site-dist/admin
  for f in $admin_files; do cp "cms/admin/$f" "site-dist/admin/$f"; done
  cp scripts/lib/pages-yml.mjs site-dist/admin/pages-yml.js
  SPS_BUILD_SHA="$sha" perl -pi -e 's|<head>|<head><meta name="sps-build" content="$ENV{SPS_BUILD_SHA}">|' site-dist/admin/index.html
  grep -q "name=\"sps-build\" content=\"$sha\"" site-dist/admin/index.html || { echo "build-and-deploy: admin page was not stamped" >&2; exit 1; }
fi

scripts/deploy-gh-pages.sh "$branch" site-dist
