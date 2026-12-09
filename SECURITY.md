# Security Policy

FOLWARK runs entirely in the browser. It has no server component, no accounts and makes no network requests while playing; saves are stored locally in the browser. The realistic attack surface is therefore limited to the build tooling, the dependencies and the way the static pages are served.

## Reporting a vulnerability

Please do not open a public issue for a security problem.

Use GitHub private vulnerability reporting instead:

1. Open the [Security tab](https://github.com/GameOwerMedia/FOLWARK/security) of this repository.
2. Choose **Report a vulnerability** and describe the problem, the affected version or branch, and steps to reproduce it.

Reports are handled on a best-effort basis. You will get an acknowledgement and, where the report is valid, a fix or a mitigation, followed by a public note once a fix is available.

## Supported versions

Only the latest state of the `main` and `rts-rebuild` branches is supported. The `gh-pages` branch is generated output and is not maintained by hand.
