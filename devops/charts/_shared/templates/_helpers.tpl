{{/*
Shared template helpers.

SOURCE OF TRUTH: this file. It lives in a Helm library chart (Chart.yaml:
`type: library`, name `okd-common`), and every chart that renders templates of
its own declares it as a dependency:

  # Chart.yaml
  dependencies:
    - name: okd-common
      version: 0.1.0
      repository: file://../../_shared

`scripts/sync-helpers.sh` runs `helm dependency build` for each of those charts,
which vendors the library where Helm loads it:

  charts/<domain>/<chart>/charts/okd-common-0.1.0.tgz
  charts/<domain>/<chart>/Chart.lock

It is an offline build -- the dependency is this directory, nothing is
downloaded -- so `helm template charts/... -n <ns>` works on a bare checkout.
Helm resolves the `file://` path relative to the chart directory, which is why
it reads `../../_shared`: charts/<domain>/<chart> is three levels below it.
Edit this file, then re-run the script; `--check` fails when a vendored .tgz no
longer matches, and editing the .tgz by hand is never the answer.
*/}}

{{/*
common.image -- render a container image from an `images` values entry.

  images:
    nextcloud-nextcloud:
      repository: nextcloud        # required
      tag: ""                      # empty -> no tag in the manifest (kubelet reads :latest)
      digest: ""                   # sha256:... wins over tag when set

Usage:
  {{ include "common.image" (index .Values.images "nextcloud-nextcloud") }}
*/}}
{{- define "common.image" -}}
{{- $i := . | default dict -}}
{{- $repo := required "common.image: .repository is required" $i.repository -}}
{{- if $i.digest -}}
{{- printf "%s@%s" $repo $i.digest -}}
{{- else if $i.tag -}}
{{- printf "%s:%s" $repo $i.tag -}}
{{- else -}}
{{- $repo -}}
{{- end -}}
{{- end -}}

{{/*
common.route -- render one OpenShift Route from a `routes` values entry.

  routes:
    nextcloud:
      host: nextcloud.rellomine.top   # required
      service: nextcloud              # required -- Service name inside this release
      port: http                      # required -- Service port *name*, not the number
      path: ""                        # optional, emitted only when set
      tls:
        enabled: true                 # absent -> true; false -> no spec.tls, no cert-manager annotations
        termination: edge             # edge (default) | reencrypt | passthrough
        insecureEdgeTerminationPolicy: Redirect
      annotations: {}                 # extra annotations, merged over the cert-manager defaults

Usage (the helper needs the root context for .Release.Namespace, and it does not
read .Values itself, so it also works inside a `range`):

  {{ include "common.route" (dict
       "name" "nextcloud"
       "route" (index .Values.routes "nextcloud")
       "root" .) }}

Issuer defaults are the cluster's own: ClusterIssuer/letsencrypt-http, org
ReLLoMine. Override per route with `issuer`, `issuerKind`, `organization`, or
set any annotation outright through `annotations`.

Validation is deliberate where the API server rejects the object anyway:
termination must be edge|reencrypt|passthrough, and passthrough does not accept
insecureEdgeTerminationPolicy. Both fail at `helm template`, not at apply.
*/}}
{{- define "common.route" -}}
{{- $name := required "common.route: .name is required" .name -}}
{{- $r := required (printf "common.route %s: .route is required" $name) .route -}}
{{- $root := required (printf "common.route %s: .root is required" $name) .root -}}
{{- $host := required (printf "common.route %s: .host is required" $name) $r.host -}}
{{- $svc := required (printf "common.route %s: .service is required" $name) $r.service -}}
{{- $port := required (printf "common.route %s: .port is required" $name) $r.port -}}
{{- $tls := $r.tls | default dict -}}
{{- $tlsEnabled := true -}}
{{- if hasKey $tls "enabled" -}}
{{- $tlsEnabled = $tls.enabled -}}
{{- end -}}
{{- $term := $tls.termination | default "edge" -}}
{{- if not (has $term (list "edge" "reencrypt" "passthrough")) -}}
{{- fail (printf "common.route %s: .tls.termination must be edge, reencrypt or passthrough; got %q" $name $term) -}}
{{- end -}}
{{- $policy := $tls.insecureEdgeTerminationPolicy | default "" -}}
{{- if $policy -}}
{{- if not (has $policy (list "None" "Redirect" "Allow")) -}}
{{- fail (printf "common.route %s: .tls.insecureEdgeTerminationPolicy must be None, Redirect or Allow; got %q" $name $policy) -}}
{{- end -}}
{{- if eq $term "passthrough" -}}
{{- fail (printf "common.route %s: .tls.insecureEdgeTerminationPolicy is rejected by the API with termination: passthrough" $name) -}}
{{- end -}}
{{- end -}}
{{- $ann := dict -}}
{{- if $tlsEnabled -}}
{{- $ann = dict
      "cert-manager.io/common-name" $host
      "cert-manager.io/issuer-kind" ($r.issuerKind | default "ClusterIssuer")
      "cert-manager.io/issuer-name" ($r.issuer | default "letsencrypt-http")
      "cert-manager.io/subject-organizations" ($r.organization | default "ReLLoMine") -}}
{{- end -}}
{{- $ann = mergeOverwrite $ann ($r.annotations | default dict) -}}
apiVersion: route.openshift.io/v1
kind: Route
metadata:
  name: {{ $name }}
  namespace: {{ $root.Release.Namespace }}
{{- with $ann }}
  annotations:
    {{- toYaml . | nindent 4 }}
{{- end }}
spec:
  host: {{ $host | quote }}
{{- with $r.path }}
  path: {{ . | quote }}
{{- end }}
  to:
    kind: Service
    name: {{ $svc }}
  port:
    targetPort: {{ $port }}
{{- if $tlsEnabled }}
  tls:
    termination: {{ $term }}
{{- with $policy }}
    insecureEdgeTerminationPolicy: {{ . }}
{{- end }}
{{- end }}
{{- end -}}

