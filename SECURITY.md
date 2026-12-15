# Security Policy

## Reporting a Vulnerability

If you discover a security vulnerability in MDHero, please report it responsibly.

**Email:** vaibhavuk.dev@gmail.com

Please do **not** open a public issue for security vulnerabilities.

I will acknowledge your report within 48 hours and work with you to address the issue.

## Scope

MDHero runs locally on your machine. It does not collect data, require accounts, or communicate with external servers except for:

- **Update check** — Once per 24 hours, MDHero asks GitHub for the latest release of `baptistepillot/mdhero` and compares its version with the installed version locally. The request omits the app version, operating system, and device ID. GitHub receives the IP address as described in its [privacy statement](https://docs.github.com/en/site-policy/privacy-policies/github-general-privacy-statement). Turn off **Settings → Check for updates automatically** to check only through the app menu. The app opens the fork's release page for manual installation.
- **Open URL:** When you explicitly paste a URL, MDHero fetches the raw content from that URL.

Both of these are user-initiated or clearly disclosed.

**Earlier versions.** MDHero 0.2.1 to 0.2.10 were built to send the update check to `mdhero.app/api/version` instead, with your MDHero version and OS family as URL parameters. That endpoint counted the requests per day, in aggregate (one count per version and one per OS, kept for up to a year). It stored no IP addresses and no device IDs. The app no longer makes that request, and the counting has been removed ([#180](https://github.com/vaibhav-kakde-in/mdhero/issues/180)).

File reads, writes (from the in-app editor), and rendering all happen locally. Your files never leave your machine.
