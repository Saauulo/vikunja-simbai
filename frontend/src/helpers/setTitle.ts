export function formatPageTitle(title?: string | null) {
	return title ? `${title} | SIMBAI Workspace` : 'SIMBAI Workspace'
}

export function setTitle(title?: string) {
	document.title = formatPageTitle(title)
}
