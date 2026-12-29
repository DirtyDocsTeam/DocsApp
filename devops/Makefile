# DirtyDocs operations: local Compose stand is in docker-compose.yaml; the OKD
# deployment charts live in charts/ and are applied one release at a time
# through scripts/helm-runner.sh (never as a bulk install).
#
#   make list                                   show releases, namespaces and cluster state
#   make plan CHART=api RELEASE=preprod         diff one release, apply nothing
#   make apply CHART=api RELEASE=preprod        diff, confirm, apply
#   make render CHART=api RELEASE=preprod       render one release locally
#   make check                                  helm lint + shared-helper freshness
#
# Component charts live in charts/components/*, the Tekton/GitHub webhook chart
# in charts/pipelines/*. Each chart declares its releases in .helm-runner.yaml
# and has releases/<choice>.yaml values files.
#
# Secrets are gitignored in secrets/<release>.yaml; see docs/secrets.md.

SHELL := /usr/bin/env bash
.DEFAULT_GOAL := help

CHART ?=
RELEASE ?=
DOMAIN ?=
NAME ?=
DESCRIPTION ?=
RUNNER_ARGS ?=

RUNNER := ./scripts/helm-runner.sh

chart_guard = test -n "$(CHART)" || { echo "set CHART=<chart|release>, e.g. make plan CHART=api RELEASE=preprod" >&2; exit 2; }
release_flag = $(if $(RELEASE),--release "$(RELEASE)")

CHART_YAMLS := $(wildcard charts/*/*/Chart.yaml) charts/_skeleton/Chart.yaml

.PHONY: help run list plan apply render new secrets lint helpers helpers-check check

help:  ## show this list
	@printf '\nCharts are the source of truth. One release at a time:\n\n'
	@awk 'BEGIN {FS = ":.*?## "} /^[a-zA-Z_-]+:.*?## / {printf "  \033[38;5;117m%-14s\033[0m %s\n", $$1, $$2}' $(MAKEFILE_LIST)
	@printf '\nVariables:  CHART=<chart|release>   RELEASE=<preprod|prod>   DOMAIN=<charts/ subdir>   NAME=<new chart>\n'
	@printf '            RUNNER_ARGS="<flags>", passed to helm-runner.sh by `make run`\n'
	@printf 'Releases with metadata: %s\n\n' "$$(ls -d charts/*/*/.helm-runner.yaml 2>/dev/null | wc -l)"

runner: run

run:  ## helm-runner.sh as-is: pick a release with gum, diff, apply (needs a terminal)
	@$(RUNNER) $(RUNNER_ARGS)

list:  ## every release, its namespace, and what Helm already runs there
	@$(RUNNER) --list

plan:  ## diff one release against the cluster, apply nothing
	@$(chart_guard)
	@$(RUNNER) --chart "$(CHART)" $(release_flag) --dry-run || [ $$? = 2 ]

apply:  ## diff, confirm, then apply one release (needs a terminal)
	@$(chart_guard)
	@$(RUNNER) --chart "$(CHART)" $(release_flag) || [ $$? = 2 ]

render:  ## print what one release renders, without talking to the cluster
	@$(chart_guard)
	@test -n "$(RELEASE)" || { echo "set RELEASE=<preprod|prod>, e.g. make render CHART=api RELEASE=preprod" >&2; exit 2; }
	@set -eu; \
	 dir=""; \
	 for f in charts/*/*/.helm-runner.yaml; do \
	   d="$$(dirname "$$f")"; \
	   if [ "$(CHART)" = "$$d" ] || [ "$(CHART)" = "$${d#charts/}" ] || [ "$(CHART)" = "$$(basename "$$d")" ] || [ "$(CHART)" = "$$(awk '/^name:/{print $$2; exit}' "$$d/Chart.yaml")" ]; then \
	     dir="$$d"; break; \
	   fi; \
	 done; \
	 [ -n "$$dir" ] || { echo "no chart named '$(CHART)' -- see make list" >&2; exit 1; }; \
	 ns="$$(CHOICE="$(RELEASE)" yq -r '.releases[strenv(CHOICE)].namespace // ""' "$$dir/.helm-runner.yaml")"; \
	 values="$$dir/releases/$(RELEASE).yaml"; \
	 [ -n "$$ns" ] || { echo "no release '$(RELEASE)' in $$dir/.helm-runner.yaml" >&2; exit 1; }; \
	 [ -f "$$values" ] || { echo "missing $$values" >&2; exit 1; }; \
	 rel="$$(CHOICE="$(RELEASE)" CHART_NAME="$$(basename "$$dir")" yq -r '.releases[strenv(CHOICE)].release // (strenv(CHART_NAME) + "-" + strenv(CHOICE))' "$$dir/.helm-runner.yaml")"; \
	 if [ -f "secrets/$$rel.yaml" ]; then values="$$values -f secrets/$$rel.yaml"; \
	 elif [ -f "$$dir/values-secrets.example.yaml" ]; then values="$$values -f $$dir/values-secrets.example.yaml"; fi; \
	 helm template "$$rel" "$$dir" -n "$$ns" -f $$values

new:  ## scaffold a chart from charts/_skeleton
	@test -n "$(NAME)" || { echo "set NAME=<chart>, e.g. make new NAME=my-app DOMAIN=components" >&2; exit 2; }
	@$(RUNNER) new --name "$(NAME)" $${DOMAIN:+--domain "$(DOMAIN)"} $${DESCRIPTION:+--description "$(DESCRIPTION)"}

secrets:  ## which component releases expect credentials, and whether a secrets file exists
	@printf '\n%-28s %-8s %s\n' "RELEASE" "EXPECTS" "secrets/<release>.yaml"
	@printf '%-28s %-8s %s\n' "----------------------------" "--------" "--------------------"
	@for f in charts/*/*/.helm-runner.yaml; do \
	  dir="$$(dirname "$$f")"; \
	  if [ "$$(yq '.releases // {} | length' "$$f")" -gt 0 ]; then \
	    for choice in $$(yq -r '.releases | keys | .[]' "$$f"); do \
	      rel="$$(CHOICE="$$choice" yq -r '.releases[strenv(CHOICE)].release' "$$f")"; \
	      if [ -f "$$dir/values-secrets.example.yaml" ]; then exp="yes"; else exp="-"; fi; \
	      if [ -f "secrets/$$rel.yaml" ]; then have="present"; \
	      elif [ "$$exp" = "yes" ]; then have="MISSING (no Secret is rendered)"; \
	      else have="-"; fi; \
	      printf '%-28s %-8s %s\n' "$$rel" "$$exp" "$$have"; \
	    done; \
	  else \
	    rel="$$(yq -r '.release // ""' "$$f")"; \
	    if [ -f "$$dir/values-secrets.example.yaml" ]; then exp="yes"; else exp="-"; fi; \
	    if [ -f "secrets/$$rel.yaml" ]; then have="present"; \
	    elif [ "$$exp" = "yes" ]; then have="MISSING (no Secret is rendered)"; \
	    else have="-"; fi; \
	    printf '%-28s %-8s %s\n' "$$rel" "$$exp" "$$have"; \
	  fi; \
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
