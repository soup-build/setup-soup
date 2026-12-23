
# Setup
Install Npm packages
```
npm install
```

# Build and Pack
Run Npm script
```
npm run all
```

# Release
1. Run `npm run all` and make sure the updated `dist` folder is committed and merged to `main`.
2. On GitHub, open **Releases > Draft a new release**.
3. Create a new tag on `main` such as `v1.2.0`, generate the release notes, and publish.

The `Update major version tag` workflow then moves the matching major tag (`v1`) to that release.
Pre-releases do not move it. To roll back, move the tag by hand:
```
git tag -fa v1 -m "Latest V1 Release" <good-commit>
git push origin v1 --force
```
