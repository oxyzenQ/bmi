<!-- SPDX-FileCopyrightText: 2025-2026 rezky_nightky (oxyzenQ) -->
<!-- SPDX-License-Identifier: AGPL-3.0-only OR Commercial -->
<script lang="ts">
	/* ── Design tokens (must load first — all CSS custom properties) ── */
	import '../styles/tokens.css';
	/* ── Base resets, typography, utility classes ── */
	import '../styles/base.css';
	/* ── Lucide icon sizing (fluid clamp for large, fixed 24px for small) ── */
	import '../styles/icons.css';
	/* ── Glassmorphism containers, button system, hero section ── */
	import '../styles/components.css';
	/* ── BMI form layout, inputs, validation ── */
	import '../styles/form.css';
	/* ── BMI results card, share/action buttons, empty states ── */
	import '../styles/results.css';
	/* ── Stat grid, TDEE, radial gauge, reference table ── */
	import '../styles/data-cards.css';
	/* ── Layout, footer ── */
	import '../styles/layout.css';
	/* ── Responsive: base rules, form width reduction ── */
	import '../styles/responsive-base.css';
	/* ── Responsive: width-based breakpoints (768px → 250px, ultrawide) ── */
	import '../styles/responsive-width.css';
	/* ── Responsive: height-based breakpoints (640px, 520px) ── */
	import '../styles/responsive-height.css';
	/* ── Responsive: backdrop-filter fallback (must load after components) ── */
	import '../styles/responsive-backdrop.css';
	/* ── Pager / bottom navbar ── */
	import '../styles/nav.css';
	/* ── Pager shell and section frame ── */
	import '../styles/pager.css';
	/* ── Language switcher floating panel (portaled to body) ── */
	import '../styles/lang-switcher.css';
	/* ── Skeleton loading, shooting stars, haptic feedback ── */
	import '../styles/animation.css';
	/* ── Touch device scroll performance (loads after nav/animation) ── */
	import '../styles/responsive-mobile-perf.css';
	/* ── Final responsive content correction layer (loads after mobile-perf) ── */
	import '../styles/responsive-content.css';
	import { onMount, type Snippet } from 'svelte';
	import { browser } from '$app/env';
	import { fade } from 'svelte/transition';
	import { WifiOff } from 'lucide-svelte';
	import NotifyFloat from '#lib/components/NotifyFloat.svelte';
	import UnlockLedgerFloat from '#lib/components/UnlockLedgerFloat.svelte';
	import { initStorage } from '#lib/utils/storage.ts';
	import { detectLockedSealedLedger } from '#lib/utils/at-rest-unlock.ts';
	import { requestStoragePersistence } from '#lib/utils/storage-persist.ts';
	import {
		hydratePwaInstallState,
		markPwaInstalled,
		registerPwaInstallPrompt
	} from '#lib/stores/pwa-install.ts';
	import {
		applyPwaUpdate,
		bindPwaUpdateRegistration,
		checkForPwaUpdate,
		pwaUpdateState,
		shouldRunAutoUpdateCheck
	} from '#lib/stores/pwa-update.ts';
	import { t as _t, localeVersion } from '#lib/i18n/index.ts';
	import { warnDevOnce } from '#lib/utils/warn-dev.ts';
	let _rv = $derived($localeVersion);
	function t(key: string): string {
		void _rv;
		return _t(key);
	}

	let { children }: { children: Snippet } = $props();
	// eslint-disable-next-line @typescript-eslint/no-explicit-any
	let DebugPanelComponent: any = $state(null);

	// ── Button ripple effect (delegated on document) ──
	function initButtonRipple() {
		if (!browser) return () => {};
		const isCoarsePointer = window.matchMedia('(hover: none) and (pointer: coarse)').matches;
		if (isCoarsePointer) return () => {};

		function handlePointerDown(e: PointerEvent) {
			if (e.pointerType === 'mouse' && e.button !== 0) return;
			const target = e.target as HTMLElement;
			const btn = target.closest(
				'button, .btn, a.button, .action-btn, .gauge-cta-btn, .sex-btn'
			) as HTMLElement | null;
			if (!btn) return;
			if (btn.matches('.notify-close, .lang-close, .dp-close')) return;
			// Don't ripple on disabled buttons
			if (btn.hasAttribute('disabled') || btn.hasAttribute('aria-disabled')) return;

			const rect = btn.getBoundingClientRect();
			const size = Math.max(rect.width, rect.height) * 2;
			const x = e.clientX - rect.left - size / 2;
			const y = e.clientY - rect.top - size / 2;

			const ripple = document.createElement('span');
			ripple.className = 'btn-ripple';
			ripple.style.cssText = `width:${size}px;height:${size}px;left:${x}px;top:${y}px;`;
			btn.appendChild(ripple);

			ripple.addEventListener('animationend', () => {
				ripple.remove();
			});
		}
		document.addEventListener('pointerdown', handlePointerDown, { passive: true });
		return () => document.removeEventListener('pointerdown', handlePointerDown);
	}

	// Night-cafe-10: the cold-load unlock door. Sealed health data plus
	// a locked session is the one state the app cannot think its way out
	// of, so the door is offered once per cold load after the storage
	// cache is warm. Dismissal is respected for the session.
	let showLedgerUnlock = $state(false);

	// PWA state
	let isOffline = $state(false);
	let updateNotifyDismissed = $state(false);
	let showUpdateNotify = $derived($pwaUpdateState.updateAvailable && !updateNotifyDismissed);

	onMount(() => {
		let cleanupFns: Array<() => void> = [];

		// Initialize IndexedDB storage layer + run localStorage migration if needed
		if (browser) {
			// v16.0 Observability: initialize logger session (dev-only)
			if (!import.meta.env.PROD) {
				import('#lib/utils/logger.ts').then(({ logger }) => {
					import('#lib/utils/trace.ts').then(({ getSessionTraceId }) => {
						logger.info('app', 'bootstrap', `Session started — trace ${getSessionTraceId()}`);
					});
				});
				import('#lib/utils/dev-diagnostics.ts').then(({ initDevDiagnostics }) =>
					initDevDiagnostics()
				);
				import('#lib/components/DebugPanel.svelte').then((mod) => {
					DebugPanelComponent = mod.default;
				});
			}
			void initStorage().then(() => {
				// Offer the door only when a sealed-and-locked ledger is real.
				setTimeout(() => {
					showLedgerUnlock = detectLockedSealedLedger();
				}, 500);
			});
			// Eviction resistance: mark the ledger origin persistent so disk
			// pressure cannot silently evict IndexedDB + localStorage.
			void requestStoragePersistence();

			// Button ripple micro-interaction
			cleanupFns.push(initButtonRipple());
		}

		// Vercel telemetry is client-only. Keeping this in the Svelte layout avoids
		// generating an empty universal +layout.ts route chunk during production builds.
		if (import.meta.env.PROD && __IS_VERCEL_DEPLOYMENT__) {
			Promise.all([
				import('@vercel/speed-insights/sveltekit'),
				import('@vercel/analytics/sveltekit')
			])
				.then(([{ injectSpeedInsights }, { injectAnalytics }]) => {
					injectSpeedInsights();
					injectAnalytics({ mode: 'production' });
				})
				.catch((err) => {
					warnDevOnce('layout', 'vercelTelemetry', 'Vercel telemetry injection failed', err);
				});
		}

		// Register service worker for caching (only in production)
		if (browser && 'serviceWorker' in navigator && import.meta.env.PROD) {
			navigator.serviceWorker
				.register('/service-worker.js', { type: 'module' })
				.then((registration) => bindPwaUpdateRegistration(registration))
				.catch((err) => {
					warnDevOnce('layout', 'serviceWorker', 'Service worker registration failed', err);
				});
		}

		// PWA: install prompt handler
		if (browser) {
			hydratePwaInstallState();
			const handleBeforeInstall = (e: Event) => registerPwaInstallPrompt(e);
			const handleAppInstalled = () => markPwaInstalled();
			window.addEventListener('beforeinstallprompt', handleBeforeInstall);
			window.addEventListener('appinstalled', handleAppInstalled);
			cleanupFns.push(() => {
				window.removeEventListener('beforeinstallprompt', handleBeforeInstall);
			});
			cleanupFns.push(() => window.removeEventListener('appinstalled', handleAppInstalled));

			// Online/offline detection
			const handleOnline = () => {
				isOffline = false;
			};
			const handleOffline = () => {
				isOffline = true;
			};
			window.addEventListener('online', handleOnline);
			window.addEventListener('offline', handleOffline);
			cleanupFns.push(() => window.removeEventListener('online', handleOnline));
			cleanupFns.push(() => window.removeEventListener('offline', handleOffline));
			isOffline = !navigator.onLine;

			const updateCheckTimer = setTimeout(() => {
				// The automatic upstream check is a third-party GET; keep it to
				// at most one attempt per the recorded throttle window per
				// device. Manual checks (About) and service-worker-driven
				// confirmations never throttle. A failed or offline attempt is
				// not recorded, so the next load retries instead of blinding
				// the check for the whole window.
				let lastChecked: number | null;
				try {
					const raw = localStorage.getItem('bmi.updateCheckAt');
					lastChecked = raw === null ? null : Number(raw);
				} catch {
					lastChecked = null;
				}
				if (!shouldRunAutoUpdateCheck(lastChecked, Date.now())) return;
				void checkForPwaUpdate('auto')
					.then((result) => {
						if (result.status === 'up-to-date' || result.status === 'update-available') {
							try {
								localStorage.setItem('bmi.updateCheckAt', String(Date.now()));
							} catch {
								// Storage unavailable: the check degrades to per-load.
							}
						}
					})
					.catch(() => {});
			}, 3000);
			cleanupFns.push(() => clearTimeout(updateCheckTimer));
		}

		// B-3: Set canonical URL from current location
		if (browser) {
			canonicalUrl = window.location.origin + window.location.pathname;
			const onHashChange = () => {
				canonicalUrl = window.location.origin + window.location.pathname + window.location.hash;
			};
			window.addEventListener('hashchange', onHashChange);
			cleanupFns.push(() => window.removeEventListener('hashchange', onHashChange));
		}

		// B-1: Web Vitals observer (LCP, CLS, INP)
		if (browser && 'PerformanceObserver' in window) {
			try {
				const performanceObservers: PerformanceObserver[] = [];
				const observe = (type: string, callback: (entry: PerformanceEntry) => void) => {
					try {
						const po = new PerformanceObserver((list) => {
							for (const entry of list.getEntries()) callback(entry);
							po.disconnect();
						});
						po.observe({ type, buffered: true });
						performanceObservers.push(po);
					} catch (err) {
						warnDevOnce('layout', 'WebVitals', `Metric '${type}' not supported`, err);
					}
				};
				cleanupFns.push(() => performanceObservers.forEach((po) => po.disconnect()));

				// Web Vitals observation (silent in production)
				observe('largest-contentful-paint', () => {
					/* LCP tracked silently */
				});
				observe('layout-shift', () => {
					/* CLS tracked silently */
				});

				// INP: only supported in Chromium 123+ behind flag; skip if unsupported
				if (PerformanceObserver.supportedEntryTypes?.includes('interaction-to-next-paint')) {
					observe('interaction-to-next-paint', () => {
						/* INP tracked silently */
					});
				}
			} catch (err) {
				warnDevOnce('layout', 'WebVitals', 'PerformanceObserver failed', err);
			}
		}

		return () => {
			cleanupFns.forEach((fn) => fn());
		};
	});

	// B-3: Dynamic og:url
	let canonicalUrl = $state('');
