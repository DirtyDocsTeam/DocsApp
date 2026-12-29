#!/usr/bin/env bash
#
# helm-runner.sh -- pick one chart, look at what it would change, apply it if you say so.
#
# One release at a time, with the diff in front of you before anything touches the
# cluster. There is no bulk mode and no install order: a rebuild is this script,
# run once per chart, in whatever order the notes tell you matters.
#
# What a run does, in this order:
#
#   1. picks the chart with gum -- or takes --chart -- and then the namespace it
#      goes into. The default is the one the chart's `.helm-runner.yaml` declares,
#      so the picker never has to be right about it;
#   2. notices that the chart is already deployed. If it is deployed in a
#      *different* namespace, it says so and offers to manage that one instead
#      of quietly creating a second release of the same objects;
#   3. attaches secrets/<release>.yaml when it exists. When the chart expects
#      credentials (values-secrets.example.yaml) and the file is missing, it
#      offers to create it from the example and open $EDITOR --
#      because a missing file means no Secret is rendered at all, which fails
#      later as a pod that will not start;
#   4. runs `helm diff upgrade --take-ownership` and pages the result, then asks;
#   5. applies with `helm upgrade --install --take-ownership` and summarises.
#
# --take-ownership is not optional here. Every object on this cluster predates
# its chart, so Helm refuses to adopt them without it. It is also why the diff is
# computed with it: without the flag the diff errors out instead of telling you
# that the only change is who owns the object.
#
# --reset-values is always on: an upgrade starts from the chart's values.yaml,
# not from whatever the previous release happened to record. Without it, editing
# a default in values.yaml has no effect on an existing release -- Helm merges the
# old values on top -- which is a silent way to keep running a setting the chart
# no longer says.
#
# --force-conflicts is on by default, and it is a different thing: Helm applies
# server-side, and a field that some earlier `oc apply` claimed is still owned by
# "kubectl-client-side-apply", so the apply is refused with "Apply failed with N
# conflict". Every object in this tree predates its chart, so every one of them
# can hit that -- it is the same "it already exists" problem --take-ownership
# solves, one level down. Taking the field over never deletes or recreates
# anything (that is `--force`, which this script does not offer); what it can
# overwrite is content, and the diff is shown before the apply. Turn it off with
# --no-force-conflicts when the field belongs to something still running.
#
# --dry-run stops after the diff. --verbose shows every command it runs, what it
# resolved from where, and the releases Helm already knows about.
#
# Usage:
#   ./scripts/helm-runner.sh                            # pick a chart, then a namespace
#   ./scripts/helm-runner.sh --chart docsapp-preprod           # skip the picker
#   ./scripts/helm-runner.sh --chart docsapp-preprod -n docsapp-preprod --dry-run
#   ./scripts/helm-runner.sh --list                     # what there is, and where it runs
#   ./scripts/helm-runner.sh --chart docsapp-prod --yes          # no prompt (the diff still prints)
#   ./scripts/helm-runner.sh --chart docsapp-preprod -- --set pipelines.enabled=false
#   ./scripts/helm-runner.sh new                        # scaffold a chart from charts/_skeleton
#
# `new` is the other half of "everything by hand, nothing generated": it copies
# charts/_skeleton to charts/<domain>/<name>, substitutes the name, vendors the
# shared helpers and prints the next steps. It installs nothing.
#
# What this script knows about a chart it does not know by heart: every chart
# carries `.helm-runner.yaml` next to its Chart.yaml -- release name, namespace,
# one-line summary, and the notes worth reading before an apply. Adding a chart
# means adding that file, not editing this one. There is no bulk install and no
# order: one chart, one namespace, one diff at a time.
#
# Requires helm >= 3.17 (--take-ownership), oc, jq, yq (v4) and gum. The diff step needs
# the helm-diff plugin (`helm plugin install https://github.com/databus23/helm-diff`);
# without it the script falls back to diffing the release's live manifest against
# a fresh render, which cannot show ownership changes and reads as a before/after
# rather than a patch.
#
set -euo pipefail

REFACTOR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
cd "$REFACTOR"

TMP="$(mktemp -d)"
trap 'rm -rf "$TMP"' EXIT

# ---------------------------------------------------------------------------
# Options
# ---------------------------------------------------------------------------

VERBOSE=0
DRY_RUN=0
ASSUME_YES=0
NO_DIFF=0
NO_SECRETS=0
FORCE=0
FORCE_CONFLICTS=1      # default on; --no-force-conflicts turns it off
LIST_ONLY=0
CHART_ARG=""
NS_ARG=""
SECRETS_ARG=""
RELEASE_ARG=""
PASSTHRU=()
VALUES_FILE=""
RELEASE_CHOICE=""
NEW_CHART=0
NEW_DOMAIN=""
NEW_NAME=""
NEW_DESCRIPTION=""

usage() {
  cat <<'USAGE'
Pick one chart, look at the diff, apply it if you say so.

Usage:
  ./scripts/helm-runner.sh                        pick a release, then a namespace
  ./scripts/helm-runner.sh --chart api --release preprod
  ./scripts/helm-runner.sh --chart docsapp-api-preprod --dry-run
  ./scripts/helm-runner.sh --list                 what there is, and where it runs
  ./scripts/helm-runner.sh --chart api --release preprod -- --set replicas=2
  ./scripts/helm-runner.sh new                    scaffold a chart from charts/_skeleton

Options:
  -c, --chart <release|chart|path>  release name, chart name/dir, or chart path
  -r, --release <preprod|prod>      release choice from the chart's .helm-runner.yaml
                              (required when --chart names a chart with several releases)
  -n, --namespace <ns>        namespace to install into (skips the namespace picker)
      --secrets <file>        values file holding the real credentials
                              (default: secrets/<release>.yaml when it exists)
      --no-secrets            never attach a secrets file, even if one exists
      --no-diff               skip the diff and go straight to the prompt
  -d, --dry-run               show the diff, apply nothing
  -y, --yes                   no prompts at all (chart's default namespace, no confirm)
      --force                 proceed when there is nothing to apply (empty diff, or
                              a chart that renders no objects)
      --no-force-conflicts    keep a field that another server-side-apply manager
                              holds, and fail the apply instead. On by default --
                              see below; unlike --force it deletes and recreates
                              nothing
  -l, --list                  list the charts and exit
  -v, --verbose               show commands, resolved settings, releases, timings
  -h, --help                  this text
      --                      everything after this goes to `helm` unchanged

Creating a chart (no cluster access, nothing applied):
  ./scripts/helm-runner.sh new                       pick a domain, type a name
  ./scripts/helm-runner.sh new --domain projects --name my-app --description "..."
      --domain <dir>          charts/<dir> to put it in (projects in this repo)
      --name <chart>          chart name, also the release and the namespace
      --description <text>    one line for Chart.yaml

Secrets: secrets/<release>.yaml is gitignored and is the only place real
values live; see docs/secrets.md. If a chart expects credentials and that file is
missing, the script offers to create it from values-secrets.example.yaml.

Exit codes: 0 applied (or dry run), 1 error, 2 nothing to apply, 130 cancelled.
USAGE
}

while [ $# -gt 0 ]; do
  case "$1" in
    -c|--chart)      CHART_ARG="${2:-}"; shift 2 ;;
    -r|--release)    RELEASE_ARG="${2:-}"; shift 2 ;;
    -n|--namespace)  NS_ARG="${2:-}"; shift 2 ;;
    --secrets)       SECRETS_ARG="${2:-}"; shift 2 ;;
    --no-secrets)    NO_SECRETS=1; shift ;;
    --no-diff)       NO_DIFF=1; shift ;;
    -d|--dry-run)    DRY_RUN=1; shift ;;
    -y|--yes)        ASSUME_YES=1; shift ;;
    --force)         FORCE=1; shift ;;
    --force-conflicts) FORCE_CONFLICTS=1; shift ;;
    --no-force-conflicts) FORCE_CONFLICTS=0; shift ;;
    -l|--list)       LIST_ONLY=1; shift ;;
    -v|--verbose)    VERBOSE=1; shift ;;
    new)             NEW_CHART=1; shift ;;
    --domain)        NEW_DOMAIN="${2:-}"; shift 2 ;;
    --name)          NEW_NAME="${2:-}"; shift 2 ;;
    --description)   NEW_DESCRIPTION="${2:-}"; shift 2 ;;
    -h|--help)       usage; exit 0 ;;
    --)              shift; PASSTHRU=("$@"); break ;;
    *)               printf 'unknown argument: %s (use -- to pass flags to helm)\n' "$1" >&2
                     printf 'try --help\n' >&2; exit 1 ;;
  esac
