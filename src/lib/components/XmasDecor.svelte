<script module lang="ts">
	// Tannenzweig mit Christbaumkugel, leiser Dauerschnee und eine wachsende Schneedecke im
	// Kopf der Startseite. Rein dekorativ: aria-hidden, keine Pointer-Events, nur
	// transform/opacity animiert (läuft auf der GPU; im Hintergrund pausiert der Browser).

	type Pt = { x: number; y: number };

	// Zweig als quadratische Bézierkurve: kommt rechts oben (über der Glocke) von außerhalb
	// herein und läuft nach links aus. Das SVG sitzt 18 px unter der Oberkante (`.branch`),
	// weil iOS ab 26 (Liquid Glas) die obersten ~16 px unter der Statusleiste weichzeichnet.
	// Damit ist der Platz knapp, in Kopf-Koordinaten (vermessen am iPhone, 375 und 393 pt):
	// Nadeln in Mitte und links ab y≈17, über dem Glockensymbol (ab y≈33) bis y≈32; nur die
	// Ecke rechts oben ragt in den Verlauf, dort kommt der Zweig ohnehin von außen. Die
	// Kugel hängt in der Lücke zwischen Titelende (375 pt: Breite − 85) und Glocke
	// (Breite − 48), auch mit Pendelausschlag. Kurve, Nadellänge oder Aufhängepunkt nur
	// zusammen mit diesen Maßen ändern.
	const P0: Pt = { x: 150, y: -8 };
	const P1: Pt = { x: 95, y: 13 };
	const P2: Pt = { x: 12, y: 7 };

	function at(t: number): Pt {
		const u = 1 - t;
		return {
			x: u * u * P0.x + 2 * u * t * P1.x + t * t * P2.x,
			y: u * u * P0.y + 2 * u * t * P1.y + t * t * P2.y
		};
	}
	function tangent(t: number): Pt {
		const x = 2 * (1 - t) * (P1.x - P0.x) + 2 * t * (P2.x - P1.x);
		const y = 2 * (1 - t) * (P1.y - P0.y) + 2 * t * (P2.y - P1.y);
		const len = Math.hypot(x, y);
		return { x: x / len, y: y / len };
	}
	const f = (n: number) => n.toFixed(1);

	// Nadeln in drei Grüntönen, schräg zur Spitze hin, zur Spitze hin kürzer. Winkel und
	// Länge leicht unregelmäßig, dazu eine dunklere hintere Lage – sonst wirkt der Zweig wie
	// ein Kamm. Index 0 = hinten (dunkel), 1–2 = vorne.
	const needles: [string, string, string] = ['', '', ''];
	{
		const jitter = (i: number, k: number) => (((i * 37 + k * 11) % 17) / 16 - 0.5) * 2; // -1…1
		const needle = (t: number, side: number, len: number, angle: number, layer: number) => {
			const p = at(t);
			const d = tangent(t);
			const a = side * angle;
			const nx = d.x * Math.cos(a) - d.y * Math.sin(a);
			const ny = d.x * Math.sin(a) + d.y * Math.cos(a);
			needles[layer] += `M${f(p.x)} ${f(p.y)}L${f(p.x + nx * len)} ${f(p.y + ny * len)}`;
		};
		let i = 0;
		for (let t = 0.03; t <= 0.99; t += 0.019, i++) {
			const base = 9.5 - 3.5 * t;
			for (const side of [1, -1]) {
				// hintere Lage: steiler, kürzer
				needle(t + 0.009, side, base * 0.8, 1.2 + 0.12 * jitter(i, side), 0);
				// vordere Lage
				needle(
					t,
					side,
					base + 1.6 * jitter(i, side + 2),
					0.85 + 0.18 * jitter(i, side + 4),
					1 + (i % 2)
				);
			}
		}
	}
	const stem = `M${P0.x} ${P0.y}Q${P1.x} ${P1.y} ${P2.x} ${P2.y}`;
	const hook = at(0.6); // Aufhängepunkt der Kugel: zwischen Titelende und Glocke
	// Unter 372 px Breite rückt das Titelende an die Glocke heran (360 dp: Breite − 70,
	// 320 pt: gekürzter Titel bis Breite − 68). Dann hängt eine kleinere Kugel weiter rechts.
	const hookNarrow = at(0.55);
	const hookStyle =
		`--hook:translate(${f(hook.x)}px,${f(hook.y)}px);` +
		`--hook-narrow:translate(${f(hookNarrow.x)}px,${f(hookNarrow.y)}px) scale(0.78)`;

	// Schneeflocken: feste Pseudozufallsfolge, damit das Bild bei jedem Start gleich ruhig wirkt.
	function rng(seed: number) {
		return () => {
			seed = (seed * 1664525 + 1013904223) % 4294967296;
			return seed / 4294967296;
		};
	}
	const r = rng(2026);
	const flakes = Array.from({ length: 20 }, (_, i) => ({
		x: 16 + r() * 82, // % der Breite – links bleibt das Lions-Emblem frei (Markenvorgabe)
		size: i % 4 === 0 ? 9 + r() * 3 : 3 + r() * 3.5,
		crystal: i % 4 === 0,
		dur: 5.5 + r() * 3.5,
		phase: r(), // Anteil der Dauer, um den die Flocke versetzt startet
		drift: (r() - 0.5) * 24
	}));

	// Schneedecke auf der Unterkante: erst eine dünne Schicht, daraus flache Hügel.
	// Höhen in px (viewBox 400 × 14, horizontal gestreckt); die Titelschrift endet
	// etwa 17 px über der Unterkante, die Hügel bleiben darunter.
	const VB_W = 400;
	const VB_H = 14;
	function smooth(points: [number, number][]): string {
		const pts = points.map(([x, h]) => ({ x, y: VB_H - h }));
		let d = `M0 ${VB_H}L${pts[0].x} ${f(pts[0].y)}`;
		for (let k = 0; k < pts.length - 1; k++) {
			const p0 = pts[k - 1] ?? pts[k];
			const p1 = pts[k];
			const p2 = pts[k + 1];
			const p3 = pts[k + 2] ?? p2;
			const c1 = { x: p1.x + (p2.x - p0.x) / 6, y: p1.y + (p2.y - p0.y) / 6 };
			const c2 = { x: p2.x - (p3.x - p1.x) / 6, y: p2.y - (p3.y - p1.y) / 6 };
			d += `C${f(c1.x)} ${f(c1.y)} ${f(c2.x)} ${f(c2.y)} ${f(p2.x)} ${f(p2.y)}`;
		}
		return `${d}L${VB_W} ${VB_H}Z`;
	}
	const groundPath = smooth([
		[0, 2.2],
		[80, 2.8],
		[160, 2.3],
		[240, 2.9],
		[320, 2.4],
		[400, 2.7]
	]);
	const hillsPath = smooth([
		[0, 5],
		[30, 12.5],
		[64, 4.5],
		[98, 8.5],
		[134, 3.5],
		[174, 11],
		[214, 4],
		[254, 7.5],
		[294, 3.5],
		[334, 13],
		[368, 6],
		[400, 9]
	]);
	// Zeitplan der Schneedecke in Sekunden ab App-Start.
	const GROUND = { start: 2, dur: 15 };
	const HILLS = { start: 12, dur: 60 }; // nach gut 1 Minute fertig, danach kein Wachstum

	// Für „Bewegung reduzieren“: Schneedecke fertig, dazu ein paar ruhende Kristalle auf
	// freien Flächen (in % des Kopfbereichs).
	const resting = [
		{ x: 3, y: 8, size: 8 }, // oben links, über dem Emblem
		{ x: 37, y: 10, size: 7 }, // hinter „LIONS CLUB“
		{ x: 56, y: 26, size: 8 } // über dem Titel, links vom Zweig (rechts hängt die Kugel)
	];

	/**
	 * Gemeinsame Uhr für alle Animationen, gezählt ab dem ersten Öffnen der Startseite in
	 * dieser App-Sitzung. Kommt man von einer anderen Seite zurück, laufen Schnee und
	 * Schneedecke über negative `animation-delay` dort weiter, wo sie waren.
	 */
	let appStart: number | null = null;
