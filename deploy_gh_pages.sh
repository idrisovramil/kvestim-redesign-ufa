#!/usr/bin/env bash
set -euo pipefail

REPO_NAME="${1:-kvestim-redesign-ufa}"
SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"

if ! command -v git >/dev/null 2>&1; then
  echo "Error: git is not installed." >&2
  exit 1
fi

if ! command -v gh >/dev/null 2>&1 || ! gh auth status >/dev/null 2>&1; then
  echo "Error: gh CLI is not installed or not authenticated. Run 'gh auth login'." >&2
  exit 1
fi

GH_USER="$(gh api user -q '.login')"
cd "$SCRIPT_DIR"

if [ ! -d ".git" ]; then
  git init -b main
fi

touch .nojekyll
git add .
git commit -m "Initial zero-slop redesign for Kvestim (Ufa)" || true

if ! gh repo view "$GH_USER/$REPO_NAME" >/dev/null 2>&1; then
  gh repo create "$REPO_NAME" --public --source=. --remote=origin --push
else
  git remote add origin "https://github.com/$GH_USER/$REPO_NAME.git" 2>/dev/null || true
  git push -u origin main
fi

gh api -X POST "repos/$GH_USER/$REPO_NAME/pages" \
  -f "source[branch]=main" -f "source[path]=/" >/dev/null 2>&1 || true

echo "Published URL: https://${GH_USER}.github.io/${REPO_NAME}/"
echo "Owner preview URL: https://${GH_USER}.github.io/${REPO_NAME}/?demo=1"