done

# ---------------------------------------------------------------------------
# UI
#
# gum when there is a terminal to drive it, plain printf when there is not --
# --list and `--chart x --yes --dry-run` have to work from a pipe.
# ---------------------------------------------------------------------------

TTY=0
if [ -t 0 ] && [ -t 1 ]; then TTY=1; fi
USE_GUM=0
if [ "$TTY" = 1 ] && command -v gum >/dev/null 2>&1; then USE_GUM=1; fi

# Palette. Everything here is deliberately light (>= 114 on the 256-colour
# ramp) and nothing uses `--faint`: a terminal with a translucent background --
# Konsole with opacity, a transparent window -- blends dark foregrounds into
# whatever is behind it, and the dim styles disappear first. One place to change
# them, rather than a number per call.
COL_SAY=252     # body text
COL_NOTE=117    # a chart's own notes
COL_OK=114      # applied, or nothing to change
COL_WARN=222    # something to read before you continue
COL_ERR=210     # it failed
COL_DBG=247     # --verbose
COL_LABEL=247   # picker headers, prompts and placeholders
COL_BORDER=141  # the box around release/chart/namespace
# Inside a list row, one colour per column: release, domain, namespace, and the
# state (green = Helm runs it where the chart says, yellow = somewhere else,
# grey = not installed).
COL_NAME=117
COL_DOMAIN=141
COL_NS=250
COL_STATE_OK=114
COL_STATE_WARN=222
COL_STATE_NONE=245

# Escapes for those, empty when there is no terminal so a piped `--list` stays
# plain text. `gum filter` needs --no-strip-ansi for any of this to survive.
ESC="$(printf '\033')"
if [ "$USE_GUM" = 1 ]; then
  C_RESET="${ESC}[0m"
  C_NAME="${ESC}[1;38;5;${COL_NAME}m"
  C_DOMAIN="${ESC}[38;5;${COL_DOMAIN}m"
  C_NS="${ESC}[38;5;${COL_NS}m"
  C_STATE_OK="${ESC}[38;5;${COL_STATE_OK}m"
  C_STATE_WARN="${ESC}[38;5;${COL_STATE_WARN}m"
  C_STATE_NONE="${ESC}[38;5;${COL_STATE_NONE}m"
else
  C_RESET=""; C_NAME=""; C_DOMAIN=""; C_NS=""
  C_STATE_OK=""; C_STATE_WARN=""; C_STATE_NONE=""
fi

# A selection comes back with the row's escape sequences in it.
strip_ansi() { local e="$ESC"; sed -E "s/${e}\[[0-9;]*m//g"; }

if [ "$USE_GUM" = 1 ]; then
  say()  { gum style --foreground "$COL_SAY" "   $*"; }
  note() { gum style --foreground "$COL_NOTE" "   → $*"; }
  ok()   { gum style --foreground "$COL_OK" "   ✓ $*"; }
  warn() { gum style --foreground "$COL_WARN" "   ! $*" >&2; }
  err()  { gum style --foreground "$COL_ERR" "   ✗ $*" >&2; }
  dbg()  { [ "$VERBOSE" = 1 ] || return 0; gum style --foreground "$COL_DBG" "   · $*" >&2; }
else
  COL_SAY=0; COL_NOTE=0; COL_OK=0; COL_WARN=0; COL_ERR=0; COL_DBG=0; COL_LABEL=0; COL_BORDER=0;
  say()  { printf '   %s\n' "$*"; }
  note() { printf '   → %s\n' "$*"; }
  ok()   { printf '   ✓ %s\n' "$*"; }
  warn() { printf '   ! %s\n' "$*" >&2; }
  err()  { printf '   ✗ %s\n' "$*" >&2; }
  dbg()  { [ "$VERBOSE" = 1 ] || return 0; printf '   · %s\n' "$*" >&2; }
fi

die() { err "$*"; exit 1; }

# The exact command that ran, for --verbose. %q keeps arguments copy-pasteable
# even when they contain spaces or quotes.
dbg_cmd() {
  [ "$VERBOSE" = 1 ] || return 0
  local q="" a
  for a in "$@"; do q+="$(printf '%q' "$a") "; done
  dbg "exec: ${q% }"
}

# Run a command with its output captured to a file, behind a spinner when there
# is a terminal. Returns the command's exit status: gum spin and exec both pass
# it through, which matters because `helm diff --detailed-exitcode` uses 2 to
# mean "there are changes".
run_to() {
  local out="$1" title="$2"; shift 2
  dbg_cmd "$@"
  if [ "$USE_GUM" = 1 ]; then
    GUM_OUT="$out" gum spin --spinner dot --title "$title" -- \
      bash -c 'exec "$@" >"$GUM_OUT" 2>&1' _ "$@"
  else
    "$@" >"$out" 2>&1
  fi
}

have() { command -v "$1" >/dev/null 2>&1; }
need() { have "$1" || die "missing: $1"; }

# ---------------------------------------------------------------------------
# Inventory
#
# Each chart declares what it is in its own `.helm-runner.yaml`; this walks the
# tree and reads them. Nothing about a specific chart is written in this script,
# so a chart with no metadata file simply does not appear -- and a chart that
# renames its release or moves namespace does it in one place.
#
# Charts under a `_`-prefixed directory (_shared, the library; _skeleton, the
# scaffold) are not installable and are skipped.
# ---------------------------------------------------------------------------

INV_RELEASE=()
INV_CHART=()
INV_NS=()
INV_DOMAIN=()
INV_SUMMARY=()
INV_VALUES=()
INV_CHOICE=()

inv_add() {
  INV_RELEASE+=("$1"); INV_CHART+=("$2"); INV_NS+=("$3"); INV_DOMAIN+=("$4")
  INV_SUMMARY+=("$5"); INV_VALUES+=("$6"); INV_CHOICE+=("$7")
}

inv_index_by_release() {
  local want="$1" i
  for i in "${!INV_RELEASE[@]}"; do [ "${INV_RELEASE[$i]}" = "$want" ] && { printf '%s' "$i"; return 0; }; done
  return 1
}

# One chart's metadata as JSON: `meta_of charts/components/api | jq -r .notes[]?`
meta_of() { yq -o=json -I=0 '.' "$1/.helm-runner.yaml"; }

