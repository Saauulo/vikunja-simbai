#!/bin/sh

# The shipped config is fully commented out, so the secret must be live yaml.
# Skipping an existing service section avoids a duplicate key on upgrades.
if ! grep -q '^service:' /etc/vikunja/config.yml; then
	NEW_SECRET=$(head -c 512 /dev/urandom | tr -dc 'a-zA-Z0-9' | head -c 32)
	printf '\nservice:\n  secret: "%s"\n' "$NEW_SECRET" >> /etc/vikunja/config.yml
fi

# Existing installations can keep SQLite, attachments and local config in /opt.
# Use that directory in place so upgrades never open a new empty database.
if [ ! -e /var/lib/vikunja ] && [ ! -L /var/lib/vikunja ]; then
	if [ -d /opt/vikunja ]; then
		ln -s /opt/vikunja /var/lib/vikunja || exit 1
	else
		install -d -m 0750 /var/lib/vikunja || exit 1
	fi
fi

rc-update add vikunja default

# Only restart when already running, so fresh installs stay stopped and
# upgrades pick up the new binary.
if rc-service vikunja status >/dev/null 2>&1; then
	rc-service vikunja restart || true
fi
