# DirtyDocs operations: local Compose stand is in docker-compose.yaml; the OKD
# deployment charts live in charts/ and are applied one chart at a time through
# scripts/helm-runner.sh (never as a bulk install).
#
#   make list                         show charts, namespaces and cluster state
#   make plan CHART=docsapp-preprod   diff one chart, apply nothing
#   make apply CHART=docsapp-preprod  diff, confirm, apply
#   make render CHART=docsapp-prod    render one chart locally
#   make check                        helm lint + shared-helper freshness
#
# Secrets are gitignored in secrets/<release>.yaml; see charts/README.md.

SHELL := /usr/bin/env bash
.DEFAULT_GOAL := help

CHART ?=
DOMAIN ?=
NAME ?=
DESCRIPTION ?=
RUNNER_ARGS ?=

RUNNER := ./scripts/helm-runner.sh

chart_guard = test -n "$(CHART)" || { echo "set CHART=<release|charts/x/y>, e.g. make plan CHART=docsapp-preprod" >&2; exit 2; }

CHART_YAMLS := $(wildcard charts/*/*/Chart.yaml) charts/_skeleton/Chart.yaml

.PHONY: help run list plan apply render new secrets lint helpers helpers-check check

help:  ## show this list
	@printf '\nCharts are the source of truth. One chart at a time:\n\n'
	@awk 'BEGIN {FS = ":.*?## "} /^[a-zA-Z_-]+:.*?## / {printf "  \033[38;5;117m%-14s\033[0m %s\n", $$1, $$2}' $(MAKEFILE_LIST)
	@printf '\nVariables:  CHART=<release|charts/x/y>   DOMAIN=<charts/ subdir>   NAME=<new chart>\n'
	@printf '            RUNNER_ARGS="<flags>", passed to helm-runner.sh by `make run`\n'
	@printf 'Charts with metadata: %s\n\n' "$$(ls -d charts/*/*/.helm-runner.yaml 2>/dev/null | wc -l)"

runner: run

run:  ## helm-runner.sh as-is: pick a chart with gum, diff, apply (needs a terminal)
	@$(RUNNER) $(RUNNER_ARGS)

list:  ## every chart, its namespace, and what Helm already runs there
	@$(RUNNER) --list

plan:  ## diff one chart against the cluster, apply nothing
	@$(chart_guard)
	@$(RUNNER) --chart "$(CHART)" --dry-run || [ $$? = 2 ]

apply:  ## diff, confirm, then apply one chart (needs a terminal)
	@$(chart_guard)
	@$(RUNNER) --chart "$(CHART)" || [ $$? = 2 ]

render:  ## print what one chart renders, without talking to the cluster
	@$(chart_guard)
	@set -eu; \
	 rel="$(CHART)"; rel="$${rel#charts/}"; rel="$${rel##*/}"; \
	 dir=""; \
	 for f in charts/*/*/.helm-runner.yaml; do \
	   [ "$$(yq '.release' "$$f")" = "$$rel" ] && { dir="$$(dirname "$$f")"; break; }; \
	 done; \
	 [ -n "$$dir" ] || { echo "no chart named '$$rel' -- see make list" >&2; exit 1; }; \
	 ns="$$(yq '.namespace' "$$dir/.helm-runner.yaml")"; \
	 values=""; \
	 if [ -f "secrets/$$rel.yaml" ]; then values="-f secrets/$$rel.yaml"; \
	 elif [ -f "$$dir/values-secrets.example.yaml" ]; then values="-f $$dir/values-secrets.example.yaml"; fi; \
	 helm template "$$rel" "$$dir" -n "$$ns" $$values

new:  ## scaffold a chart from charts/_skeleton
	@test -n "$(NAME)" || { echo "set NAME=<chart>, e.g. make new NAME=my-app DOMAIN=projects" >&2; exit 2; }
	@$(RUNNER) new --name "$(NAME)" $${DOMAIN:+--domain "$(DOMAIN)"} $${DESCRIPTION:+--description "$(DESCRIPTION)"}

secrets:  ## which charts expect credentials, and whether a secrets/ file exists
	@printf '\n%-30s %-8s %s\n' "CHART" "EXPECTS" "secrets/<release>.yaml"
	@printf '%-30s %-8s %s\n' "------------------------------" "--------" "--------------------"
	@for f in charts/*/*/.helm-runner.yaml; do \
	  dir="$$(dirname "$$f")"; rel="$$(yq '.release' "$$f")"; \
	  case "$$rel" in _*) continue ;; esac; \
	  if [ -f "$$dir/values-secrets.example.yaml" ]; then exp="yes"; else exp="-"; fi; \
	  if [ -f "secrets/$$rel.yaml" ]; then have="present"; \
	  elif [ "$$exp" = "yes" ]; then have="MISSING (no Secret is rendered)"; \
	  else have="-"; fi; \
	  printf '%-30s %-8s %s\n' "$$rel" "$$exp" "$$have"; \
	done

lint:  ## helm lint every chart (and the scaffold); warnings printed, errors fail
	@fail=0; \
	for c in $(CHART_YAMLS); do \
	  d="$$(dirname "$$c")"; \
	  if ! out="$$(helm lint "$$d" 2>&1)"; then \
	    printf '%s\n' "$$out" | sed 's/^/  /'; fail=1; continue; \
	  fi; \
	  printf '%s\n' "$$out" | grep -E '^\[(ERROR|WARNING)\]' | sed "s|^|  $$d: |"; \
	done; \
	if [ "$$fail" = 0 ]; then echo "lint: ok"; else echo "lint: FAILED" >&2; exit 1; fi

helpers:  ## vendor charts/_shared into every chart (offline, no network)
	@./scripts/sync-helpers.sh

helpers-check:  ## fail when a vendored okd-common-*.tgz is stale
	@./scripts/sync-helpers.sh --check

check: lint helpers-check  ## the cheap gate: lint + helpers in sync