# A chart may declare several deployment releases in .helm-runner.yaml:
#
#   releases:
#     preprod:
#       release: docsapp-api-preprod
#       namespace: docsapp-preprod
#     prod:
#       release: docsapp-api-prod
#       namespace: docsapp-prod
#
# The matching values override is <chart>/releases/<choice>.yaml. A chart
# without a `releases` map keeps the old single `release`/`namespace` shape.
load_inventory() {
  local f dir name domain meta release nsp summary values choice
  local -a files=()
  while IFS= read -r f; do files+=("$f"); done < <(ls -1 charts/*/*/.helm-runner.yaml 2>/dev/null | sort)

  for f in "${files[@]}"; do
    dir="$(dirname "$f")"
    name="$(basename "$dir")"
    domain="$(basename "$(dirname "$dir")")"
    case "$domain" in _*) continue ;; esac
    case "$name" in _*) continue ;; esac

    if ! meta="$(meta_of "$dir" 2>&1)"; then
      die "$dir/.helm-runner.yaml does not parse: $meta"
    fi
    summary="$(printf '%s' "$meta" | jq -r '.summary // ""')"

    if [ "$(printf '%s' "$meta" | jq -r '(.releases // {}) | length')" -gt 0 ]; then
      while IFS= read -r choice; do
        release="$(printf '%s' "$meta" | jq -r --arg c "$choice" --arg d "$name" '.releases[$c].release // ($d + "-" + $c)')"
        nsp="$(printf '%s' "$meta" | jq -r --arg c "$choice" --arg d "$name" '.releases[$c].namespace // .namespace // ($d + "-" + $c)')"
        values="$dir/releases/$choice.yaml"
        [ -f "$values" ] || die "$dir/.helm-runner.yaml declares release '$choice' but $values is missing"
        inv_add "$release" "$dir" "$nsp" "$domain" "$summary" "$values" "$choice"
      done < <(printf '%s' "$meta" | jq -r '.releases | keys[]')
    else
      release="$(printf '%s' "$meta" | jq -r --arg d "$name" '.release // $d')"
      nsp="$(printf '%s' "$meta" | jq -r --arg d "$name" '.namespace // $d')"
      inv_add "$release" "$dir" "$nsp" "$domain" "$summary" "" ""
    fi
  done

  dbg "inventory: ${#INV_RELEASE[@]} releases, from charts/*/*/.helm-runner.yaml"
}

# ---------------------------------------------------------------------------
# What Helm already knows
#
# One `helm list -A` per run, cached as name<TAB>namespace<TAB>chart. Both the
# picker ("installed elsewhere") and the conflict check read it.
# ---------------------------------------------------------------------------

REL_TSV="$TMP/releases.tsv"

load_releases() {
  [ -f "$REL_TSV" ] && return 0
  if helm list -A -o json >"$TMP/releases.json" 2>"$TMP/releases.err"; then
    jq -r '.[] | [.name, .namespace, .chart] | @tsv' "$TMP/releases.json" >"$REL_TSV"
  else
    warn "helm list -A failed, treating the cluster as having no releases: $(head -1 "$TMP/releases.err")"
    : >"$REL_TSV"
  fi
  if [ "$VERBOSE" = 1 ]; then
    dbg "releases Helm currently manages:"
    local n s c
    while IFS=$'\t' read -r n s c; do dbg "    $n  ns=$s  chart=$c"; done <"$REL_TSV"
  fi
}

release_ns() { awk -F'\t' -v n="$1" '$1==n{print $2; exit}' "$REL_TSV"; }

# The names a deployed release's chart might show up under: the chart's own name,
# the name of its pinned dependency (route-tls vendors openshift-routes), and the
# directory name. Compared against the release's chart column once the version is
# stripped, which is how `csi-driver-nfs-4.11.0` becomes `csi-driver-nfs`.
chart_identities() {
  local d="$1"
  {
    awk '/^name:/{print $2; exit}' "$d/Chart.yaml" 2>/dev/null
    awk '/^[[:space:]]+- name:/{print $3; exit}' "$d/Chart.yaml" 2>/dev/null
    basename "$d"
  } | sort -u
}

chart_deployments() {
  local d="$1" ids n s c base
  ids="$(chart_identities "$d")"
  while IFS=$'\t' read -r n s c; do
    [ -n "$n" ] || continue
    base="$(printf '%s' "$c" | sed -E 's/-v?[0-9][0-9.]*.*$//')"
    if grep -qxF "$base" <<<"$ids" || grep -qxF "$n" <<<"$ids"; then
      printf '%s\t%s\n' "$n" "$s"
    fi
  done <"$REL_TSV"
}

chart_state() {   # <inventory index>  -> short state for the picker and --list
  local rel="${INV_RELEASE[$1]}" dns="${INV_NS[$1]}" installed_in deploys dep n s
  installed_in="$(release_ns "$rel")"
  if [ -n "$installed_in" ]; then
    if [ "$installed_in" = "$dns" ]; then printf '%s[helm: %s]%s' "$C_STATE_OK" "$installed_in" "$C_RESET"
    else printf '%s[helm elsewhere: %s]%s' "$C_STATE_WARN" "$installed_in" "$C_RESET"
    fi
    return 0
  fi
  # Charts with a releases map are intentionally installed once per release
  # choice (preprod/prod) under distinct release names; another release of the
  # same chart is not an "installed elsewhere" copy.
  if [ -n "${INV_CHOICE[$1]}" ]; then
    printf '%s[not installed]%s' "$C_STATE_NONE" "$C_RESET"
    return 0
  fi
  # A release under a different name that serves the same chart: route-tls is
  # installed as `openshift-routes`, and calling that "not installed" is exactly
  # how a second copy gets created. No `| head -1` on the producer: under
  # `set -o pipefail` a SIGPIPE there would abort the whole run.
  deploys="$(chart_deployments "${INV_CHART[$1]}")"
  if [ -n "$deploys" ]; then
    dep="${deploys%%$'\n'*}"
    n="${dep%%$'\t'*}"; s="${dep##*$'\t'}"
    if [ "$s" = "$dns" ]; then printf '%s[helm: %s]%s' "$C_STATE_OK" "$n" "$C_RESET"
    else printf '%s[helm elsewhere: %s in %s]%s' "$C_STATE_WARN" "$n" "$s" "$C_RESET"
    fi
    return 0
  fi
  printf '%s[not installed]%s' "$C_STATE_NONE" "$C_RESET"
}

# ---------------------------------------------------------------------------
# Pickers
# ---------------------------------------------------------------------------

pick_chart() {
  load_releases
  local i rel dom nsp w_rel=6 w_dom=6 w_ns=2 label
  for i in "${!INV_RELEASE[@]}"; do
    [ "${#INV_RELEASE[$i]}" -gt "$w_rel" ] && w_rel="${#INV_RELEASE[$i]}"
    [ "${#INV_DOMAIN[$i]}" -gt "$w_dom" ] && w_dom="${#INV_DOMAIN[$i]}"
    [ "${#INV_NS[$i]}" -gt "$w_ns" ] && w_ns="${#INV_NS[$i]}"
  done
  local -a labels=()
  for i in "${!INV_RELEASE[@]}"; do
    # Pad first, colour after: the escapes must not count towards the width.
    rel="$(printf '%-*s' "$w_rel" "${INV_RELEASE[$i]}")"
    dom="$(printf '%-*s' "$w_dom" "${INV_DOMAIN[$i]}")"
    nsp="$(printf '%-*s' "$((w_ns + 3))" "ns=${INV_NS[$i]}")"
    label="${C_NAME}${rel}${C_RESET}  ${C_DOMAIN}${dom}${C_RESET}  ${C_NS}${nsp}${C_RESET}  $(chart_state "$i")"
    labels+=("$label")
  done
  printf '%s\n' "${labels[@]}" | gum filter \
    --no-strip-ansi \
    --height 20 \
    --header.foreground "$COL_LABEL" \
    --prompt.foreground "$COL_LABEL" \
    --placeholder.foreground "$COL_LABEL" \
    --unselected-prefix.foreground "$COL_LABEL" \
    --header "release to run   (ns= and the notes come from the chart's .helm-runner.yaml)" \
    --placeholder "filter…" \
    --prompt "release> "
}

