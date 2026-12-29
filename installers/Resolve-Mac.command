#!/bin/bash
set -eu
cd "$(dirname "$0")"
root="/Library/Application Support/Blackmagic Design/DaVinci Resolve"
plugin=com.soundground.panel
dest="$root/Workflow Integration Plugins/$plugin"
test -f "$plugin/manifest.xml" || { echo "Extract the entire package first."; exit 1; }
if test -e "$dest"; then echo "Installation exists. Back up and move $dest before updating."; exit 1; fi
modules=()
while IFS= read -r -d '' path; do modules+=("$path"); done < <(find "$root/Developer" -type f -name WorkflowIntegration.node -print0)
if test "${#modules[@]}" -ne 1; then
  echo "Expected one WorkflowIntegration.node in Resolve Developer. See README for manual installation."
  exit 1
fi
sudo mkdir -p "$root/Workflow Integration Plugins"
sudo cp -R "$plugin" "$dest"
sudo cp "${modules[0]}" "$dest/"
echo "Restart Resolve Studio. Open Workspace > Workflow Integrations > Sound Ground."