</script>

<svelte:head>
	{#if canonicalUrl}
		<link rel="canonical" href={canonicalUrl} />
		<meta property="og:url" content={canonicalUrl} />
		<meta name="twitter:url" content={canonicalUrl} />
	{/if}
</svelte:head>

<div class="main-content">
	{@render children()}
</div>

<!-- Offline Badge -->
{#if isOffline}
	<div class="pwa-offline-badge" transition:fade={{ duration: 250 }}>
		<WifiOff size={14} aria-hidden="true" />
		<span>{t('pwa.offline')}</span>
	</div>
{/if}

{#if showUpdateNotify}
	<NotifyFloat
		show={showUpdateNotify}
		type="success"
		message={t('pwa.update_available')}
		buttonText={t('pwa.update_now')}
		onContinue={() => {
			updateNotifyDismissed = true;
			applyPwaUpdate();
		}}
		onCancel={() => {
			updateNotifyDismissed = true;
		}}
		onClose={() => {
			updateNotifyDismissed = true;
		}}
	/>
{/if}

{#if showLedgerUnlock}
	<UnlockLedgerFloat
		show={showLedgerUnlock}
		onUnlocked={() => {
			showLedgerUnlock = false;
		}}
		onDismiss={() => {
			showLedgerUnlock = false;
		}}
	/>
{/if}

<!-- v16.0 Observability: Debug Panel (dev-only, lazy-loaded) -->
{#if DebugPanelComponent}
	{@const Panel = DebugPanelComponent}
	<Panel />
{/if}

<style>
	.main-content {
		position: relative;
		z-index: var(--z-content);
	}

	/* Offline Badge */
	.pwa-offline-badge {
		position: fixed;
		top: 0.5rem;
		right: 0.5rem;
		z-index: var(--z-fab);
		display: inline-flex;
		align-items: center;
		gap: 0.3rem;
		padding: 0.25rem 0.6rem;
		border-radius: var(--radius-pill);
		background: var(--darkred-85);
		backdrop-filter: blur(8px);
		color: var(--stellar-white);
		font-size: 0.72rem;
		font-weight: 600;
		text-transform: uppercase;
		letter-spacing: 0.06em;
		pointer-events: none;
	}
</style>