choose_namespace() {   # <release> <chart-default-ns>
  local rel="$1" default="$2" marker="… another namespace (type one)" picked existing n
  local -a options=("${C_STATE_OK}${default}${C_RESET}")
  existing="$(oc get ns -o name 2>/dev/null | sed 's|^namespace/||' | grep -vxF "$default" | sort || true)"
  while IFS= read -r n; do [ -n "$n" ] && options+=("$n"); done <<<"$existing"
  options+=("${C_STATE_NONE}${marker}${C_RESET}")

  dbg "namespace picker: default=$default, $(( ${#options[@]} - 2 )) other namespaces on the cluster"
  picked="$(printf '%s\n' "${options[@]}" | gum filter \
    --no-strip-ansi \
    --height 15 \
    --header.foreground "$COL_LABEL" \
    --prompt.foreground "$COL_LABEL" \
    --placeholder.foreground "$COL_LABEL" \
    --unselected-prefix.foreground "$COL_LABEL" \
    --header "namespace for $rel   (chart default: $default)" \
    --placeholder "filter namespaces…" \
    --prompt "namespace> ")" || return 1
  picked="$(printf '%s' "$picked" | strip_ansi)"
  [ -n "$picked" ] || return 1

  if [ "$picked" = "$marker" ]; then
    picked="$(gum input --header.foreground "$COL_LABEL" \
      --prompt.foreground "$COL_LABEL" --placeholder.foreground "$COL_LABEL" \
      --header "new namespace for $rel" --placeholder "e.g. my-app" --prompt "namespace> ")" || return 1
    [ -n "$picked" ] || return 1
  fi
  printf '%s' "$picked"
}

# ---------------------------------------------------------------------------
# Chart prerequisites
#
# A wrapper chart (route-tls) renders nothing until its pinned upstream chart is
# vendored under charts/. Only the first *non-file* repository in Chart.yaml needs
# `helm repo add`, and only when the .tgz is missing -- it is committed, so a
# normal run never touches the network.
# ---------------------------------------------------------------------------