</script>

<script lang="ts">
	import { onMount } from 'svelte';
	import { dev } from '$app/environment';
	import { isChristmasSeason, previewForced, readDecorEnabled } from '$lib/seasonal';

	let visible = $state(false);
	let reduced = $state(false);
	let elapsed = $state(0); // Sekunden seit dem ersten Öffnen in dieser Sitzung

	onMount(() => {
		visible = (isChristmasSeason(new Date()) || (dev && previewForced())) && readDecorEnabled();
		if (!visible) return;
		reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
		appStart ??= performance.now();
		elapsed = (performance.now() - appStart) / 1000;
	});

	/** animation-delay relativ zur gemeinsamen Uhr (negativ = schon im Gange). */
	const delay = (startSec: number) => `${(startSec - elapsed).toFixed(2)}s`;
</script>

{#if visible}
	<div class="xmas" aria-hidden="true">
		<svg class="defs" width="0" height="0">
			<defs>
				<symbol id="xmas-crystal" viewBox="-6 -6 12 12">
					<g stroke="currentColor" stroke-width="1.1" stroke-linecap="round" fill="none">
						<path d="M0 -5.5V5.5M-4.8 -2.75L4.8 2.75M-4.8 2.75L4.8 -2.75" />
						<path
							d="M-1.4 -4.2L0 -3L1.4 -4.2M-1.4 4.2L0 3L1.4 4.2M-4.3 -0.9L-2.6 -1.5L-2.9 -3.2M4.3 0.9L2.6 1.5L2.9 3.2M-4.3 0.9L-2.6 1.5L-2.9 3.2M4.3 -0.9L2.6 -1.5L2.9 -3.2"
						/>
					</g>
				</symbol>
				<radialGradient id="xmas-ball" cx="0.36" cy="0.32" r="0.75">
					<stop offset="0" stop-color="#4f7fcf" />
					<stop offset="0.45" stop-color="#1e4fa3" />
					<stop offset="1" stop-color="#0f2f66" />
				</radialGradient>
				<linearGradient id="xmas-snow" x1="0" x2="0" y1="0" y2="1">
					<stop offset="0" stop-color="#ffffff" />
					<stop offset="1" stop-color="#e2eaf6" />
				</linearGradient>
				<linearGradient id="xmas-cap" x1="0" x2="1">
					<stop offset="0" stop-color="#856010" />
					<stop offset="0.5" stop-color="#d2a847" />
					<stop offset="1" stop-color="#856010" />
				</linearGradient>
			</defs>
		</svg>

		{#if reduced}
			<div class="snow">
				{#each resting as fl, i (i)}
					<svg class="resting" style="left:{fl.x}%;top:{fl.y}%;width:{fl.size}px;height:{fl.size}px"
						><use href="#xmas-crystal" /></svg
					>
				{/each}
			</div>
		{:else}
			<div class="snow">
				{#each flakes as fl, i (i)}
					{@const d = delay(fl.phase * fl.dur)}
					<span class="col" style="left:{fl.x}%;animation-duration:{fl.dur}s;animation-delay:{d}">
						<span
							class="flake"
							class:flake--dot={!fl.crystal}
							style="width:{fl.size}px;height:{fl.size}px;--drift:{fl.drift}px;animation-duration:{fl.dur}s;animation-delay:{d}"
						>
							{#if fl.crystal}<svg width="100%" height="100%"><use href="#xmas-crystal" /></svg
								>{/if}
						</span>
					</span>
				{/each}
			</div>
		{/if}

		<svg
			class="cover cover--ground"
			viewBox="0 0 {VB_W} {VB_H}"
			preserveAspectRatio="none"
			style="animation-duration:{GROUND.dur}s;animation-delay:{delay(GROUND.start)}"
		>
			<path d={groundPath} fill="url(#xmas-snow)" />
		</svg>
		<svg
			class="cover cover--hills"
			viewBox="0 0 {VB_W} {VB_H}"
			preserveAspectRatio="none"
			style="animation-duration:{HILLS.dur}s;animation-delay:{delay(HILLS.start)}"
		>
			<path
				d={hillsPath}
				fill="url(#xmas-snow)"
				stroke="#c3d2ea"
				stroke-width="1"
				vector-effect="non-scaling-stroke"
			/>
		</svg>

		<svg class="branch" viewBox="0 0 140 44" width="140" height="44">
			<!-- Faden + Kugel zuerst, damit der Zweig den Aufhänger überdeckt. -->
			<g class="hook" style={hookStyle} transform="translate({f(hook.x)} {f(hook.y)})">
				<g class="swing">
					<line x1="0" y1="0" x2="0" y2="2.5" stroke="#b98a22" stroke-width="1" />
					<path d="M-1.8 3.1a1.8 1.8 0 1 1 3.6 0" fill="none" stroke="#b98a22" stroke-width="0.9" />
					<rect x="-2.8" y="3.9" width="5.6" height="3.8" rx="0.8" fill="url(#xmas-cap)" />
					<circle cx="0" cy="16.3" r="9" fill="url(#xmas-ball)" />
					<path
						d="M-8.8 14.8Q0 17.7 8.8 14.8"
						fill="none"
						stroke="#d2a847"
						stroke-width="1"
						opacity="0.9"
					/>
					<ellipse
						cx="-3.1"
						cy="12.6"
						rx="2.6"
						ry="1.6"
						fill="#fff"
						opacity="0.55"
						transform="rotate(-30 -3.1 12.6)"
					/>
				</g>
			</g>
			<path d={stem} fill="none" stroke="#5a4129" stroke-width="2" stroke-linecap="round" />
			<path d={needles[0]} stroke="#1f3f29" stroke-width="1.9" stroke-linecap="round" />
			<path d={needles[1]} stroke="#2f5e42" stroke-width="2.1" stroke-linecap="round" />
			<path d={needles[2]} stroke="#3f7a53" stroke-width="2.1" stroke-linecap="round" />
		</svg>
	</div>
{/if}

<style>
	.xmas {
		position: absolute;
		inset: 0;
		overflow: hidden;
		pointer-events: none;
	}
	.defs {
		position: absolute;
	}

	/* Zweig knapp unter dem oberen Rand, rechts angeschnitten (über der Glocke). Nicht
	   höher setzen: iOS zeichnet den Streifen unter der Statusleiste weich (Maße oben). */
	.branch {
		position: absolute;
		top: 18px;
		right: 0;
		overflow: visible;
	}
	/* CSS-transform schlägt das transform-Attribut (das bleibt als Rückfall stehen). */
	.hook {
		transform: var(--hook);
	}
	@media (max-width: 371px) {
		.hook {
			transform: var(--hook-narrow);
		}
	}
	.swing {
		transform-origin: 0 0;
		animation: swing 5.5s cubic-bezier(0.37, 0, 0.63, 1) 0.4s both;
	}
	@keyframes swing {
		0% {
			transform: rotate(0deg);
		}
		10% {
			transform: rotate(9deg);
		}
		28% {
			transform: rotate(-6deg);
		}
		46% {
			transform: rotate(3.5deg);
		}
		64% {
			transform: rotate(-2deg);
		}
		82% {
			transform: rotate(0.8deg);
		}
		100% {
			transform: rotate(0deg);
		}
	}

	/* Schnee: die Spalte fällt (Höhe = Kopfbereich), die Flocke pendelt und blendet. */
	.snow {
		position: absolute;
		inset: 0;
	}
	.col {
		position: absolute;
		top: 0;
		height: 100%;
		animation-name: fall;
		animation-timing-function: linear;
		animation-iteration-count: infinite;
	}
	.flake {
		position: absolute;
		bottom: 0;
		left: 0;
		display: block;
		color: #9fb5da;
		animation-name: sway;
		animation-timing-function: ease-in-out;
		animation-iteration-count: infinite;
		animation-fill-mode: backwards;
	}
	.flake--dot {
		border-radius: 50%;
		background: #c2d2ec;
	}
	.resting {
		position: absolute;
		color: #9fb5da;
	}
	@keyframes fall {
		from {
			transform: translateY(-100%);
		}
		to {
			transform: translateY(0);
		}
	}
	@keyframes sway {
		0% {
			opacity: 0;
			transform: translateX(0);
		}
		12% {
			opacity: 1;
		}
		50% {
			transform: translateX(var(--drift));
		}
		85% {
			opacity: 1;
		}
		100% {
			opacity: 0;
			transform: translateX(0);
		}
	}

	/* Schneedecke: wächst von unten, bleibt dann stehen (fill-mode both). Sitzt auf der
	   Trennlinie des Kopfbereichs. */
	.cover {
		position: absolute;
		left: 0;
		bottom: 1px;
		width: 100%;
		height: 14px;
		transform-origin: 50% 100%;
		animation-timing-function: cubic-bezier(0.2, 0.6, 0.4, 1);
		animation-fill-mode: both;
	}
	.cover--ground {
		animation-name: cover-ground;
	}
	.cover--hills {
		animation-name: cover-hills;
	}
	@keyframes cover-ground {
		from {
			transform: scaleY(0);
		}
		to {
			transform: scaleY(1);
		}
	}
	@keyframes cover-hills {
		from {
			opacity: 0;
			transform: scaleY(0.25);
		}
		15% {
			opacity: 1;
		}
		to {
			opacity: 1;
			transform: scaleY(1);
		}
	}

	@media (prefers-reduced-motion: reduce) {
		.swing,
		.cover {
			animation: none;
		}
	}
</style>
