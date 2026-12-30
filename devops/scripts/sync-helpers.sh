#!/usr/bin/env bash
#
# Vendor the shared helper library into every chart with `helm dependency build`.
#
# charts/_shared is a Helm library chart (Chart.yaml: type: library, name
# okd-common, helpers in templates/_helpers.tpl). Every chart that renders
# templates of its own declares it as a dependency:
#
#   dependencies:
#     - name: okd-common
#       version: 0.1.0
#       repository: file://../../_shared
#
# and this script runs `helm dependency build` for each of them, which writes the
# artifact Helm then loads:
#
#   charts/<domain>/<chart>/charts/okd-common-0.1.0.tgz
#   charts/<domain>/<chart>/Chart.lock
#
# Same shape as the pinned upstream wrapper (route-tls), which carries a vendored
# .tgz plus Chart.lock for the same reason. It is an offline
# build -- the dependency is a sibling directory, nothing is downloaded -- and it
# is what makes `helm template charts/... -n <ns>` work on a bare checkout.
#
# Helm resolves that `file://` path relative to the chart directory, so it only
# works for a chart sitting at charts/<domain>/<chart>, which is every chart here
# except charts/_skeleton -- the scaffold sits one level shallower and declares
# `file://../_shared` instead, which is why this script rewrites the path per
# chart rather than assuming one. The wrapper (route-tls) renders no templates of
# its own, needs no helpers, and is skipped.
#
# After editing charts/_shared, re-run this. Never edit a vendored .tgz.
#
# Usage:
#   ./scripts/sync-helpers.sh          # rebuild every vendored dependency
#   ./scripts/sync-helpers.sh --check  # exit 1 if a vendored dependency is stale
#
set -euo pipefail

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
LIB_DIR="$ROOT/charts/_shared"
LIB_NAME="okd-common"

CHECK=0
[ "${1:-}" = "--check" ] && CHECK=1

[ -f "$LIB_DIR/Chart.yaml" ] || { echo "missing $LIB_DIR/Chart.yaml" >&2; exit 1; }
grep -q '^type:[[:space:]]*library' "$LIB_DIR/Chart.yaml" ||
  { echo "$LIB_DIR/Chart.yaml is not a library chart" >&2; exit 1; }
LIB_VERSION="$(sed -n 's/^version:[[:space:]]*//p' "$LIB_DIR/Chart.yaml" | head -1)"

drift=0
note() {
  if [ "$CHECK" = 1 ]; then
    echo "out of date: $*" >&2
    drift=1
  else
    echo "wired $*"
  fi
}

# False when the vendored .tgz is missing, carries a stale version, or its
# helper payload no longer matches charts/_shared.
#
# The template body is compared, not the archive bytes: Helm's .tgz is not
# byte-reproducible across directories. Chart.yaml inside the archive is not
# compared at all -- `helm package` re-serialises it (comments dropped, long
# description re-wrapped), so a textual diff there is always a false positive;
# a version bump is caught by the file name instead.
dependency_is_current() {
  local chart="$1" tgz
  tgz="$chart/charts/$LIB_NAME-$LIB_VERSION.tgz"
  [ -f "$tgz" ] || return 1
  # An older okd-common-<version>.tgz left behind is drift too.
  local stale
  stale="$(echo "$chart"/charts/"$LIB_NAME"-*.tgz)"
  [ "$stale" = "$tgz" ] || return 1
  tar xzOf "$tgz" "$LIB_NAME/templates/_helpers.tpl" 2>/dev/null |
    cmp -s - "$LIB_DIR/templates/_helpers.tpl" || return 1
  return 0
}