ensure_dependencies() {
  local chart="$1" url name
  grep -q '^dependencies:' "$chart/Chart.yaml" 2>/dev/null || { dbg "$chart declares no dependencies"; return 0; }
  if ls "$chart"/charts/*.tgz >/dev/null 2>&1; then
    dbg "dependencies already vendored under $chart/charts"
    return 0
  fi

  url="$(awk '/^[[:space:]]+repository:/ && $2 !~ /^file:/ {print $2; exit}' "$chart/Chart.yaml")"
  if [ -n "$url" ]; then
    name="$(awk '/^[[:space:]]*- name:/{print $3; exit}' "$chart/Chart.yaml")"
    case "$url" in
      http*) say "registering Helm repo $name -> $url"
             helm repo add "$name" "$url" --force-update >/dev/null
             helm repo update "$name" >/dev/null ;;
    esac
  fi
  say "vendoring dependencies for $(basename "$chart") (the one step that may need the network)"
  dbg_cmd helm dependency build "$chart"
  helm dependency build "$chart"
}

# Objects a chart renders with the values this run would use, without touching
# the cluster. 0 means the chart is disabled (`enabled: false`), which is a
# decision and not an error -- but worth saying out loud before a diff that would
# silently show nothing.
render_count() {
  local release="$1" chart="$2" nsp="$3" out
  local -a args=(-n "$nsp")
  [ -n "$VALUES_FILE" ] && args+=(-f "$VALUES_FILE")
  [ -n "$SECRETS_FILE" ] && args+=(-f "$SECRETS_FILE")
  if ! out="$(helm template "$release" "$chart" "${args[@]}" 2>&1 >/dev/null)"; then
    err "$chart does not render:"
    printf '%s\n' "$out" | sed 's/^/     /' >&2
    exit 1
  fi
  helm template "$release" "$chart" "${args[@]}" 2>/dev/null | grep -c '^kind:' || true
}

# ---------------------------------------------------------------------------
# Secrets
#
# The contract: secrets/<release>.yaml is attached with -f when it exists, and
# nothing else holds a value. The addition is the offer to create it
# from the chart's values-secrets.example.yaml -- copying that file unchanged is
# safe (every value is REPLACE_ME, so no Secret does anything useful) but it
# hands over the right shape to edit, which is the step that actually gets
# skipped.
# ---------------------------------------------------------------------------

SECRETS_FILE=""

resolve_secrets() {
  local release="$1" chart="$2" candidate example choice
  SECRETS_FILE=""

  if [ "$NO_SECRETS" = 1 ]; then dbg "--no-secrets: no values file will be attached"; return 0; fi

  if [ -n "$SECRETS_ARG" ]; then
    [ -f "$SECRETS_ARG" ] || die "--secrets $SECRETS_ARG: no such file"
    SECRETS_FILE="$SECRETS_ARG"
    dbg "secrets file from --secrets: $SECRETS_FILE"
    return 0
  fi

  for candidate in "secrets/$release.yaml" "secrets/$(basename "$chart").yaml"; do
    if [ -f "$candidate" ]; then
      SECRETS_FILE="$candidate"
      dbg "secrets file: $SECRETS_FILE ($(grep -c . "$SECRETS_FILE") non-empty lines; values are never printed)"
      return 0
    fi
  done

  example="$chart/values-secrets.example.yaml"
  [ -f "$example" ] || { dbg "$release needs no credentials"; return 0; }

  warn "$release expects credentials ($example) but secrets/$release.yaml does not exist"
  say  "without it no Secret is rendered at all -- see docs/secrets.md"

  if [ "$USE_GUM" != 1 ] || [ "$ASSUME_YES" = 1 ]; then
    say "continuing without secrets (no prompt available)"
    return 0
  fi

  choice="$(gum choose --height 10 --header.foreground "$COL_LABEL" \
    --header "secrets for $release" \
    "create secrets/$release.yaml from the example, then edit it" \
    "continue without secrets (no Secret is rendered)" \
    "abort")" || { say "cancelled"; exit 130; }

  case "$choice" in
    create*)
      mkdir -p secrets
      cp "$example" "secrets/$release.yaml"
      ok "created secrets/$release.yaml"
      "${EDITOR:-vi}" "secrets/$release.yaml" || die "editor exited non-zero; secrets/$release.yaml is still the example"
      SECRETS_FILE="secrets/$release.yaml"
      if grep -q 'REPLACE_ME' "$SECRETS_FILE"; then
        warn "$SECRETS_FILE still contains REPLACE_ME -- those Secrets would carry a placeholder"
        gum confirm --default=false --prompt.foreground "$COL_BORDER" \
          "keep going with the placeholders?" || { say "cancelled"; exit 130; }
      fi
      ;;
    continue*) say "continuing without secrets" ;;
    *)         say "cancelled"; exit 130 ;;
  esac
}

# ---------------------------------------------------------------------------
# Already deployed somewhere else
#
# Helm knows one release per name per namespace, and these charts have literal
# object names, so installing "the same chart" elsewhere does not move it -- it
# renders a second copy of the same objects. Both cases are worth a question
# rather than a surprising diff: a different namespace, and the same namespace
# under a different release name (route-tls is installed as openshift-routes).
# ---------------------------------------------------------------------------

check_existing() {   # may rewrite RELEASE and NAMESPACE
  load_releases
  local deps

  # Charts with a releases map (preprod/prod) are expected to have several
  # releases of the same chart in different namespaces; only the selected
  # release name matters here.
  if [ -n "$RELEASE_CHOICE" ]; then
    local installed_in
    installed_in="$(release_ns "$RELEASE")"
    if [ -z "$installed_in" ]; then
      dbg "release $RELEASE is not installed"
      return 0
    fi
    if [ "$installed_in" = "$NAMESPACE" ]; then
      say "release $RELEASE already runs in $NAMESPACE -- this run is an upgrade of it"
      return 0
    fi
    warn "release $RELEASE is deployed in $installed_in, not in $NAMESPACE"
    if [ "$USE_GUM" != 1 ] || [ "$ASSUME_YES" = 1 ]; then
      warn "continuing with $RELEASE in $NAMESPACE (no prompt available); -n <ns> targets the existing release"
      return 0
    fi
    local pick_action
    pick_action="$(gum choose --height 8 --header.foreground "$COL_LABEL" \
      --header "release $RELEASE is deployed in $installed_in" \
      "continue with $RELEASE in $NAMESPACE" \
      "switch to $RELEASE in namespace $installed_in (manage the existing one)" \
      "abort")" || { say "cancelled"; exit 130; }
    case "$pick_action" in
      continue*) : ;;
      switch\ to*) NAMESPACE="$installed_in"; ok "managing release $RELEASE in $NAMESPACE instead" ;;
      *) say "cancelled"; exit 130 ;;
    esac
    return 0
  fi

  deps="$(chart_deployments "$CHART")"
  [ -n "$deps" ] || { dbg "no Helm release of this chart on the cluster"; return 0; }

  local -a mismatches=()
  local n s c other_ns=0 other_name=0
  while IFS=$'\t' read -r n s; do
    [ -n "$n" ] || continue
    if [ "$n" = "$RELEASE" ] && [ "$s" = "$NAMESPACE" ]; then
      say "release $n already runs in $NAMESPACE -- this run is an upgrade of it"
      continue
    fi
    mismatches+=("$n|$s")
    [ "$s" = "$NAMESPACE" ] || other_ns=1
    [ "$s" = "$NAMESPACE" ] && [ "$n" != "$RELEASE" ] && other_name=1
  done <<<"$deps"

  [ "${#mismatches[@]}" -gt 0 ] || return 0

  warn "this chart is already deployed, but not as $RELEASE in $NAMESPACE:"
  for c in "${mismatches[@]}"; do
    if [ "${c##*|}" = "$NAMESPACE" ]; then
      warn "   release ${c%%|*} is installed here in $NAMESPACE, under a different name"
    else
      warn "   release ${c%%|*} is installed in ${c##*|}"
    fi
  done
  if [ "$other_ns" = 1 ]; then
    say "these charts name their objects literally, so another namespace renders a second"
    say "copy there -- it does not move the existing one"
  fi
  if [ "$other_name" = 1 ]; then
    say "another release name over the same objects is a second copy too, not an adoption"
  fi

  if [ "$USE_GUM" != 1 ] || [ "$ASSUME_YES" = 1 ]; then
    warn "continuing with $RELEASE in $NAMESPACE (no prompt available); -n <ns> targets the existing release"
    return 0
  fi

  local -a opts=("continue with $RELEASE in $NAMESPACE")
  for c in "${mismatches[@]}"; do
    opts+=("switch to release ${c%%|*} in namespace ${c##*|} (manage the existing one)")
  done
  opts+=("abort")

  local pick
  pick="$(gum choose --height 12 --header.foreground "$COL_LABEL" \
    --header "chart $RELEASE is deployed elsewhere" "${opts[@]}")" \
    || { say "cancelled"; exit 130; }

  case "$pick" in
    continue*) : ;;
    switch\ to\ release*)
      local rest="${pick#switch to release }"
      local newrel="${rest%% in namespace *}"
      local newns="${rest#* in namespace }"
      newns="${newns%% *}"
      RELEASE="$newrel"
      NAMESPACE="$newns"
      ok "managing release $RELEASE in $NAMESPACE instead"
      ;;
    *) say "cancelled"; exit 130 ;;
  esac
}

# ---------------------------------------------------------------------------
# Diff
# ---------------------------------------------------------------------------

HAVE_DIFF_PLUGIN=0
if [ -n "$(helm plugin list 2>/dev/null | awk '$1=="diff"')" ]; then HAVE_DIFF_PLUGIN=1; fi

# helm-diff gives a real patch and understands ownership, so it can say "changed
# ownership" instead of erroring. Without the plugin, fall back to diffing the
# live release manifest against a fresh render: less precise, but enough to see
# what is about to change.
#
# Returns 0 (no changes), 2 (changes) or 1 (error), like --detailed-exitcode.
compute_diff() {
  local out="$1"
  local -a args
  if [ "$HAVE_DIFF_PLUGIN" = 1 ]; then
    args=(diff upgrade "$RELEASE" "$CHART" -n "$NAMESPACE" --allow-unreleased --reset-values --detailed-exitcode)
    [ "${#TAKE_OWNERSHIP[@]}" -gt 0 ] && args+=("${TAKE_OWNERSHIP[@]}")
    [ -n "$VALUES_FILE" ] && args+=(-f "$VALUES_FILE")
    [ -n "$SECRETS_FILE" ] && args+=(-f "$SECRETS_FILE")
    [ "${#PASSTHRU[@]}" -gt 0 ] && args+=("${PASSTHRU[@]}")
    local rc=0
    run_to "$out" "diffing $RELEASE against the cluster" helm "${args[@]}" || rc=$?
    if [ "$rc" = 2 ]; then
      # --detailed-exitcode makes the helm CLI and the plugin each print an
      # "Error: ... exited with error" line. They are status, not diff; the diff
      # itself keeps its colour, so drop the two lines by substring.
      sed -e '/identified at least one change, exiting with non-zero exit code/d' \
          -e '/plugin "diff" exited with error/d' "$out" >"$out.clean"
      mv "$out.clean" "$out"
    fi
    return "$rc"
  fi

  local live="$TMP/live.yaml" fresh="$TMP/fresh.yaml" current
  local -a targs=("$RELEASE" "$CHART" -n "$NAMESPACE")
  [ -n "$VALUES_FILE" ] && targs+=(-f "$VALUES_FILE")
  [ -n "$SECRETS_FILE" ] && targs+=(-f "$SECRETS_FILE")
  [ "${#PASSTHRU[@]}" -gt 0 ] && targs+=("${PASSTHRU[@]}")
  dbg_cmd helm template "${targs[@]}"
  if ! helm template "${targs[@]}" >"$fresh" 2>&1; then mv "$fresh" "$out"; return 1; fi

  current="$(release_ns "$RELEASE")"
  : >"$live"
  if [ -n "$current" ]; then
    dbg_cmd helm get manifest "$RELEASE" -n "$NAMESPACE"
    helm get manifest "$RELEASE" -n "$NAMESPACE" >"$live" 2>/dev/null || : >"$live"
  fi

  if [ -s "$live" ]; then
    diff -u --label "live $RELEASE (helm get manifest)" \
            --label "rendered $RELEASE" "$live" "$fresh" >"$out" 2>&1 || true
  else
    { printf -- '--- %s is not a Helm release here yet; the whole rendered chart follows\n\n' "$RELEASE"
      sed 's/^/+/' "$fresh"; } >"$out"
  fi
  if grep -qE '^[+-][^+-]' "$out"; then return 2; else return 0; fi
}

# helm-diff colours with the basic (dark) ANSI palette -- 31 red, 32 green,
# 35 magenta -- which on a terminal with a translucent background is very close
# to invisible. Shift those to the bright half of the ramp (91/92/95) before
# paging; everything else, including the diff text itself, passes through.
brighten_diff() {
  local esc; esc="$(printf '\033')"
  sed -E -e "s/${esc}\[0;3([1-7])m/${esc}[0;9\1m/g" \
         -e "s/${esc}\[3([1-7])m/${esc}[9\1m/g" "$1"
}

show_diff() {
  [ -s "$1" ] || { say "the diff produced no output"; return 0; }
  if [ "$USE_GUM" = 1 ]; then brighten_diff "$1" | gum pager; else cat "$1"; fi
}

# ---------------------------------------------------------------------------
# Apply
# ---------------------------------------------------------------------------

# A server-side apply conflict is not a content problem: the field is owned by
# another manager (the object was created with `oc apply` before it had a chart).
# The API server says that once per object, all on one line -- so summarise it:
# which managers, which fields, how many objects.
explain_apply_failure() {
  local log="$1" objects conflicts
  grep -qiE 'conflict occurred while applying object|Apply failed with [0-9]+ conflict' "$log" || return 0

  objects="$(grep -o 'conflict occurred while applying object' "$log" | wc -l)"
  [ "$objects" -gt 0 ] || objects=1

  warn "helm applies server-side, and $objects object(s) have a field owned by another manager:"
  grep -oE 'conflict with "[^"]+" using [^:]+: [^ &]+' "$log" |
    sed -E 's/conflict with "([^"]+)" using [^:]+: /\1  /' |
    sort | uniq -c | sort -rn | head -6 |
    awk '{count=$1; $1=""; sub(/^ /,""); printf "       %-34s %s\n", $1, $2}'
  say ""
  say "that is a leftover from an oc apply made before this chart existed. Taking the"
  say "field over is one flag, and it is not --force: nothing is deleted or recreated."
  say ""
  say "  ./scripts/helm-runner.sh --chart $RELEASE                       # on by default"
  say "  ./scripts/helm-runner.sh --chart $RELEASE --force-conflicts     # explicit"
}

apply_release() {
  # --reset-values, and it matters: without it `helm upgrade` starts from the
  # *previous release's* values and merges the chart's defaults underneath, so a
  # changed default in values.yaml is silently ignored -- the opposite of "the
  # chart is the truth". Overrides still work: a secrets file is applied last.
  local -a args=(upgrade --install "$RELEASE" "$CHART" -n "$NAMESPACE" --create-namespace --reset-values)
  [ "${#TAKE_OWNERSHIP[@]}" -gt 0 ] && args+=("${TAKE_OWNERSHIP[@]}")
  if [ "$FORCE_CONFLICTS" = 1 ]; then
    if [ "$HAVE_FORCE_CONFLICTS" = 1 ]; then
      args+=(--force-conflicts)
    else
      warn "this helm has no --force-conflicts; the apply may be refused on a field someone else owns"
    fi
  fi
  [ -n "$VALUES_FILE" ] && args+=(-f "$VALUES_FILE")
  [ -n "$SECRETS_FILE" ] && args+=(-f "$SECRETS_FILE")
  [ "${#PASSTHRU[@]}" -gt 0 ] && args+=("${PASSTHRU[@]}")
  dbg_cmd helm "${args[@]}"

  # Captured, so a conflict can be recognised afterwards; printed either way.
  local log="$TMP/apply.log"
  if helm "${args[@]}" >"$log" 2>&1; then
    cat "$log"
    return 0
  fi
  cat "$log" >&2
  explain_apply_failure "$log"
  return 1
}

summarise() {
  local rev pods
  rev="$(helm list -n "$NAMESPACE" -o json 2>/dev/null \
        | jq -r --arg n "$RELEASE" '.[] | select(.name==$n) | (.revision|tostring) + " (" + .status + ")"' \
        | tail -1)"
  ok "release $RELEASE in $NAMESPACE: revision ${rev:-unknown}"
  pods="$(oc get pods -n "$NAMESPACE" --no-headers 2>/dev/null | head -10 || true)"
  if [ -n "$pods" ]; then
    say "pods in $NAMESPACE:"
    printf '%s\n' "$pods" | sed 's/^/     /'
  else
    dbg "no pods in $NAMESPACE (this chart may not run any, or they are being created)"
  fi
}

# ---------------------------------------------------------------------------
# Cluster capability: --take-ownership
#
# Everything here already exists on the cluster, so adopting it is the normal
# case, not the exception. The flag landed in helm 3.17 and is still there in
# 4.x, so parse the major instead of assuming 3 -- `helm version --template`
# prints v4.3.1 on this machine.
# ---------------------------------------------------------------------------

TAKE_OWNERSHIP=()
HAVE_FORCE_CONFLICTS=0

detect_take_ownership() {
  local version major minor
  helm upgrade --help 2>/dev/null | grep -q -- '--force-conflicts' && HAVE_FORCE_CONFLICTS=1
  version="$(helm version --template '{{.Version}}' 2>/dev/null || echo v0)"
  major="$(printf '%s' "$version" | sed -n 's/^v\([0-9][0-9]*\)\..*/\1/p')"
  minor="$(printf '%s' "$version" | sed -n 's/^v[0-9][0-9]*\.\([0-9][0-9]*\).*/\1/p')"
  dbg "helm $version, helm-diff plugin: $([ "$HAVE_DIFF_PLUGIN" = 1 ] && echo yes || echo no)"
  if [ -n "$major" ] && { [ "$major" -gt 3 ] || { [ "$major" -eq 3 ] && [ "${minor:-0}" -ge 17 ]; }; }; then
    TAKE_OWNERSHIP=(--take-ownership)
    dbg "using --take-ownership: existing objects are adopted, never deleted"
    [ "$HAVE_FORCE_CONFLICTS" = 1 ] && dbg "helm understands --force-conflicts (field ownership, not deletion)"
  else
    warn "helm $version has no --take-ownership, so adopting the existing objects will fail"
    warn "helm >= 3.17 is required to install these charts over a live cluster"
  fi
}

