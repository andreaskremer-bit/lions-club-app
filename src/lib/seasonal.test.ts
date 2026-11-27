import { describe, expect, it } from 'vitest';
import { berlinDate, firstAdvent, isChristmasSeason } from './seasonal';

describe('firstAdvent', () => {
	it('liegt auf dem vierten Sonntag vor Weihnachten', () => {
		expect(firstAdvent(2026)).toBe('2026-11-29'); // 25.12. = Freitag
		expect(firstAdvent(2027)).toBe('2027-11-28'); // 25.12. = Samstag
		expect(firstAdvent(2023)).toBe('2023-12-03'); // 25.12. = Montag (spätester 1. Advent)
		expect(firstAdvent(2022)).toBe('2022-11-27'); // 25.12. = Sonntag (frühester 1. Advent)
	});

	it('ist immer ein Sonntag', () => {
		for (let y = 2024; y <= 2040; y++) {
			expect(new Date(`${firstAdvent(y)}T12:00:00Z`).getUTCDay()).toBe(0);
		}
	});
});

describe('berlinDate', () => {
	it('rechnet in Europe/Berlin, nicht in UTC', () => {
		expect(berlinDate(new Date('2026-11-28T23:30:00Z'))).toBe('2026-11-29'); // MEZ
		expect(berlinDate(new Date('2026-06-30T22:30:00Z'))).toBe('2026-07-01'); // MESZ
	});
});

describe('isChristmasSeason', () => {
	it('beginnt um Mitternacht (Berlin) am 1. Advent', () => {
		expect(isChristmasSeason(new Date('2026-11-28T22:59:59Z'))).toBe(false);
		expect(isChristmasSeason(new Date('2026-11-28T23:00:00Z'))).toBe(true);
	});

	it('läuft über den Jahreswechsel bis einschließlich 6. Januar', () => {
		expect(isChristmasSeason(new Date('2026-12-24T18:00:00Z'))).toBe(true);
		expect(isChristmasSeason(new Date('2027-01-01T10:00:00Z'))).toBe(true);
		expect(isChristmasSeason(new Date('2027-01-06T22:59:59Z'))).toBe(true);
		expect(isChristmasSeason(new Date('2027-01-06T23:00:00Z'))).toBe(false);
	});

	it('ist außerhalb der Zeit aus', () => {
		expect(isChristmasSeason(new Date('2026-11-20T12:00:00Z'))).toBe(false);
		expect(isChristmasSeason(new Date('2027-07-15T12:00:00Z'))).toBe(false);
		// 2023: 1. Advent erst am 3.12.
		expect(isChristmasSeason(new Date('2023-12-02T12:00:00Z'))).toBe(false);
		expect(isChristmasSeason(new Date('2023-12-03T12:00:00Z'))).toBe(true);
	});
});
