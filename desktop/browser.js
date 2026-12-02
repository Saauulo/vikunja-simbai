function parseWebURL(rawURL) {
	try {
		const url = new URL(rawURL)
		if ((url.protocol === 'https:' || url.protocol === 'http:') && !url.username && !url.password) {
			return url
		}
	} catch {
		// Malformed URLs are not navigable.
	}
	return null
}

function createLinkBrowser({BrowserWindow, session, webPreferences}) {
	const partition = 'simbai-links'
	let viewer = null

	return function open(rawURL, parent) {
		const url = parseWebURL(rawURL)
		if (!url) return false

		if (!viewer || viewer.isDestroyed()) {
			const linkSession = session.fromPartition(partition)
			linkSession.setPermissionCheckHandler(() => false)
			linkSession.setPermissionRequestHandler((_contents, _permission, callback) => callback(false))
			const window = new BrowserWindow({
				parent,
				width: 1100,
				height: 740,
				autoHideMenuBar: true,
				title: 'SIMBAI',
				webPreferences: {...webPreferences, partition},
			})
			viewer = window
			window.on('page-title-updated', event => event.preventDefault())
			window.on('closed', () => { viewer = null })
			window.webContents.setWindowOpenHandler(({url: destination}) => {
				open(destination, parent)
				return {action: 'deny'}
			})
			const checkNavigation = event => {
				const next = parseWebURL(event.url)
				if (!next) {
					event.preventDefault()
					return
				}
				if (event.isMainFrame) window.setTitle('SIMBAI · ' + next.host)
			}
			window.webContents.on('will-navigate', checkNavigation)
			window.webContents.on('will-redirect', checkNavigation)
		}

		viewer.setTitle('SIMBAI · ' + url.host)
		void viewer.loadURL(url.href).catch(() => {
			// Closing the window or following a second link can cancel an in-flight load.
		})
		viewer.focus()
		return true
	}
}

module.exports = {createLinkBrowser, parseWebURL}
