<script lang="ts">
	import { goto } from '$app/navigation';
	import { resolve } from '$app/paths';
	import { AppBar } from '$lib/components/ui';
	import type { Status } from '$lib/components/ui';
	import EventCard from '$lib/components/EventCard.svelte';
	import NewsCard from '$lib/components/NewsCard.svelte';
	import XmasDecor from '$lib/components/XmasDecor.svelte';
	import { Bell } from '@lucide/svelte';
	import { isEventRunning } from '$lib/dates';
	import { rsvpCounts } from '$lib/rsvp';

	let { data } = $props();
	let nextEvent = $derived(data.nextEvent);
	let latestNews = $derived(data.latestNews);

	// Ohne Rückmeldung „Offen“ nur vor Beginn – ein laufender Termin nimmt keine mehr an.
	let ownStatus = $derived.by<Status | undefined>(() => {
		if (!nextEvent) return undefined;
		const r = nextEvent.event_response.find((x) => x.member_id === data.myMemberId);
		if (r) return r.status === 'zugesagt' ? 'yes' : 'no';
		return new Date(nextEvent.starts_at).getTime() > Date.now() ? 'open' : undefined;
	});

	let activeIds = $derived(new Set(data.activeMemberIds));
	let counts = $derived(
		nextEvent ? rsvpCounts(nextEvent.event_response, activeIds) : { zu: 0, ab: 0, offen: 0 }
	);
</script>

<div class="shell">
	<div class="hero">
		<AppBar title="Bonn-Rheinaue" eyebrow="Lions Club" large bordered>
			{#snippet leading()}
				<img class="appbar-emblem" src="/icons/lions-emblem.png" alt="" />
			{/snippet}
			{#snippet trailing()}
				<button
					class="bell"
					aria-label="Benachrichtigungen"
					onclick={() => goto(resolve('/benachrichtigungen'))}
				>
					<Bell size={22} />
					{#if data.unread > 0}<span class="bell__badge">{data.unread}</span>{/if}
				</button>
			{/snippet}
		</AppBar>
		<!-- Saisonale Deko (1. Advent bis 6. Januar), blendet sich selbst ein. -->
		<XmasDecor />
	</div>

	<main class="shell__body">
		<section class="block">
			<p class="block__label">Nächster Termin</p>
			{#if nextEvent}
				<EventCard
					id={nextEvent.id}
					title={nextEvent.title}
					type={nextEvent.type}
					location={nextEvent.location}
					starts_at={nextEvent.starts_at}
					running={isEventRunning(nextEvent)}
					status={ownStatus}
					{counts}
				/>
			{:else}
				<p class="muted">Aktuell ist kein kommender Termin geplant.</p>
			{/if}
		</section>

		{#if data.pinnedNews}
			<section class="block">
				<p class="block__label">Angepinnt</p>
				<NewsCard {...data.pinnedNews} />
			</section>
		{/if}

		<section class="block">
			<p class="block__label">Neueste News</p>
			{#if latestNews}
				<NewsCard {...latestNews} />
			{:else}
				<p class="muted">Noch keine Nachrichten.</p>
			{/if}
		</section>
	</main>
</div>

<style>
	.hero {
		position: relative;
	}
	.appbar-emblem {
		width: 32px;
		height: 32px;
		object-fit: contain;
		display: block;
	}
	.bell {
		position: relative;
		z-index: 1; /* vor der Weihnachtsdeko: der Zweig läuft hinter dem Zähler durch */
		display: inline-flex;
		align-items: center;
		justify-content: center;
		width: 44px;
		height: 44px;
		border: none;
		background: none;
		color: var(--text-strong);
		cursor: pointer;
	}
	.bell__badge {
		position: absolute;
		top: 4px;
		right: 2px;
		min-width: 18px;
		height: 18px;
		padding: 0 4px;
		border-radius: 9px;
		background: var(--clay, #b4502f);
		color: #fff;
		font-size: 11px;
		font-weight: 700;
		display: flex;
		align-items: center;
		justify-content: center;
	}
	.block {
		display: flex;
		flex-direction: column;
		gap: var(--space-2);
	}
	.block__label {
		font-family: var(--font-mono);
		font-size: var(--text-xs);
		letter-spacing: var(--tracking-label);
		text-transform: uppercase;
		color: var(--text-secondary);
		margin: 0;
	}
	.muted {
		font-size: var(--text-base);
		color: var(--text-secondary);
	}
</style>
