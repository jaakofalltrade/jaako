#!/usr/bin/env bash
# Deploys what `vercel build` just produced, carrying the app's configuration with it.
#
#     bash .github/scripts/deploy.sh          # a preview deployment
#     bash .github/scripts/deploy.sh --prod   # production
#
# THE CONFIGURATION LIVES IN GITHUB, NOT IN THE VERCEL PROJECT. Each value arrives here
# as an environment variable, set by the calling job from its GitHub environment's
# secrets and variables, and leaves as an `--env` flag, which Vercel attaches to this one
# deployment as a runtime variable. Nothing is stored on the Vercel project, so there is
# one place to change a value, and every deployment carries the configuration it shipped
# with: promoting or rolling back to an old one brings its configuration back too.
#
# THE FLIP SIDE IS VERCEL'S OWN REDEPLOY BUTTON. It rebuilds without these flags and
# would ship a site with every panel offline. Redeploy by re-running the workflow.
#
# Invoked as `bash deploy.sh` rather than `./deploy.sh` so it needs no executable bit,
# which a file committed from Windows does not get.

set -euo pipefail

# Every variable the app reads at runtime. Keep in step with .env.example and with the
# `env:` blocks of the workflows that call this. CHECK_ORIGIN is deliberately absent:
# only two local diagnostic scripts read it.
NAMES=(
  ENV
  SPOTIFY_PLAYLIST_ID
  SPOTIFY_CLIENT_ID
  SPOTIFY_CLIENT_SECRET
  SPOTIFY_REFRESH_TOKEN
  SPOTIFY_WRITE_REFRESH_TOKEN
  DATABASE_URL
  RESEND_API_KEY
  LASTFM_API_KEY
)

args=()
for name in "${NAMES[@]}"; do
  value="${!name:-}"
  if [[ -n "$value" ]]; then
    args+=(--env "$name=$value")
  elif [[ "$name" != "SPOTIFY_PLAYLIST_ID" ]]; then
    # Not a failure: every feature degrades on a missing value, by design. But a degraded
    # deploy looks exactly like a healthy one from here, so say so on the run.
    # SPOTIFY_PLAYLIST_ID is exempt because unset is its normal state in production: it
    # falls back to the constant in src/constants/suggest.ts.
    echo "::warning::$name is not set, so the feature that reads it ships degraded."
  fi
done

# pipefail above is what makes a rejected deploy fail here rather than pass with an empty
# URL, since the exit status of a pipeline would otherwise be `tail`'s.
url="$(vercel deploy --prebuilt "$@" --token="$VERCEL_TOKEN" "${args[@]}" | tail -n 1)"

if [[ -z "$url" ]]; then
  echo "::error::vercel deploy exited cleanly but printed no URL."
  exit 1
fi

echo "url=$url" >> "$GITHUB_OUTPUT"
echo "Deployed \`${GITHUB_SHA:0:7}\` to $url" >> "$GITHUB_STEP_SUMMARY"
