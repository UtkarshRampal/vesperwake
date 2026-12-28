# Reporting security issues

Use a private GitHub security advisory if enabled, or contact the repository owner privately. Avoid publishing credentials, personal files or exploit material in a public issue. Include the affected revision, browser, impact and minimal reproduction details.

The static site needs no account or backend. Progress and preferences are local to the browser origin. Clearing site data removes them. Never put credentials in Vite environment variables exposed to the client. The deployment job alone requests Pages write and OIDC privileges. Keep fork PRs read-only and review lockfile and workflow changes.