# ---------------------------------------------------------------------------
# --list
# ---------------------------------------------------------------------------

print_list() {
  load_releases
  local i rel dom nsp state w_rel=6 name_p dom_p ns_p
  for rel in "${INV_RELEASE[@]}"; do [ "${#rel}" -gt "$w_rel" ] && w_rel="${#rel}"; done
  printf '%-*s  %-15s  %-22s  %s\n' "$w_rel" "RELEASE" "DOMAIN" "NAMESPACE" "STATE"
  for i in "${!INV_RELEASE[@]}"; do
    rel="${INV_RELEASE[$i]}"; dom="${INV_DOMAIN[$i]}"; nsp="${INV_NS[$i]}"
    state="$(chart_state "$i")"
    name_p="$(printf '%-*s' "$w_rel" "$rel")"
    dom_p="$(printf '%-15s' "$dom")"
    ns_p="$(printf '%-22s' "$nsp")"
    printf '%s%s%s  %s%s%s  %s%s%s  %s\n' \
      "$C_NAME" "$name_p" "$C_RESET" \
      "$C_DOMAIN" "$dom_p" "$C_RESET" \
      "$C_NS" "$ns_p" "$C_RESET" \
      "$state"
  done
  printf '\nsecrets/ (gitignored, one file per release): %s\n' \
    "$(ls secrets 2>/dev/null | grep -v '^\.' | tr '\n' ' ')"
}

# ---------------------------------------------------------------------------
# new -- scaffold a chart from charts/_skeleton
#
# This tree is hand-written: no generators, no post-processing. What keeps thirty
# hand-written charts looking like one tree is that a new one starts as a copy of
# a known-good one, with the house style already in it -- values knobs, literal
# object names, common.* helpers, the secrets gate. That copy is all this does:
# it writes files under charts/<domain>/<name> and prints what to edit next. It
# installs nothing, asks the cluster nothing, and refuses to touch an existing
# directory.
# ---------------------------------------------------------------------------

SKELETON="charts/_skeleton"

