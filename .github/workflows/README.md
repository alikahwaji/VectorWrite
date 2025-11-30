# GitHub Actions Workflows

This directory contains automated workflows for continuous integration, security scanning, and quality assurance.

## Workflows

### 1. CI Workflow (`ci.yml`)

**Triggers:**
- Pull requests to `main` or `develop`
- Pushes to `main` or `develop`

**Jobs:**
- **Lint**: Runs ESLint on all packages
- **Type Check**: Validates TypeScript types across backend, UI, and shared packages
- **Test**: Executes test suites
- **Build**: Compiles all packages and uploads artifacts

**Usage:**
```bash
# Runs automatically on PR/push
# View results in the "Actions" tab on GitHub
```

### 2. Dependency Security Scan (`dependency-security.yml`)

**Triggers:**
- Pull requests to `main` or `develop`
- Pushes to `main`
- Weekly schedule (Monday 9 AM UTC)
- Manual trigger via workflow_dispatch

**Jobs:**
- **Audit**: Runs `pnpm audit` on production and dev dependencies
  - Fails on HIGH or CRITICAL vulnerabilities in production deps
  - Warns on MODERATE vulnerabilities
- **Dependency Review**: Reviews dependency changes in PRs
  - Checks for license compliance
  - Identifies new vulnerabilities
- **Report**: Generates security report artifacts
- **Notify**: Creates GitHub issues for scheduled scan failures

**Configuration:**

Update severity thresholds in the workflow:
```yaml
# Fail on high/critical in production
pnpm audit --prod --audit-level=high

# Warn on moderate in dev dependencies
pnpm audit --audit-level=moderate
```

Update license restrictions:
```yaml
deny-licenses: GPL-3.0, AGPL-3.0
allow-licenses: MIT, Apache-2.0, BSD-3-Clause, ISC
```

## Local Development

### Run Security Audit Locally

```bash
# Check production dependencies
pnpm audit --prod

# Check all dependencies
pnpm audit

# Attempt automatic fixes
pnpm audit --fix

# Check for outdated packages
pnpm outdated

# Update all packages (careful!)
pnpm update --latest
```

### Run Type Checking Locally

```bash
# Check all packages
pnpm -r tsc --noEmit

# Check specific package
cd packages/backend && pnpm tsc --noEmit
```

### Run Tests Locally

```bash
# Run all tests
pnpm test

# Run tests in CI mode
pnpm test:ci

# Run tests with coverage
pnpm test:coverage
```

### Run Linting Locally

```bash
# Lint all packages
pnpm lint

# Fix linting issues automatically
pnpm lint:fix
```

## Manual Workflow Triggers

Some workflows can be triggered manually:

1. Go to **Actions** tab in GitHub
2. Select the workflow (e.g., "Dependency Security Scan")
3. Click "Run workflow"
4. Select branch and click "Run workflow"

## Security Issue Response

When a security issue is detected:

1. **Review the Alert**: Check the workflow logs or GitHub issue
2. **Assess Impact**: Determine if vulnerability affects production code
3. **Update Dependencies**:
   ```bash
   # For specific package
   pnpm update <package-name>
   
   # Or use interactive updater
   pnpm update --interactive
   ```
4. **Test Changes**: Run tests to ensure updates don't break functionality
5. **Verify Fix**: Re-run security scan
6. **Document**: Update CHANGELOG.md with security fixes

## Workflow Artifacts

Artifacts are preserved for debugging and auditing:

- **Build Artifacts** (7 days): Compiled packages
- **Security Reports** (30 days): Detailed vulnerability reports
- **Test Results** (7 days): Test output and coverage

Download artifacts:
1. Go to workflow run
2. Scroll to "Artifacts" section
3. Download desired artifact

## Customization

### Add New Workflow

1. Create new `.yml` file in `.github/workflows/`
2. Define triggers, jobs, and steps
3. Commit and push to repository
4. Verify in "Actions" tab

### Modify Existing Workflow

1. Edit the `.yml` file
2. Test locally using [act](https://github.com/nektos/act) (optional)
3. Commit changes
4. Monitor next workflow run

### Environment Secrets

For workflows requiring secrets (API keys, tokens):

1. Go to **Settings** > **Secrets and variables** > **Actions**
2. Click "New repository secret"
3. Add secret name and value
4. Reference in workflow: `${{ secrets.SECRET_NAME }}`

## Best Practices

1. **Keep workflows fast**: Cache dependencies, run jobs in parallel
2. **Fail fast**: Put critical checks first
3. **Provide context**: Use clear job/step names
4. **Security**: Never commit secrets, use GitHub Secrets
5. **Documentation**: Update this README when adding/modifying workflows
6. **Testing**: Use `continue-on-error: true` for non-critical steps
7. **Notifications**: Configure alerts for critical failures

## Troubleshooting

### Workflow Not Triggering

- Check trigger conditions (`on:` section)
- Verify branch names match
- Ensure workflow file is in `main` branch
- Check workflow permissions in repository settings

### Workflow Failing

- Review workflow logs in "Actions" tab
- Run commands locally to reproduce
- Check for dependency issues (`pnpm install`)
- Verify Node.js/pnpm versions match

### Dependency Audit Failures

- Review vulnerability details in logs
- Check if vulnerability affects production
- Update vulnerable package: `pnpm update <package>`
- If no fix available, document risk assessment

## Resources

- [GitHub Actions Documentation](https://docs.github.com/en/actions)
- [pnpm Audit Documentation](https://pnpm.io/cli/audit)
- [Dependency Review Action](https://github.com/actions/dependency-review-action)
- [GitHub Security Advisories](https://github.com/advisories)

## Support

For workflow issues:
1. Check workflow logs
2. Review this documentation
3. Search GitHub Actions documentation
4. Open issue with workflow details