# Every chart sits exactly two levels under charts/ -- the depth filter also
# keeps charts/_shared itself and vendored subcharts out of the loop.
while IFS= read -r chart_yaml; do
  chart="$(dirname "$chart_yaml")"
  rel="${chart#"$ROOT"/}"

  # A chart with no templates/ of its own includes no helpers to break.
  [ -d "$chart/templates" ] || continue

  # 1. Leftovers from earlier wiring. `helm dependency build` leaves a
  #    charts/<name>/ directory in place next to the .tgz it writes, so drop it
  #    instead of letting two versions coexist.
  if [ -e "$chart/templates/_helpers.tpl" ]; then
    note "$rel: drop templates/_helpers.tpl (helpers live in charts/_shared)"
    [ "$CHECK" = 1 ] || rm -f "$chart/templates/_helpers.tpl"
  fi
  if [ -d "$chart/charts/$LIB_NAME" ] || [ -L "$chart/charts/$LIB_NAME" ]; then
    note "$rel: drop charts/$LIB_NAME/ (the vendored dependency is a .tgz)"
    [ "$CHECK" = 1 ] || rm -rf "$chart/charts/$LIB_NAME"
  fi

  # 2. The dependency declaration, edited textually so the comments in
  #    Chart.yaml survive.
  # charts/_skeleton is one level shallower than a real chart, so its file://
  # repository needs one `../` less. Everything else about the wiring is the same.
  case "$rel" in
    charts/_skeleton) DEP_PATH="file://../_shared" ;;
    *)                DEP_PATH="file://../../_shared" ;;
  esac

  state="$(python3 - "$chart_yaml" "$LIB_NAME" "$LIB_VERSION" "$CHECK" "$DEP_PATH" <<'PY'
import re
import sys

path, name, version = sys.argv[1], sys.argv[2], sys.argv[3]
check = sys.argv[4] == "1"
dep_path = sys.argv[5]
with open(path) as fh:
    text = fh.read()

if re.search(r"^[ \t]*-[ \t]*name:[ \t]*%s[ \t]*$" % re.escape(name), text, re.M):
    print("ok")
    sys.exit(0)

entry = (
    "  # Shared template helpers: charts/_shared, a Helm library chart.\n"
    "  # `scripts/sync-helpers.sh` runs `helm dependency build` for it, offline --\n"
    "  # the artifact lands in charts/%s-<version>.tgz. Do not edit that .tgz.\n"
    "  - name: %s\n"
    "    version: %s\n"
    "    repository: %s\n" % (name, name, version, dep_path)
)

if re.search(r"^dependencies:[ \t]*\[\][ \t]*$", text, re.M):
    out = re.sub(r"^dependencies:[ \t]*\[\][ \t]*$", "dependencies:\n" + entry.rstrip("\n"),
                 text, count=1, flags=re.M)
elif re.search(r"^dependencies:", text, re.M):
    out = re.sub(r"^dependencies:[^\n]*\n", lambda m: m.group(0) + entry, text, count=1, flags=re.M)
else:
    out = text.rstrip("\n") + "\n\ndependencies:\n" + entry

if check:
    print("out of date")
else:
    with open(path, "w") as fh:
        fh.write(out)
    print("declared")
PY
)"
  case "$state" in
    ok) ;;
    "out of date") note "$rel: Chart.yaml lacks the $LIB_NAME dependency" ;;
    declared) note "$rel: declared $LIB_NAME in Chart.yaml" ;;
    *) echo "error: $rel: unexpected state: $state" >&2; drift=1 ;;
  esac

  # 3. The artifact itself.
  if [ "$CHECK" = 1 ]; then
    dependency_is_current "$chart" ||
      note "$rel: charts/$LIB_NAME-$LIB_VERSION.tgz is missing or stale"
  elif ! dependency_is_current "$chart"; then
    helm dependency build "$chart" >/dev/null
    note "$rel: helm dependency build -> charts/$LIB_NAME-$LIB_VERSION.tgz"
  fi
done < <({ find "$ROOT/charts" -mindepth 3 -maxdepth 3 -name Chart.yaml
           echo "$ROOT/charts/_skeleton/Chart.yaml"; } | sort)

if [ "$CHECK" = 1 ]; then
  [ "$drift" = 0 ] || { echo "run ./scripts/sync-helpers.sh" >&2; exit 1; }
else
  echo "done"
fi
