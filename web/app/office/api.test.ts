import { afterEach, describe, expect, it, vi } from "vitest";
import { formatDate, formatRs, rupeesInWords, officeApi, OfficeError } from "./api";
afterEach(() => vi.unstubAllGlobals());
describe('Pakistani account formatting', () => {
    it.each([[0, 'Zero'], [4500, 'Four Thousand Five Hundred'], [100000, 'One Lakh'], [412690, 'Four Lakh Twelve Thousand Six Hundred Ninety'], [10000000, 'One Crore'], [123456789, 'Twelve Crore Thirty Four Lakh Fifty Six Thousand Seven Hundred Eighty Nine']])('words %s', (n, expected) => expect(rupeesInWords(n)).toBe(expected));
    it('rounds commercial half rupees', () => expect(rupeesInWords('12.50')).toBe('Thirteen'));
    it('preserves decimal strings', () => { expect(formatRs('1234567.00')).toBe('Rs 1,234,567'); expect(formatRs('12.50')).toBe('Rs 12.50'); expect(formatRs('999999999999.99')).toBe('Rs 999,999,999,999.99'); });
    it('formats dates without timezone shifts', () => expect(formatDate('2026-11-05')).toBe('5 Nov 2026'));
});
describe('office API', () => {
    it('sends session cookies and the existing CSRF header', async () => { const fetcher = vi.fn().mockResolvedValue(new Response(JSON.stringify({ id: 1 }))); vi.stubGlobal('fetch', fetcher); await officeApi('customers/', { method: 'POST', body: JSON.stringify({ name: 'Ali' }) }, 'tok'); const [url, options] = fetcher.mock.calls[0]; expect(url).toBe('/api/office/customers/'); expect(options.credentials).toBe('include'); expect(options.headers.get('X-CSRF-Token')).toBe('tok'); });
    it('maps server field errors and duplicate IDs', async () => { vi.stubGlobal('fetch', vi.fn().mockResolvedValue(new Response(JSON.stringify({ error: 'Duplicate', fields: { name: ['Exists'] }, existing_id: 12 }), { status: 409 }))); try {
        await officeApi('customers/');
        throw new Error('Expected rejection');
    }
    catch (e) {
        expect(e).toBeInstanceOf(OfficeError);
        expect((e as OfficeError).fields.name).toEqual(['Exists']);
        expect((e as OfficeError).existingId).toBe(12);
    } });
    it('redirects expired sessions to sign in', async () => { const replace = vi.fn(); vi.stubGlobal('location', { pathname: '/accounts', search: '', replace }); vi.stubGlobal('fetch', vi.fn().mockResolvedValue(new Response('{}', { status: 401 }))); await expect(officeApi('customers/')).rejects.toThrow('Please sign in'); expect(replace).toHaveBeenCalledWith('/login?next=%2Faccounts'); });
    it('accepts successful deletion', async () => { vi.stubGlobal('fetch', vi.fn().mockResolvedValue(new Response(null, { status: 204 }))); expect(await officeApi('customers/1/', { method: 'DELETE' }, 'tok')).toBeUndefined(); });
});
