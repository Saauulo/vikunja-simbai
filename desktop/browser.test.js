const assert = require('node:assert/strict')
const {EventEmitter} = require('node:events')
const test = require('node:test')
const {createLinkBrowser, parseWebURL} = require('./browser')

test('accepts web URLs and rejects paths, credentials and native protocols', () => {
	assert.equal(parseWebURL('https://example.test/').host, 'example.test')
	for (const url of ['/tasks/1', 'file:///tmp/test', 'mailto:test@example.test', 'https://name:password@example.test']) {
		assert.equal(parseWebURL(url), null)
	}
})

test('links use one isolated window and refuse native redirects and permissions', () => {
	const windows = []
	const handlers = {}
	class BrowserWindow extends EventEmitter {
		constructor(options) {
			super()
			this.options = options
			this.webContents = new EventEmitter()
			this.webContents.setWindowOpenHandler = handler => { this.openPopup = handler }
			windows.push(this)
		}

		isDestroyed() { return false }
		focus() {}
		setTitle(title) { this.title = title }
		async loadURL(url) { this.url = url }
	}
	const open = createLinkBrowser({
		BrowserWindow,
		webPreferences: {sandbox: true, contextIsolation: true, nodeIntegration: false},
		session: {
			fromPartition: name => {
				assert.equal(name, 'simbai-links')
				return {
					setPermissionCheckHandler: handler => { handlers.check = handler },
					setPermissionRequestHandler: handler => { handlers.request = handler },
				}
			},
		},
	})
	assert.equal(open('https://example.test/'), true)
	assert.equal(windows[0].options.webPreferences.partition, 'simbai-links')
	assert.equal(windows[0].options.webPreferences.preload, undefined)
	assert.equal(handlers.check(), false)
	handlers.request(null, 'camera', allowed => assert.equal(allowed, false))
	assert.deepEqual(windows[0].openPopup({url: 'https://example.org/'}), {action: 'deny'})
	assert.equal(windows.length, 1)
	assert.equal(windows[0].title, 'SIMBAI · example.org')
	let blocked = false
	windows[0].webContents.emit('will-redirect', {
		url: 'file:///tmp/file',
		isMainFrame: true,
		preventDefault: () => { blocked = true },
	})
	assert.equal(blocked, true)
})
