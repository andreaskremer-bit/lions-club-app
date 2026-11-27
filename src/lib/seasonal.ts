// Saisonale Deko auf der Startseite (Weihnachten).
//
// Zeitraum: 1. Advent bis einschließlich 6. Januar, gerechnet in Europe/Berlin
// (gleiche Linie wie `lionsStartYear()` – sonst schaltete die Deko auf dem
// UTC-Server und auf einem Gerät im Ausland zu anderen Zeiten um).
//
// Abschalten pro Gerät über localStorage: eine reine Komfortfunktion, keine
// Personendaten, deshalb nicht im Logout-Wipe.

const BERLIN_DATE = new Intl.DateTimeFormat('en-US', {
	timeZone: 'Europe/Berlin',
	year: 'numeric',
	month: '2-digit',
	day: '2-digit'
});

/** Kalenderdatum in Europe/Berlin als `YYYY-MM-DD`. */
export function berlinDate(d: Date): string {
	const parts = BERLIN_DATE.formatToParts(d);
	const get = (type: string) => parts.find((p) => p.type === type)?.value ?? '';
	return `${get('year')}-${get('month')}-${get('day')}`;
}

/** 1. Advent eines Jahres (`YYYY-MM-DD`): der vierte Sonntag vor dem 25. Dezember. */
export function firstAdvent(year: number): string {
	const weekday = new Date(Date.UTC(year, 11, 25)).getUTCDay(); // 0 = Sonntag
	// 4. Advent = letzter Sonntag vor dem 25.12. (fällt der 25. auf einen Sonntag: der 18.)
	const fourthAdvent = 25 - (weekday === 0 ? 7 : weekday);
	return new Date(Date.UTC(year, 11, fourthAdvent - 21)).toISOString().slice(0, 10);
}

/** Liegt der Zeitpunkt zwischen 1. Advent und 6. Januar (jeweils einschließlich)? */
export function isChristmasSeason(d: Date): boolean {
	const today = berlinDate(d);
	const year = Number(today.slice(0, 4));
	if (today <= `${year}-01-06`) return true;
	return today >= firstAdvent(year);
}

const STORAGE_KEY = 'lions-deko-weihnachten';
const PREVIEW_KEY = 'lions-deko-vorschau';

/**
 * Nur für den Dev-Server (Aufrufer prüfen `dev`): `localStorage['lions-deko-vorschau'] = '1'`
 * zeigt die Deko auch außerhalb der Weihnachtszeit – zum Ansehen und für Screenshots.
 */
export function previewForced(): boolean {
	try {
		return localStorage.getItem(PREVIEW_KEY) === '1';
	} catch {
		return false;
	}
}

/** Deko auf diesem Gerät gewünscht? Standard: ja. */
export function readDecorEnabled(): boolean {
	try {
		return localStorage.getItem(STORAGE_KEY) !== 'aus';
	} catch {
		return true;
	}
}

export function setDecorEnabled(on: boolean): void {
	try {
		if (on) localStorage.removeItem(STORAGE_KEY);
		else localStorage.setItem(STORAGE_KEY, 'aus');
	} catch {
		// localStorage gesperrt (privates Fenster): dann gilt der Standard.
	}
}
