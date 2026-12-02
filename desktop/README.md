# Vikunja desktop

[![License: GPL-3.0-or-later](https://img.shields.io/badge/License-GPL--3.0--or--later-blue.svg)](LICENSE)

The Vikunja frontend all repackaged as an electron app to run as a desktop app!

## Dev

As this package does not contain any code, only a thin wrapper around electron, you will need to do this to get the 
actual frontend bundle and build the app:

First, build the frontend:

```
cd ../frontend
pnpm install
pnpm run build
```

Then, copy the frontend to this directory:

```
cd desktop
cp -r ../frontend/dist frontend/
sed -i 's/\/api\/v1//g' frontend/index.html # Make sure to trigger the "enter the Vikunja url" prompt
```

Then you can run the desktop app like this:

```
pnpm install
pnpm start
```

## Building for release

1. Run the snippet from above, but with a valid frontend version instead of `unstable`
2. Change the version in `package.json` (that's the one that will be used by electron-builder)
3. `pnpm install`
4. `pnpm run dist --linux --windows`

## License

This project is licensed under the GPL-3.0-or-later license. See the [LICENSE](LICENSE) file for details.

## Microsoft Store

Set the repository variables `SIMBAI_STORE_IDENTITY_NAME`, `SIMBAI_STORE_PUBLISHER` and
`SIMBAI_STORE_PUBLISHER_DISPLAY_NAME` from the reserved SIMBAI listing in Partner Center.
Run **Build SIMBAI for Microsoft Store** with an increasing `major.minor.patch` version.
The workflow builds an x64 AppX artifact for submission through Partner Center.

[Electron Builder AppX reference](https://www.electron.build/docs/appx/)
· [Microsoft Store package requirements](https://learn.microsoft.com/en-us/windows/apps/publish/publish-your-app/msix/app-package-requirements)
