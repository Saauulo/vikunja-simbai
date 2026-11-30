<template>
	<div
		class="workspace-motif"
		aria-hidden="true"
	>
		<div class="motif-sheet">
			<div class="motif-heading">
				<span /><span /><span />
			</div>
			<div
				v-for="row in 3"
				:key="row"
				class="motif-row"
			>
				<span class="motif-check">
					<Icon
						v-if="row < 3"
						icon="check"
					/>
				</span>
				<span class="motif-line" />
				<span class="motif-label" />
			</div>
		</div>
		<span class="motif-spark">+</span>
	</div>
</template>

<style lang="scss" scoped>
.workspace-motif {
	position: relative;
	isolation: isolate;
	display: grid;
	place-items: center;
	inline-size: min(100%, 23rem);
	aspect-ratio: 1.42;
	color: #f3edff;

	&::before {
		position: absolute;
		z-index: -1;
		inset: 0;
		border: 1px solid #d8ccff48;
		border-radius: 1rem;
		background-image: radial-gradient(#e6ddff56 1px, transparent 1px);
		background-size: 12px 12px;
		content: '';
		mask-image: radial-gradient(ellipse at center, #000000 28%, transparent 78%);
	}
}

.motif-sheet {
	inline-size: 75%;
	padding: clamp(.65rem, 2vw, 1.15rem);
	border: 1px solid #ece3ff66;
	border-radius: 1rem;
	background: #493a8d;
	box-shadow: .65rem .65rem 0 #c4acff2c, 0 1rem 2rem #19143a55;
	transform: rotate(-7deg);
}

.motif-heading {
	display: flex;
	gap: .3rem;
	padding-block-end: .75rem;

	span {
		inline-size: .28rem;
		block-size: .28rem;
		border-radius: 50%;
		background: #c8b5ff;
	}
}

.motif-row {
	display: grid;
	grid-template-columns: 1.1rem minmax(0, 1fr) 20%;
	gap: .65rem;
	align-items: center;
	padding: .48rem .55rem;
	border: 1px solid #e3d6ff33;
	border-radius: .45rem;
	background: #f9f3ff16;

	& + & {
		margin-block-start: .35rem;
	}

	&:nth-of-type(3) .motif-line {
		inline-size: 74%;
	}

	&:last-child .motif-check {
		border: 1px solid #c2acef;
		background: transparent;
	}
}

.motif-check {
	display: grid;
	place-items: center;
	block-size: 1.1rem;
	border-radius: .25rem;
	background: #c7f5df;
	color: #224941;
	font-size: .58rem;
}

.motif-line,
.motif-label {
	block-size: .3rem;
	border-radius: 1rem;
	background: #d8c7ff;
}

.motif-label {
	background: #c7f5df8a;
}

.motif-spark {
	position: absolute;
	inset-block-start: 10%;
	inset-inline-end: 1%;
	color: #c7f5df;
	font-size: 2rem;
	font-weight: 400;
	line-height: 1;
}
</style>
