#!/bin/sh
# Runs a hook with a recent Node, even when the app starts without your shell profile.
for NODE in "$(command -v node)" "$HOME"/.nvm/versions/node/*/bin/node /opt/homebrew/bin/node /usr/local/bin/node; do
  [ -x "$NODE" ] && [ "$("$NODE" -p 'parseInt(process.versions.node)')" -ge 22 ] 2>/dev/null && exec "$NODE" "$(dirname "$0")/$1"
done
echo "Node 22 or newer not found: the hook cannot run" >&2
exit 2
