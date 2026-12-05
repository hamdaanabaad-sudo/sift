#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/.."
export PATH="$PATH:$HOME/.local/bin"

usage() {
  printf '%s\n' 'Usage: bash scripts/github-sync.sh [--repo NAME] [--private] [--check]' \
    'Default: publish main to a public sift repository in your GitHub account.' \
    'Sign in only through GitHub. Never pass a token to this script.'
}
stop() { printf '%s\n' "$1" >&2; exit 1; }

name=sift
visibility=public
check_only=false
while (($#)); do
  case "$1" in
    --repo) [[ $# -ge 2 ]] || stop 'Missing repository name.'; name=$2; shift 2 ;;
    --private) visibility=private; shift ;;
    --check) check_only=true; shift ;;
    -h|--help) usage; exit 0 ;;
    *) usage >&2; exit 2 ;;
  esac
done
[[ $name =~ ^[A-Za-z0-9][A-Za-z0-9._-]{0,99}$ ]] || stop 'Use a repository name, not a URL or credential.'
[[ ! $name =~ ^(gh[pours]_|github_pat_|sk-) ]] || stop 'Do not supply credentials as arguments.'

# Project exports may omit .git. Snapshot only the application files in that case.
if ! git rev-parse --git-dir >/dev/null 2>&1; then git init -q -b main; fi
[[ $(git rev-parse --show-toplevel) == "$(pwd -P)" ]] || stop 'Run from the Sift repository, not a parent repository.'
[[ $(git symbolic-ref --short -q HEAD) == main ]] || stop 'Switch to main before publishing.'
if ! git rev-parse --verify HEAD >/dev/null 2>&1; then
  git add -- .gitignore .env.example .env.development README.md LICENSE package.json package-lock.json \
    index.html vite.config.ts tsconfig.json src server scripts
fi

secrets='(github_pat_[A-Za-z0-9_]{20,}|gh[pours]_[A-Za-z0-9]{20,}|sk-[A-Za-z0-9_-]{20,}|AIzaSy[A-Za-z0-9_-]{30,}|-----BEGIN ([A-Z0-9]+ )?PRIVATE KEY-----)'
check_content() {
  local result=0
  git grep -qIE -e "$secrets" "$@" -- . || result=$?
  case $result in
    0) stop 'Possible credential in the release. Nothing was published. Review the source locally.' ;;
    1) ;;
    *) stop 'The release scan failed. Nothing was published.' ;;
  esac
  result=0
  git grep -qIE -e '^[[:space:]]*(export[[:space:]]+)?[A-Za-z0-9_]*(KEY|TOKEN|SECRET|PASSWORD)[[:space:]]*=[[:space:]]*[^[:space:]#]' \
    "$@" -- .env.example .env.development || result=$?
  [[ $result == 1 ]] || stop 'Review credential assignments in the tracked environment templates.'
}
check_names() {
  local file
  while IFS= read -r -d '' file; do
    case "$file" in
      .env.example|.env.development) ;;
      .env|.env.*|*/.env|*/.env.*|*.key|*.pem|*.p12|.npmrc|*/.npmrc|node_modules/*|dist/*)
        stop 'A private or generated file is tracked. Nothing was published.' ;;
    esac
  done
}
git ls-files -z | check_names
check_content --cached
if ! git rev-parse --verify HEAD >/dev/null 2>&1; then
  git -c user.name='Sift workspace' -c user.email='sift@localhost.invalid' \
    commit -qm 'Prepare Sift learning companion for publication'
fi
[[ -z $(git status --porcelain) ]] || stop 'Uncommitted files remain. Review and commit the intended files before syncing.'
while IFS= read -r revision; do
  git ls-tree -rz --name-only "$revision" | check_names
  check_content "$revision"
done < <(git rev-list main)
printf 'Release checked: main at %s.\n' "$(git rev-parse --short HEAD)"
if $check_only; then exit 0; fi

command -v gh >/dev/null || stop 'Install the official GitHub CLI (https://cli.github.com), then run this command again.'
export GH_HOST=github.com
if ! gh auth status --hostname github.com >/dev/null 2>&1; then
  printf 'Authorize GitHub CLI to publish %s (%s) in your account.\n' "$name" "$visibility"
  gh auth login --hostname github.com --git-protocol https --web
fi
owner=$(gh api --hostname github.com user --jq .login)
[[ $owner =~ ^[A-Za-z0-9][A-Za-z0-9-]*$ ]] || stop 'Could not confirm the authenticated GitHub account.'
repo="$owner/$name"
url="https://github.com/$repo.git"
git_gh=(git -c credential.helper= -c 'credential.https://github.com.helper=!gh auth git-credential')

if git remote get-url origin >/dev/null 2>&1; then
  [[ $(git remote get-url --all origin) == "$url" && $(git remote get-url --push --all origin) == "$url" ]] || \
    stop 'Existing origin differs from the requested repository. It has not been changed.'
else
  if gh repo view "$repo" --json name >/dev/null 2>&1; then
    refs=$("${git_gh[@]}" ls-remote "$url")
    [[ -z $refs ]] || stop 'That repository already contains work. Choose a new name with --repo NAME.'
  else
    gh repo create "$repo" "--$visibility" --description 'A Socratic learning companion for Binary Search'
  fi
  git remote add origin "$url"
fi

"${git_gh[@]}" push --set-upstream origin main:refs/heads/main
remote_head=$("${git_gh[@]}" ls-remote --exit-code origin refs/heads/main | cut -f1)
[[ $remote_head == "$(git rev-parse main)" ]] || stop 'Remote commit verification failed.'
printf 'Published and verified: https://github.com/%s\n' "$repo"