{{/*
common.namespace -- render one Namespace.

  {{ include "common.namespace" (dict "name" "mermaid") }}

  {{ include "common.namespace" (dict
       "name" "openshift-cnv"
       "labels" (dict "pod-security.kubernetes.io/warn" "privileged")
       "annotations" (dict "openshift.io/node-selector" "")) }}

`labels` and `annotations` are optional maps and are emitted only when non-empty,
so a bare `name` gives a Namespace with no metadata beyond its name. Values are
passed through `toYaml`, so quote strings that look like booleans yourself
(`"true"`, not `true`) -- that is a values decision, not a template one.
*/}}
{{- define "common.namespace" -}}
{{- $name := required "common.namespace: .name is required" .name -}}
apiVersion: v1
kind: Namespace
metadata:
  name: {{ $name }}
{{- with .labels }}
  labels:
    {{- toYaml . | nindent 4 }}
{{- end }}
{{- with .annotations }}
  annotations:
    {{- toYaml . | nindent 4 }}
{{- end }}
{{- end -}}

{{/*
common.labels -- the recommended Kubernetes labels for an object, without the
`labels:` key itself, so a chart can drop them into any object.

  metadata:
    labels:
      {{- include "common.labels" (dict "context" . "component" "web" "partOf" "shop") | nindent 6 }}

Defaults come from the chart (`app.kubernetes.io/name`, `.../instance`,
`.../version`, `.../managed-by`, `helm.sh/chart`); `component` and `partOf` are
omitted when not set, and `extra` is merged last so a chart can override or add
anything (`app`, for instance -- that is what the Selectors in this tree use).

`part-of` is the key the OpenShift console groups by in the Topology view: one
value per application, and every object that belongs to it carries it.
*/}}
{{- define "common.labels" -}}
{{- $ctx := required "common.labels: .context is required" .context -}}
{{- $l := dict
      "app.kubernetes.io/name" ($.name | default $ctx.Chart.Name)
      "app.kubernetes.io/instance" ($.instance | default $ctx.Release.Name)
      "app.kubernetes.io/managed-by" ($.managedBy | default "Helm")
      "helm.sh/chart" (printf "%s-%s" $ctx.Chart.Name $ctx.Chart.Version) -}}
{{- with $.version | default $ctx.Chart.AppVersion -}}
{{- $_ := set $l "app.kubernetes.io/version" . -}}
{{- end -}}
{{- with $.component -}}
{{- $_ := set $l "app.kubernetes.io/component" . -}}
{{- end -}}
{{- with $.partOf -}}
{{- $_ := set $l "app.kubernetes.io/part-of" . -}}
{{- end -}}
{{- toYaml (merge ($.extra | default dict) $l) -}}
{{- end -}}

