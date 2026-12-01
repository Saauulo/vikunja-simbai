<template>
	<div class="content-widescreen">
		<div class="side-nav-shell">
			<nav class="navigation">
				<ul>
					<li
						v-for="(item, index) in navigationItems"
						:key="`nav-${index}`"
					>
						<RouterLink
							v-slot="{href, navigate, isActive, isExactActive}"
							:to="{name: item.routeName}"
							custom
						>
							<a
								:href="href"
								:aria-current="isExactActive ? 'page' : undefined"
								class="navigation-link"
								:class="{'is-active': (exact ? isExactActive : isActive) || isAliasActive(item)}"
								@click="navigate"
							>
								{{ item.title }}
							</a>
						</RouterLink>
					</li>
					<li
						v-for="({url, text}, index) in extraLinks"
						:key="`extra-${index}`"
					>
						<BaseButton
							class="navigation-link is-flex is-align-items-center"
							:href="url"
						>
							<span>
								{{ text }}
							</span>
							<span class="ml-1 has-text-grey-light is-size-7">
								<Icon
									icon="arrow-up-right-from-square"
								/>
							</span>
						</BaseButton>
					</li>
				</ul>
			</nav>
			<section class="view">
				<RouterView />
			</section>
		</div>
	</div>
</template>

<script setup lang="ts">
import {useRoute} from 'vue-router'

import BaseButton from '@/components/base/BaseButton.vue'

export interface SideNavItem {
	title: string
	routeName: string
	activeRouteNames?: string[]
}

export interface SideNavExtraLink {
	url: string
	text: string
}

withDefaults(defineProps<{
	navigationItems: SideNavItem[]
	extraLinks?: SideNavExtraLink[]
	exact?: boolean
}>(), {
	extraLinks: () => [],
	exact: false,
})

const route = useRoute()

function isAliasActive(item: SideNavItem) {
	return item.activeRouteNames?.includes(route.name as string) ?? false
}
</script>

<style lang="scss" scoped>
.side-nav-shell {
	display: grid;
	grid-template-columns: minmax(10rem, 13rem) minmax(0, 1fr);
	gap: 1rem;

	@media screen and (max-width: $tablet) {
		grid-template-columns: minmax(0, 1fr);
	}
}

.navigation {
	align-self: start;
	padding: .4rem;
	border: 1px solid var(--card-border-color);
	border-radius: var(--panel-radius);
	background: var(--scheme-main);

	@media screen and (max-width: $tablet) {
		ul {
			display: flex;
			overflow-x: auto;
			padding: .25rem;
			gap: .25rem;
		}

		li {
			flex: none;
		}
	}
}

.navigation-link {
	display: block;
	padding: .65rem .8rem;
	border-radius: var(--control-radius);
	color: var(--text);
	font-size: .9rem;

	&:hover {
		background: var(--panel-heading);
	}

	&.is-active {
		background: var(--workspace-tint);
		color: var(--workspace-accent);
		font-weight: 700;
	}
}
</style>
