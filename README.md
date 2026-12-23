# Setup Soup (Javascript Action)
This action prints downloads and registers the specified Soup CLI version for easy building in GitHub builds.

## Inputs

### `version`

The version of Soup to install. Defaults to `latest`.

### `token`

The token used to authenticate GitHub API requests when looking up the release. Defaults to the
workflow's `github.token` on github.com, so it normally does not need to be set. No extra permissions
are required. On GitHub Enterprise Server the default is empty; pass a github.com token to avoid the
anonymous rate limit.

## Outputs

### `soupPath`
The registered path to the Soup executable.

## Example usage
```yaml
- uses: soup-build/setup-soup@v1
  with:
    version: 'latest'
```