# The domains are whatever directories exist under charts/ (minus the `_` ones):
# a new domain is a `mkdir`, not an edit here.
cmd_new() {
  local domain="$NEW_DOMAIN" name="$NEW_NAME" desc="$NEW_DESCRIPTION" dest out count d
  local -a CHART_DOMAINS=()

  [ -d "$SKELETON" ] || die "missing $SKELETON -- the scaffold is part of this tree"

  for d in charts/*/; do
    d="$(basename "${d%/}")"
    case "$d" in _*) continue ;; esac
    CHART_DOMAINS+=("$d")
  done

  if [ -n "$domain" ]; then
    case " ${CHART_DOMAINS[*]} " in
      *" $domain "*) ;;
      *) die "unknown domain: $domain (charts/ has: ${CHART_DOMAINS[*]})" ;;
    esac
  fi

  if [ -z "$domain" ]; then
    [ "$USE_GUM" = 1 ] || die "no terminal to pick a domain on: pass --domain <$(printf '%s|' "${CHART_DOMAINS[@]}" | sed 's/|$//')>"
    domain="$(gum choose --height 8 --header.foreground "$COL_LABEL" \
      --header "domain: the charts/ subdirectory this chart belongs in" \
      "${CHART_DOMAINS[@]}")" || { say "cancelled"; exit 130; }
  fi
  if [ -z "$name" ]; then
    [ "$USE_GUM" = 1 ] || die "no terminal to type a name on: pass --name <chart>"
    name="$(gum input --header.foreground "$COL_LABEL" --prompt.foreground "$COL_LABEL" \
      --placeholder.foreground "$COL_LABEL" \
      --header "chart name: also the release name and the namespace" \
      --placeholder "my-app" --prompt "name> ")" || { say "cancelled"; exit 130; }
  fi
  name="${name%/}"
  # A chart name is a Kubernetes object name here: it becomes the namespace and
  # the release, so validate it before writing anything.
  printf '%s' "$name" | grep -Eq '^[a-z0-9]([-a-z0-9]*[a-z0-9])?$' ||
    die "not a valid name: '$name' (lowercase letters, digits and dashes, starting and ending with one)"

  dest="charts/$domain/$name"
  [ -e "$dest" ] && die "$dest already exists -- edit it, or pick another name"

  if [ -z "$desc" ] && [ "$USE_GUM" = 1 ] && [ "$ASSUME_YES" = 0 ]; then
    desc="$(gum input --header.foreground "$COL_LABEL" --prompt.foreground "$COL_LABEL" \
      --placeholder.foreground "$COL_LABEL" \
      --header "one line for Chart.yaml's description (optional)" \
      --placeholder "what this chart runs" --prompt "description> ")" || desc=""
  fi
  desc="${desc//\"/}"
  [ -n "$desc" ] || desc="$name, hand-written from charts/_skeleton"

  dbg "scaffolding $SKELETON -> $dest"

  # Copy the skeleton itself, not whatever a previous `new` left vendored in it:
  # the dependency is rebuilt below, and a stale .tgz is worse than none.
  mkdir -p "$dest"
  ( cd "$SKELETON" && tar cf - --exclude=./charts --exclude=./Chart.lock . ) \
    | ( cd "$dest" && tar xf - )

  # The skeleton is a chart called `skeleton` at charts/_skeleton; the copy is
  # called $name and sits one level deeper. That is the whole difference, so the
  # substitution is textual: every object name, the labels, and the helper path
  # which gains one `../`. References to the scaffold itself are parked first, so
  # "copied from charts/_skeleton" keeps pointing at the scaffold.
  find "$dest" -type f \( -name '*.yaml' -o -name '*.tpl' \) -print0 \
    | xargs -0 sed -i 's|charts/_skeleton|@@SCAFFOLD@@|g'
  find "$dest" -type f \( -name '*.yaml' -o -name '*.tpl' \) -print0 \
    | xargs -0 sed -i "s/skeleton/$name/g"
  find "$dest" -type f \( -name '*.yaml' -o -name '*.tpl' \) -print0 \
    | xargs -0 sed -i 's|@@SCAFFOLD@@|charts/_skeleton|g'
  sed -i 's|repository: file://../_shared|repository: file://../../_shared|' "$dest/Chart.yaml"

  # The skeleton's own Chart.yaml header explains what the skeleton is; the copy
  # needs the header a real chart has, with its own description on top.
  {
    printf '# %s\n#\n' "$desc"
    printf '# Hand-maintained: templates hold the objects as the cluster should run them,\n'
    printf '# values.yaml holds the knobs, and nothing regenerates either. Scaffolded from\n'
    printf '# charts/_skeleton by `./scripts/helm-runner.sh new`.\n#\n'
    printf '#   helm template %s charts/%s/%s -n %s\n' "$name" "$domain" "$name" "$name"
    printf '#   ./scripts/helm-runner.sh --chart %s\n' "$name"
    awk '/^apiVersion:/{f=1} f' "$dest/Chart.yaml"
  } >"$dest/Chart.yaml.new" && mv "$dest/Chart.yaml.new" "$dest/Chart.yaml"
  awk -v d="description: \"$desc\"" '/^description:/{print d; next} {print}' "$dest/Chart.yaml" \
    >"$dest/Chart.yaml.new" && mv "$dest/Chart.yaml.new" "$dest/Chart.yaml"
  # values.yaml's usage example should point at the copy, not at the scaffold.
  sed -i "s|charts/_skeleton|$dest|g" "$dest/values.yaml"
  # `.helm-runner.yaml` carries the release/namespace (already substituted above)
  # and a summary; the notes are the human's job.
  awk -v s="summary: \"$desc\"" '/^summary:/{print s; next} {print}' \
    "$dest/.helm-runner.yaml" >"$dest/.helm-runner.yaml.new" &&
    mv "$dest/.helm-runner.yaml.new" "$dest/.helm-runner.yaml"

  say "created $dest"

  dbg_cmd helm dependency build "$dest"
  if helm dependency build "$dest" >"$TMP/new-deps.log" 2>&1; then
    ok "vendored the shared helpers (charts/okd-common-*.tgz)"
  else
    warn "helm dependency build failed -- run ./scripts/sync-helpers.sh after fixing it:"
    sed 's/^/     /' "$TMP/new-deps.log" >&2
  fi

  if out="$(helm lint "$dest" 2>&1)"; then
    ok "helm lint: clean"
  else
    warn "helm lint reports problems:"
    printf '%s\n' "$out" | sed 's/^/     /' >&2
  fi
  count="$(helm template "$name" "$dest" -n "$name" 2>/dev/null | grep -c '^kind:' || true)"
  ok "$count objects render at -n $name"

  cat <<EOF

Nothing was installed. Next, by hand:

  1. charts/$domain/$name/values.yaml        the knobs: image, replicas, route host, storage
  2. charts/$domain/$name/templates/*.yaml   the objects, as the cluster should run them
  3. ./scripts/helm-runner.sh --chart $name --dry-run
  4. charts/$domain/$name/.helm-runner.yaml  the summary the picker shows, and the notes
                                             printed before an apply (prerequisites, traps)
  5. secrets/$name.yaml                      cp charts/$domain/$name/values-secrets.example.yaml
                                             and replace REPLACE_ME (gitignored, see docs/secrets.md)

Every object name in the copy is literal (\`$name-server\`, \`$name\`): rename them
to what the cluster actually calls the thing, not to something derived from the
release.
EOF
}

# ---------------------------------------------------------------------------
# Main
# ---------------------------------------------------------------------------

need helm
if ! have gum; then
  warn "gum is not installed: no pickers, so pass --chart/--namespace and answer for yourself"
fi

# `new` writes files and nothing else, so it runs before anything cluster-shaped.
if [ "$NEW_CHART" = 1 ]; then
  cmd_new
  exit 0
fi

need jq
have yq || die "missing: yq (v4) -- every chart's .helm-runner.yaml is read with it; brew install yq, or: go install github.com/mikefarah/yq/v4@latest"
need oc

detect_take_ownership
load_inventory

if [ "$LIST_ONLY" = 1 ]; then print_list; exit 0; fi

# Colour for the diff comes from the environment, not a flag: helm 4 defines
# `--color <never|auto|always>` and the helm-diff plugin defines `--color` as a
# bool, so whichever parses first eats the next argument ("invalid color mode
# \"--detailed-exitcode\""). HELM_DIFF_COLOR is unambiguous.
if [ "$USE_GUM" = 1 ] && [ -n "${TERM:-}" ] && [ "$TERM" != "dumb" ]; then
  export HELM_DIFF_COLOR=true
else
  export HELM_DIFF_COLOR=false
fi

# ---- which chart and release

IDX=""
if [ -n "$CHART_ARG" ]; then
  want="${CHART_ARG%/}"
  IDX="$(inv_index_by_release "$want" || true)"
  if [ -z "$IDX" ]; then
    matches=()
    for i in "${!INV_CHART[@]}"; do
      c="${INV_CHART[$i]}"
      chart_name="$(awk '/^name:/{print $2; exit}' "$c/Chart.yaml" 2>/dev/null || true)"
      if [ "$c" = "$want" ] || [ "${c#charts/}" = "$want" ] || [ "$(basename "$c")" = "$want" ] || [ "$chart_name" = "$want" ]; then
        matches+=("$i")
      fi
    done
    [ "${#matches[@]}" -gt 0 ] || die "no such chart or release: $CHART_ARG (try --list)"

    if [ -n "$RELEASE_ARG" ]; then
      for i in "${matches[@]}"; do
        if [ "${INV_CHOICE[$i]}" = "$RELEASE_ARG" ] || [ "${INV_RELEASE[$i]}" = "$RELEASE_ARG" ]; then
          IDX="$i"; break
        fi
      done
      if [ -z "$IDX" ]; then
        choices=""
        for i in "${matches[@]}"; do
          [ -n "${INV_CHOICE[$i]}" ] && choices+="${choices:+, }${INV_CHOICE[$i]}"
        done
        die "chart $CHART_ARG has no release '$RELEASE_ARG'${choices:+ (choices: $choices)}"
      fi
    elif [ "${#matches[@]}" -eq 1 ]; then
      IDX="${matches[0]}"
    else
      choices=""
      for i in "${matches[@]}"; do
        [ -n "${INV_CHOICE[$i]}" ] && choices+="${choices:+, }${INV_CHOICE[$i]}"
      done
      if [ "$USE_GUM" = 1 ]; then
        local_labels=()
        for i in "${matches[@]}"; do
          local_labels+=("${INV_CHOICE[$i]}  ${INV_RELEASE[$i]}  ns=${INV_NS[$i]}")
        done
        picked="$(printf '%s\n' "${local_labels[@]}" | gum choose --height 10 \
          --header.foreground "$COL_LABEL" \
          --header "release for $(basename "${CHART_ARG%/}")")" || { say "cancelled"; exit 130; }
        picked="$(printf '%s' "$picked" | strip_ansi)"
        picked_choice="${picked%% *}"
        for i in "${matches[@]}"; do
          [ "${INV_CHOICE[$i]}" = "$picked_choice" ] && { IDX="$i"; break; }
        done
      else
        die "chart $CHART_ARG has several releases; pass --release <${choices}>, or use one of: $(for i in "${matches[@]}"; do printf '%s ' "${INV_RELEASE[$i]}"; done)"
      fi
      [ -n "$IDX" ] || die "could not map the release choice for $CHART_ARG"
    fi
  elif [ -n "$RELEASE_ARG" ] && [ -n "${INV_CHOICE[$IDX]}" ] && [ "${INV_CHOICE[$IDX]}" != "$RELEASE_ARG" ] && [ "${INV_RELEASE[$IDX]}" != "$RELEASE_ARG" ]; then
    die "release ${INV_RELEASE[$IDX]} is '${INV_CHOICE[$IDX]}', not '$RELEASE_ARG'"
  fi
else
  if [ "$USE_GUM" != 1 ]; then
    die "no terminal to pick a release on: pass --chart <chart> --release <choice>, or --list to see them"
  fi
  picked="$(pick_chart)" || { say "cancelled"; exit 130; }
  picked="$(printf '%s' "$picked" | strip_ansi)"
  [ -n "$picked" ] || { say "cancelled"; exit 130; }
  IDX="$(inv_index_by_release "${picked%% *}")" || die "could not map the selection back to a release: $picked"
fi

RELEASE="${INV_RELEASE[$IDX]}"
CHART="${INV_CHART[$IDX]}"
DEFAULT_NS="${INV_NS[$IDX]}"
DOMAIN="${INV_DOMAIN[$IDX]}"
SUMMARY="${INV_SUMMARY[$IDX]}"
VALUES_FILE="${INV_VALUES[$IDX]}"
RELEASE_CHOICE="${INV_CHOICE[$IDX]}"

[ -d "$CHART" ] || die "$CHART does not exist"

# ---- which namespace

NAMESPACE="$DEFAULT_NS"
if [ -n "$NS_ARG" ]; then
  NAMESPACE="$NS_ARG"
elif [ "$USE_GUM" = 1 ] && [ "$ASSUME_YES" = 0 ]; then
  NAMESPACE="$(choose_namespace "$RELEASE" "$DEFAULT_NS")" || { say "cancelled"; exit 130; }
fi

if [ "$USE_GUM" = 1 ]; then
  ns_note=""
  [ "$NAMESPACE" = "$DEFAULT_NS" ] || ns_note="   (.helm-runner.yaml says $DEFAULT_NS)"
  gum style --border rounded --border-foreground "$COL_BORDER" --padding "0 1" --margin "1 1" \
    "release    $RELEASE" \
    "chart      $CHART${RELEASE_CHOICE:+  ($RELEASE_CHOICE)}" \
    "namespace  $NAMESPACE$ns_note" \
    "domain     $DOMAIN" \
    "values     ${VALUES_FILE:-chart values.yaml}"
else
  printf '\n== %s -> %s   (%s%s)\n' "$RELEASE" "$NAMESPACE" "$CHART" "${RELEASE_CHOICE:+, $RELEASE_CHOICE}"
fi
say "$SUMMARY"

# The chart's own notes: what has to exist first, what applies only on reboot,
# what is not reversible. Read to you, never executed -- this file is the
# replacement for an installer that enforced an order, so read it.
while IFS= read -r chart_note; do
  [ -n "$chart_note" ] || continue
  note "$chart_note"
done < <(meta_of "$CHART" | jq -r '.notes[]?')

if [ "$NAMESPACE" != "$DEFAULT_NS" ]; then
  warn "the objects in this chart have literal names: they render in $NAMESPACE, not in"
  warn "$DEFAULT_NS -- that is a second copy of the same objects, not a move"
fi

# ---- prerequisites, the release that already exists, secrets

ensure_dependencies "$CHART"
check_existing          # may switch to an existing release/namespace
resolve_secrets "$RELEASE" "$CHART"

COUNT="$(render_count "$RELEASE" "$CHART" "$NAMESPACE")"
dbg "renders $COUNT objects with the values of this run"
if [ "$COUNT" = 0 ]; then
  if [ "$FORCE" != 1 ]; then
    warn "$RELEASE renders nothing (enabled: false in its values.yaml), so there is nothing to do"
    say "turn it on in $CHART/values.yaml, or pass --force to push the empty release anyway"
    exit 2
  fi
  warn "renders nothing; continuing because of --force"
fi

# ---- diff

STATUS=0
if [ "$NO_DIFF" = 1 ]; then
  say "skipping the diff (--no-diff)"
else
  DIFF_OUT="$TMP/diff.txt"
  if compute_diff "$DIFF_OUT"; then STATUS=0; else STATUS=$?; fi
  dbg "diff status $STATUS (0 = no changes, 2 = changes, 1 = error)"
  if [ "$STATUS" = 1 ]; then
    err "the diff failed, so nothing was applied"
    [ -s "$DIFF_OUT" ] && sed 's/^/     /' "$DIFF_OUT" >&2
    exit 1
  elif [ "$STATUS" = 0 ]; then
    say "no changes: $RELEASE in $NAMESPACE already matches the chart"
    [ -s "$DIFF_OUT" ] && show_diff "$DIFF_OUT"
    [ "$FORCE" = 1 ] || exit 2
  else
    show_diff "$DIFF_OUT"
  fi
fi

# ---- confirm and apply

if [ "$DRY_RUN" = 1 ]; then
  ok "dry run: nothing applied"
  exit 0
fi

if [ "$ASSUME_YES" != 1 ]; then
  if [ "$USE_GUM" != 1 ]; then
    err "no terminal to confirm on: pass --yes to apply, or --dry-run to stop after the diff"
    exit 2
  fi
  gum confirm --default=false --affirmative "apply" --negative "cancel" \
    --prompt.foreground "$COL_BORDER" \
    "Apply this to $NAMESPACE?" || { say "cancelled"; exit 130; }
fi

say "applying $RELEASE -> $NAMESPACE"
STARTED=$SECONDS
apply_release
ok "applied in $(( SECONDS - STARTED ))s"
summarise