{{/*
common.annotations -- console/Topology annotations for an object, without the
`annotations:` key.

  metadata:
    annotations:
      {{- include "common.annotations" (dict
           "description" "Diagram rendering"
           "vcsUri" "https://github.com/me/plantuml"
           "connectsTo" (list (dict "apiVersion" "apps/v1" "kind" "Deployment" "name" "db"))) | nindent 6 }}

`connects-to` is what draws the arrow between two nodes in the Topology graph --
it needs the apiVersion/kind/name of the *other* object, as JSON. Everything is
omitted when empty; `extra` is merged last.
*/}}
{{- define "common.annotations" -}}
{{- $a := dict -}}
{{- with $.description -}}
{{- $_ := set $a "app.openshift.io/description" . -}}
{{- end -}}
{{- with $.vcsUri -}}
{{- $_ := set $a "app.openshift.io/vcs-uri" . -}}
{{- end -}}
{{- with $.vcsRef -}}
{{- $_ := set $a "app.openshift.io/vcs-ref" . -}}
{{- end -}}
{{- with $.editUrl -}}
{{- $_ := set $a "app.openshift.io/edit-url" . -}}
{{- end -}}
{{- with $.connectsTo -}}
{{- $_ := set $a "app.openshift.io/connects-to" (toJson .) -}}
{{- end -}}
{{- toYaml (merge ($.extra | default dict) $a) -}}
{{- end -}}

{{/*
common.secret -- one Secret.

  {{ include "common.secret" (dict
       "name" "github-oauth-secret"
       "namespace" "openshift-config"
       "stringData" (dict "clientSecret" "REPLACE_ME")
       "context" .) }}

The namespace defaults to the release namespace; pass one explicitly for the
Secrets that must live elsewhere (`openshift-config` for OAuth, for instance).
`stringData` values go through `toString | quote`, so a multi-line document stays
one string instead of turning into Go map syntax -- pass JSON/YAML blobs as a
single string. Use `data` only for values that are already base64.
*/}}
{{- define "common.secret" -}}
{{- $name := required "common.secret: .name is required" .name -}}
{{- $ns := .namespace -}}
{{- if not $ns -}}
{{- $ns = (required (printf "common.secret %s: .namespace or .context is required" $name) .context).Release.Namespace -}}
{{- end -}}
apiVersion: v1
kind: Secret
metadata:
  name: {{ $name }}
  namespace: {{ $ns }}
{{- with .labels }}
  labels:
    {{- toYaml . | nindent 4 }}
{{- end }}
{{- with .annotations }}
  annotations:
    {{- toYaml . | nindent 4 }}
{{- end }}
type: {{ .type | default "Opaque" }}
{{- with .stringData }}
stringData:
  {{- range $k, $v := . }}
  {{ $k }}: {{ $v | toString | quote }}
  {{- end }}
{{- end }}
{{- with .data }}
data:
  {{- range $k, $v := . }}
  {{ $k }}: {{ $v | toString | quote }}
  {{- end }}
{{- end }}
{{- end -}}

{{/*
common.service -- one Service.

  {{ include "common.service" (dict
       "name" "plantuml-server"
       "context" .
       "selector" (dict "app" "plantuml-server")
       "ports" (list (dict "name" "http" "port" 80 "targetPort" 8080))) }}

`type` is omitted unless given and not ClusterIP, because the objects on this
cluster do not spell out the default -- writing it would be drift against the
live object for no gain. `nodePort` and `appProtocol` pass through per port.
*/}}
{{- define "common.service" -}}
{{- $name := required "common.service: .name is required" .name -}}
{{- $ns := .namespace | default (required (printf "common.service %s: .namespace or .context is required" $name) .context).Release.Namespace -}}
{{- $ports := required (printf "common.service %s: .ports is required" $name) .ports -}}
apiVersion: v1
kind: Service
metadata:
  name: {{ $name }}
  namespace: {{ $ns }}
{{- with .labels }}
  labels:
    {{- toYaml . | nindent 4 }}
{{- end }}
{{- with .annotations }}
  annotations:
    {{- toYaml . | nindent 4 }}
{{- end }}
spec:
{{- if and .type (ne .type "ClusterIP") }}
  type: {{ .type }}
{{- end }}
{{- with .clusterIP }}
  clusterIP: {{ . }}
{{- end }}
{{- with .selector }}
  selector:
    {{- toYaml . | nindent 4 }}
{{- end }}
  ports:
    {{- toYaml $ports | nindent 4 }}
{{- end -}}

