#!/usr/bin/env bash
# Runs on the AWS instance: swaps the running container for a new image,
# and goes back to the previous image if the new one does not answer.
# Usage: remote.sh <image> <host port>
set -euo pipefail

image=$1
port=$2
name=portfolio

docker=(docker)
docker info >/dev/null 2>&1 || docker=(sudo -n docker)

start() {
  "${docker[@]}" rm -f "$name" >/dev/null 2>&1 || true
  "${docker[@]}" run -d --name "$name" --restart unless-stopped -p "$port:80" "$1" >/dev/null || return 1
  for _ in {1..15}; do
    "${docker[@]}" exec "$name" wget -q -O /dev/null http://127.0.0.1/ 2>/dev/null && return 0
    sleep 1
  done
  "${docker[@]}" logs --tail 30 "$name" || true
  return 1
}

previous=$("${docker[@]}" inspect -f '{{.Config.Image}}' "$name" 2>/dev/null || true)

if ! start "$image"; then
  echo "The new version did not start." >&2
  if [[ -n $previous && $previous != "$image" ]]; then
    start "$previous" && echo "Went back to $previous." >&2
  fi
  exit 1
fi

# Keep only this image and the one before it.
"${docker[@]}" images "$name" --format '{{.Repository}}:{{.Tag}}' | while read -r old; do
  [[ $old == "$image" || $old == "$previous" ]] || "${docker[@]}" rmi "$old" >/dev/null || true
done

echo "Running $image on port $port."
