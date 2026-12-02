<template>
	<Modal @close="$emit('close')">
		<template #header>
			{{ $t('task.watcher.title') }}
		</template>
		<template #text>
			<label for="task-watcher-search">{{ $t('task.watcher.search') }}</label>
			<input
				id="task-watcher-search"
				v-model.trim="search"
				class="input"
				type="search"
			>
			<div class="field mbs-3">
				<label for="task-watcher-user">{{ $t('task.watcher.person') }}</label>
				<div class="select is-fullwidth">
					<select
						id="task-watcher-user"
						v-model="selected"
						:disabled="isFetching || mutation.isPending.value"
					>
						<option
							:value="null"
							disabled
						>
							{{ $t('task.watcher.select') }}
						</option>
						<option
							v-for="person in choices"
							:key="person.id"
							:value="person.id"
						>
							{{ person.name || person.username }}
						</option>
					</select>
				</div>
			</div>
		</template>
		<template #actions>
			<XButton
				variant="tertiary"
				@click="$emit('close')"
			>
				{{ $t('misc.cancel') }}
			</XButton>
			<XButton
				:disabled="selected === null || isFetching"
				:loading="mutation.isPending.value"
				@click="submit"
			>
				{{ $t('task.watcher.title') }}
			</XButton>
		</template>
	</Modal>
</template>

<script setup lang="ts">
import {computed, ref, watch} from 'vue'
import {useMutation} from '@tanstack/vue-query'
import {useI18n} from 'vue-i18n'
import Modal from '@/components/misc/Modal.vue'
import {useProjectUserSearch} from '@/composables/useUserSearch'
import {addTaskWatcher} from '@/client/queries/subscriptionRequests'
import {success} from '@/message'
import {useAuthStore} from '@/stores/auth'

const props = defineProps<{taskId: number, projectId: number}>()
const emit = defineEmits<{close: []}>()
const {t} = useI18n()
const auth = useAuthStore()
const search = ref('')
const selected = ref<number | null>(null)
const {users, isFetching} = useProjectUserSearch(() => props.projectId, search, true)
const choices = computed(() => users.value.filter(person => person.id != null && person.id !== auth.info?.id && !person.bot_owner_id))
watch(search, () => { selected.value = null })

const mutation = useMutation({
	mutationFn: (id: number) => addTaskWatcher(props.taskId, id),
	onSuccess: () => {
		success({message: t('task.watcher.added')})
		emit('close')
	},
})

function submit() {
	if (selected.value !== null && !mutation.isPending.value) {
		mutation.mutate(selected.value)
	}
}
</script>