{{/*
common.pvc -- one PersistentVolumeClaim.

  {{ include "common.pvc" (dict
       "name" "registry-storage"
       "namespace" "openshift-image-registry"
       "size" "100Gi"
       "storageClass" "nfs-csi"
       "accessModes" (list "ReadWriteMany")
       "context" .) }}

`accessModes` defaults to `[ReadWriteOnce]`; `storageClass` is omitted when empty,
which leaves the claim on the cluster default -- writing a name here that is not
the default is how a claim quietly lands on the wrong disk (they are all one
machine's disks in this cluster, and not interchangeable).
*/}}
{{- define "common.pvc" -}}
{{- $name := required "common.pvc: .name is required" .name -}}
{{- $ns := .namespace | default (required (printf "common.pvc %s: .namespace or .context is required" $name) .context).Release.Namespace -}}
{{- $size := required (printf "common.pvc %s: .size is required" $name) .size -}}
apiVersion: v1
kind: PersistentVolumeClaim
metadata:
  name: {{ $name }}
  namespace: {{ $ns }}
{{- with .labels }}
  labels:
    {{- toYaml . | nindent 4 }}
{{- end }}
{{- with .annotations }}
  annotations:
    {{- toYaml . | nindent 4 }}
{{- end }}
spec:
{{- with .accessModes }}
  accessModes:
    {{- toYaml . | nindent 4 }}
{{- else }}
  accessModes:
    - ReadWriteOnce
{{- end }}
{{- with .storageClass }}
  storageClassName: {{ . }}
{{- end }}
{{- with .volumeMode }}
  volumeMode: {{ . }}
{{- end }}
{{- with .volumeName }}
  volumeName: {{ . }}
{{- end }}
{{- with .selector }}
  selector:
    {{- toYaml . | nindent 4 }}
{{- end }}
  resources:
    requests:
      storage: {{ $size }}
{{- end -}}

{{/*
common.scc -- one SecurityContextConstraints object.

A general-purpose way to grant an application more than `restricted-v2` allows,
without hand-writing the SCC every time. Keep the SCC itself next to the chart
that needs it (`templates/scc-<app>.yaml`) and pass everything through here; the
shared library stays free of one application's security decisions.

  {{ include "common.scc" (dict
       "name" "nextcloud-scc"
       "allowPrivilegedContainer" false
       "runAsUser" (dict "type" "MustRunAsNonRoot")
       "seLinuxContext" (dict "type" "MustRunAs")
       "users" (list "system:serviceaccount:nextcloud:default")) }}

Every field is optional and omitted when not passed: the API fills in its own
defaults, and writing them here would only drift from the live object. Pass
`false` explicitly for a boolean you want to see written.

`users`/`groups` are how an SCC is granted to a workload in this tree -- naming
the ServiceAccount on the SCC needs no ClusterRole/RoleBinding pair. For a
namespace-wide grant prefer `groups: [system:serviceaccounts:<ns>]`.
*/}}
{{- define "common.scc" -}}
{{- $name := required "common.scc: .name is required" .name -}}
apiVersion: security.openshift.io/v1
kind: SecurityContextConstraints
metadata:
  name: {{ $name }}
{{- with .labels }}
  labels:
    {{- toYaml . | nindent 4 }}
{{- end }}
{{- with .annotations }}
  annotations:
    {{- toYaml . | nindent 4 }}
{{- end }}
{{- with .priority }}
priority: {{ . }}
{{- end }}
{{- include "common.scc.booleans" . }}
{{- include "common.scc.lists" . }}
{{- range $field := list "runAsUser" "runAsGroup" "seLinuxContext" "fsGroup" "supplementalGroups" }}
{{- with index $ $field }}
{{ $field }}:
  {{- toYaml . | nindent 2 }}
{{- end }}
{{- end }}
{{- end -}}

{{/*
common.scc.booleans -- the allow* and readOnly* flags of an SCC, written only when the
caller passed them. Split out so `false` stays distinguishable from "not set".
*/}}
{{- define "common.scc.booleans" -}}
{{- range $field := list "allowPrivilegedContainer" "allowPrivilegeEscalation" "allowHostDirVolumePlugin" "allowHostIPC" "allowHostNetwork" "allowHostPID" "allowHostPorts" "readOnlyRootFilesystem" }}
{{- if hasKey $ $field }}
{{ $field }}: {{ index $ $field }}
{{- end }}
{{- end }}
{{- end -}}

{{/*
common.scc.lists -- the list-valued SCC fields, written only when the caller
passed them. `requiredDropCapabilities: []` ("drop nothing") is a different
statement from leaving the field out, so an explicit empty list is kept.
*/}}
{{- define "common.scc.lists" -}}
{{- range $field := list "allowedCapabilities" "defaultAddCapabilities" "requiredDropCapabilities" "allowedUnsafeSysctls" "forbiddenSysctls" "volumes" "seccompProfiles" "users" "groups" }}
{{- if hasKey $ $field }}
{{ $field }}:
  {{- toYaml (index $ $field) | nindent 2 }}
{{- end }}
{{- end }}
{{- end -}}
