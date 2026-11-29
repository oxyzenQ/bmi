<!-- SPDX-FileCopyrightText: 2025-2026 rezky_nightky (oxyzenQ) -->
<!-- SPDX-License-Identifier: AGPL-3.0-only OR Commercial -->

<script lang="ts">
	import { Wallpaper } from 'lucide-svelte';
	import LanguageSwitcher from '#lib/components/LanguageSwitcher.svelte';
	import { SECTIONS } from '#lib/utils/animation-config.ts';
	import type { ThemeKey } from '#lib/utils/page-theme.ts';

	interface Props {
		sections: typeof SECTIONS;
		activeIndex: number;
		currentTheme: ThemeKey;
		themeLabel: string;
		pagerNavCentered?: boolean;
		pagerNavEl?: HTMLElement | null;
		pagerNavShellEl?: HTMLElement | null;
		localeVersion: number;
		t: (key: string) => string;
		onSelect: (index: number) => void;
		onThemeToggle: () => void;
	}

	let {
		sections,
		activeIndex,
		currentTheme,
		themeLabel,
		pagerNavCentered = $bindable(false),
		pagerNavEl = $bindable<HTMLElement | null>(null),
		pagerNavShellEl = $bindable<HTMLElement | null>(null),
		localeVersion,
		t,
		onSelect,
		onThemeToggle
	}: Props = $props();
</script>

<div class="pager-nav-shell" bind:this={pagerNavShellEl}>
	<nav
		bind:this={pagerNavEl}
		class="pager-nav"
		class:centered={pagerNavCentered}
		aria-label={t('nav.sections_aria')}
	>
		{#key localeVersion}
			{#each sections as section, idx (section.id)}
				<button
					type="button"
					class="btn btn-ghost pager-tab"
					class:active={idx === activeIndex}
					aria-current={idx === activeIndex ? 'page' : undefined}
					onclick={() => onSelect(idx)}
				>
					{t(section.labelKey)}
				</button>
			{/each}

			<button
				type="button"
				class="btn btn-ghost pager-tab pager-theme"
				aria-label={t('nav.theme_aria')}
				aria-pressed={currentTheme !== 'space'}
				onclick={onThemeToggle}
			>
				<Wallpaper class="render-wallpaper" aria-hidden="true" />
				{t('nav.theme')}
				<span
					class:theme-blackhole={currentTheme === 'blackhole'}
					class:theme-spaceship={currentTheme === 'spaceship'}
					class:theme-space={currentTheme === 'space'}
					class:theme-telescopic={currentTheme === 'telescopic'}
				>
					{themeLabel}
				</span>
			</button>
		{/key}

		<LanguageSwitcher />
	</nav>
</div>
