#!/usr/bin/env bash
# Prettier check limited to the files changed since a base ref.
# Usage: prettier-changed.sh [base-ref]   (default: origin/develop)
# Used by CI (ci.yml) and by commands.formatCheck. Generated content
# (seo/, docs/, odd/, openspec/, .claude/) is out of scope; files Prettier does not
# support or .prettierignore lists are skipped.
set -euo pipefail
base="${1:-origin/develop}"
files=()
while IFS= read -r f; do
  files+=("$f")
done < <(git diff --name-only --diff-filter=ACMR "$base...HEAD" -- . ':!seo' ':!docs' ':!odd' ':!openspec' ':!.claude')
if [ "${#files[@]}" -eq 0 ]; then
  echo "No changed files to check."
  exit 0
fi
pnpm exec prettier --check --ignore-unknown "${files[@]}"
