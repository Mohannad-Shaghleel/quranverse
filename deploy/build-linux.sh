#!/usr/bin/env bash
set -euo pipefail
export NEXT_TELEMETRY_DISABLED=1
test "$(uname -s)" = Linux
test "$(. /etc/os-release; echo "$ID:$VERSION_ID")" = ubuntu:24.04
test "$(node -p 'process.versions.node.split(".")[0]')" = 24
test "$(corepack pnpm --version)" = 11.25.0
corepack pnpm install --frozen-lockfile
corepack pnpm check
node --test tests/reader-route.test.ts tests/i18n.test.ts tests/juz-exploration.test.ts tests/juz-registry.test.ts tests/surah-world-registry.test.ts tests/station-navigation.test.ts tests/world-geometry.test.ts tests/juz-art-environments.test.ts tests/progress.test.ts tests/kofi-production.test.ts tests/metadata.test.ts tests/seo.test.ts scripts/ci/snapshot.test.mjs
node scripts/ci/verify-corpus.mjs
node scripts/build-production-release.mjs
node scripts/smoke-production-release.mjs
