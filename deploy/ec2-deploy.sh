#!/usr/bin/env bash
set -euo pipefail

root=${DEPLOY_ROOT:-/opt/restaurante}
candidate=${1:?Indica la imagen publicada, por digest}
current_file="$root/.api-image"
compose=(docker compose --project-name restaurante --project-directory "$root"
  --env-file "$root/.env" -f "$root/compose.ec2.yaml")

if [[ ! "$candidate" =~ ^ghcr\.io/[a-z0-9_./-]+@sha256:[a-f0-9]{64}$ ]]; then
  echo "La imagen debe ser una referencia de GHCR por digest." >&2
  exit 1
fi

# Impide que dos ejecuciones en la VM reemplacen el servicio a la vez.
exec 9>"$root/.deploy.lock"
flock 9

previous=''
if [[ -f "$current_file" ]]; then
  previous=$(<"$current_file")
fi

export API_IMAGE="$candidate"
"${compose[@]}" pull api

if "${compose[@]}" up -d --wait --wait-timeout 90 --no-deps api; then
  printf '%s\n' "$candidate" > "$current_file.tmp"
  mv -f "$current_file.tmp" "$current_file"
  echo "API desplegada: $candidate"
  exit 0
fi

"${compose[@]}" logs --tail 50 api >&2 || true
if [[ -n "$previous" && "$previous" != "$candidate" ]]; then
  export API_IMAGE="$previous"
  echo "Restaurando la última imagen verificada: $previous" >&2
  "${compose[@]}" up -d --wait --wait-timeout 90 --no-deps api
elif [[ -z "$previous" ]]; then
  "${compose[@]}" stop api
fi
exit 1
