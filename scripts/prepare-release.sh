#!/usr/bin/env bash
set -euo pipefail
# Validate before using any part of the ref in filenames or step outputs.
part='(0|[1-9][0-9]*)'
[[ $GITHUB_REF =~ ^refs/tags/v$part\.$part\.$part$ ]] || { echo 'Expected vX.Y.Z'; exit 1; }
version=${GITHUB_REF#refs/tags/v}
object=$(git rev-parse --verify "$GITHUB_REF")
[[ $(git cat-file -t "$object") == tag ]] || { echo 'Use an annotated tag'; exit 1; }
commit=$(git rev-parse "$object^{commit}")
[[ $(git rev-parse HEAD) == "$commit" ]]
for sha in "$GITHUB_SHA" "$TAG_PUSH_AFTER"; do
  [[ $sha == "$commit" || $sha == "$object" ]] || { echo 'Tag changed'; exit 1; }
done
git for-each-ref --format='%(contents:subject)%0a%0a%(contents:body)' "$GITHUB_REF" > "$RUNNER_TEMP/notes.md"
grep -q '[^[:space:]]' "$RUNNER_TEMP/notes.md" || { echo 'Include release notes'; exit 1; }
npm version "$version" --ignore-scripts --allow-same-version --no-git-tag-version
printf 'version=%s\nobject=%s\n' "$version" "$object" >> "$GITHUB_OUTPUT"
