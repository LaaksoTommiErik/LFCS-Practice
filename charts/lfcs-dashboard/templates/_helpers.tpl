{{- define "lfcs-dashboard.name" -}}
{{- default .Chart.Name .Values.nameOverride | trunc 63 | trimSuffix "-" -}}
{{- end -}}

{{- define "lfcs-dashboard.fullname" -}}
{{- if .Values.fullnameOverride -}}
{{- .Values.fullnameOverride | trunc 63 | trimSuffix "-" -}}
{{- else -}}
{{- include "lfcs-dashboard.name" . -}}
{{- end -}}
{{- end -}}

{{- define "lfcs-dashboard.labels" -}}
app.kubernetes.io/name: {{ include "lfcs-dashboard.name" . }}
app.kubernetes.io/part-of: lfcs-dashboard
app.kubernetes.io/managed-by: {{ .Release.Service }}
helm.sh/chart: {{ .Chart.Name }}-{{ .Chart.Version | replace "+" "_" }}
{{- end -}}

{{- define "lfcs-dashboard.selectorLabels" -}}
app.kubernetes.io/name: {{ include "lfcs-dashboard.name" . }}
{{- end -}}
