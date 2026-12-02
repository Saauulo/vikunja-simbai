const assert = require('node:assert/strict')
const test = require('node:test')
const {storePackageConfig} = require('./store-package')

const identity = {
	SIMBAI_STORE_IDENTITY_NAME: 'Example.SIMBAI',
	SIMBAI_STORE_PUBLISHER: 'CN=Example Publisher',
	SIMBAI_STORE_PUBLISHER_DISPLAY_NAME: 'Example Publisher',
}

test('uses the exact Partner Center identity and a separate app identifier', () => {
	const config = storePackageConfig('2.8.1', identity)
	assert.equal(config.identityName, identity.SIMBAI_STORE_IDENTITY_NAME)
	assert.equal(config.publisher, identity.SIMBAI_STORE_PUBLISHER)
	assert.equal(config.applicationId, 'SIMBAI')
})

test('rejects absent identities and versions that cannot be submitted', () => {
	assert.throws(() => storePackageConfig('2.8.1', {}), /Partner Center/)
	assert.throws(() => storePackageConfig('2.8.1', {...identity, SIMBAI_STORE_IDENTITY_NAME: 'with spaces'}), /identity/)
	for (const version of ['v2.8.1', '0.8.1', '2.8.1-beta', '2.8.65536', '2.8.1.1']) {
		assert.throws(() => storePackageConfig(version, identity), /version/)
	}
})
