#!/usr/bin/env bash

set -u

BASE_URL="${1:-http://127.0.0.1:3000}"
BASE_URL="${BASE_URL%/}"

failures=0

tmp_body="$(mktemp)"
tmp_status="$(mktemp)"

cleanup() {
  rm -f "$tmp_body" "$tmp_status"
}

trap cleanup EXIT

request() {
  local url="$1"
  : > "$tmp_body"
  : > "$tmp_status"

  if curl -sS -o "$tmp_body" -w "%{http_code}" "$url" > "$tmp_status"; then
    cat "$tmp_status"
  else
    echo "000"
  fi
}

check_status() {
  local label="$1"
  local path="$2"
  local expected="$3"
  local url="${BASE_URL}${path}"
  local status

  status="$(request "$url")"

  echo
  echo "=== ${label} ==="
  echo "URL: ${url}"
  echo "HTTP status: ${status}"
  echo "Expected status: ${expected}"

  if [ "$status" = "$expected" ]; then
    echo "Result: OK"
    return 0
  fi

  echo "Result: FAILED"
  echo "Response body:"
  cat "$tmp_body"
  failures=1
  return 1
}

check_contains() {
  local label="$1"
  local path="$2"
  local expected_status="$3"
  local expected_content="$4"
  local url="${BASE_URL}${path}"
  local status

  status="$(request "$url")"

  echo
  echo "=== ${label} ==="
  echo "URL: ${url}"
  echo "HTTP status: ${status}"
  echo "Expected status: ${expected_status}"
  echo "Expected content: ${expected_content}"

  if [ "$status" != "$expected_status" ]; then
    echo "Result: FAILED"
    echo "Response body:"
    cat "$tmp_body"
    failures=1
    return 1
  fi

  if grep -q "$expected_content" "$tmp_body"; then
    echo "Result: OK"
    return 0
  fi

  echo "Result: FAILED"
  echo "Response body did not contain expected content."
  head -n 20 "$tmp_body"
  failures=1
  return 1
}

echo "Running LFCS Study Dashboard degraded smoke test"
echo "Base URL: ${BASE_URL}"

check_status "Frontend root" "/" "200"
check_contains "Health endpoint" "/healthz" "200" "healthy"
check_contains "Readiness endpoint" "/readyz" "503" "not ready"
check_status "Metrics endpoint" "/metrics" "200"
check_contains "Metrics content" "/metrics" "200" "lfcs_dashboard_http_requests_total"
check_contains "API degraded gate" "/api/current-user" "503" "Database is not configured"

echo
if [ "$failures" -eq 0 ]; then
  echo "Degraded smoke test result: OK"
  exit 0
fi

echo "Degraded smoke test result: FAILED"
exit 1
