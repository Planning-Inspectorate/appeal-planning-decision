const {
	formatSiteAccessDetails,
	formatSiteSafetyRisks,
	formatLPAProcedurePreference
} = require('./format-questionnaire-details');

describe('format-questionnaire-details', () => {
	describe('formatSiteAccessDetails', () => {
		it('returns siteAccessDetails index 1 string if it exists', () => {
			const resultIndex0Empty = formatSiteAccessDetails({
				siteAccessDetails: ['', 'lpa access details']
			});
			const resultAllIndexesPopulated = formatSiteAccessDetails({
				siteAccessDetails: ['appellant access details', 'lpa access details']
			});
			expect(resultIndex0Empty).toEqual('lpa access details');
			expect(resultAllIndexesPopulated).toEqual('lpa access details');
		});
		it('returns empty string if siteAccessDetails index 1 is empty', () => {
			const resultIndex1Empty = formatSiteAccessDetails({
				siteAccessDetails: ['appellant access details', '']
			});
			const resultAllIndexesEmpty = formatSiteAccessDetails({ siteAccessDetails: ['', ''] });
			expect(resultIndex1Empty).toEqual('');
			expect(resultAllIndexesEmpty).toEqual('');
		});
	});

	describe('formatSiteSafetyRisks', () => {
		it('returns string of "Yes" plus siteSafetyDetails index 1 string', () => {
			const resultIndex0Empty = formatSiteSafetyRisks({
				siteSafetyDetails: ['', 'lpa safety details']
			});
			const resultAllIndexesPopulated = formatSiteSafetyRisks({
				siteSafetyDetails: ['appellant safety details', 'lpa safety details']
			});
			expect(resultIndex0Empty).toEqual('Yes\nlpa safety details');
			expect(resultAllIndexesPopulated).toEqual('Yes\nlpa safety details');
		});
		it('returns no if siteSafetyDetails index 1 is empty', () => {
			const resultIndex1Empty = formatSiteSafetyRisks({
				siteSafetyDetails: ['appellant safety details', '']
			});
			const resultAllIndexesEmpty = formatSiteSafetyRisks({ siteSafetyDetails: ['', ''] });
			expect(resultIndex1Empty).toEqual('No');
			expect(resultAllIndexesEmpty).toEqual('No');
		});
	});

	describe('formatLPAProcedurePreference', () => {
		// NOTE - lpa cannot select WRITTEN_PART_1 or WRITTEN_PART_2
		it("returns formatted string for lpa preference for 'written' procedure", () => {
			const result = formatLPAProcedurePreference({
				lpaProcedurePreference: 'written'
			});
			expect(result).toEqual('Written representations');
		});

		it("returns formatted string for lpa preference for 'hearing' procedure - no details", () => {
			const result = formatLPAProcedurePreference({
				lpaProcedurePreference: 'hearing',
				lpaProcedurePreferenceDetails: undefined
			});
			expect(result).toEqual('Hearing');
		});

		it("returns formatted string for lpa preference for 'hearing' procedure - with details", () => {
			const result = formatLPAProcedurePreference({
				lpaProcedurePreference: 'hearing',
				lpaProcedurePreferenceDetails: 'Test reasons'
			});
			expect(result).toEqual('Hearing\nTest reasons');
		});

		it("returns formatted string for lpa preference for 'inquiry' procedure - no details, no duration", () => {
			const result = formatLPAProcedurePreference({
				lpaProcedurePreference: 'inquiry',
				lpaProcedurePreferenceDetails: undefined
			});
			expect(result).toEqual('Inquiry');
		});

		it("returns formatted string for lpa preference for 'inquiry' procedure - no details, with duration", () => {
			const result = formatLPAProcedurePreference({
				lpaProcedurePreference: 'inquiry',
				lpaProcedurePreferenceDetails: undefined,
				lpaProcedurePreferenceDuration: 2
			});
			expect(result).toEqual('Inquiry\nExpected duration: 2 days');
		});

		it("returns formatted string for lpa preference for 'inquiry' procedure - with details, no duration", () => {
			const result = formatLPAProcedurePreference({
				lpaProcedurePreference: 'inquiry',
				lpaProcedurePreferenceDetails: 'Test reasons'
			});
			expect(result).toEqual('Inquiry\nTest reasons');
		});

		it("returns formatted string for lpa preference for 'inquiry' procedure - with details and duration", () => {
			const result = formatLPAProcedurePreference({
				lpaProcedurePreference: 'inquiry',
				lpaProcedurePreferenceDetails: 'Test reasons',
				lpaProcedurePreferenceDuration: 2
			});
			expect(result).toEqual('Inquiry\nTest reasons\nExpected duration: 2 days');
		});

		it('returns an empty string if no lpa procedure preference procedure', () => {
			const result = formatLPAProcedurePreference({});
			expect(result).toEqual('');
		});

		it('returns an empty string for an invalid lpa procedure preference procedure', () => {
			const result = formatLPAProcedurePreference({
				lpaProcedurePreference: 'invalid'
			});
			expect(result).toEqual('');
		});
	});
});
