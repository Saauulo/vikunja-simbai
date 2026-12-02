function storePackageConfig(version, env) {
	const parts = version.split('.')
	if (parts.length !== 3 || parts.some(part => !/^(0|[1-9]\d{0,4})$/.test(part) || Number(part) > 65535) || Number(parts[0]) === 0) {
		throw new Error('Provide a Microsoft Store version in major.minor.patch format with a nonzero major.')
	}

	const identityName = env.SIMBAI_STORE_IDENTITY_NAME?.trim()
	const publisher = env.SIMBAI_STORE_PUBLISHER?.trim()
	const publisherDisplayName = env.SIMBAI_STORE_PUBLISHER_DISPLAY_NAME?.trim()
	if (!identityName || !publisher || !publisherDisplayName) {
		throw new Error('Set SIMBAI_STORE_IDENTITY_NAME, SIMBAI_STORE_PUBLISHER and SIMBAI_STORE_PUBLISHER_DISPLAY_NAME from Partner Center.')
	}
	if (!/^[a-zA-Z0-9.-]{3,50}$/.test(identityName) || identityName.endsWith('.')) {
		throw new Error('The Microsoft Store package identity is invalid.')
	}

	return {
		identityName,
		publisher,
		publisherDisplayName,
		applicationId: 'SIMBAI',
		displayName: 'SIMBAI',
		artifactName: 'SIMBAI-Store-${version}-${arch}.${ext}',
	}
}

module.exports = {storePackageConfig}
