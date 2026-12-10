const { caseTypeNameWithDefault } = require('./format-case-type');
const { CASE_TYPES } = require('../database/data-static');

describe('format-case-type:', () => {
	describe('caseTypeNameWithDefault', () => {
		it('returns empty string for falsy values', () => {
			expect(caseTypeNameWithDefault('')).toEqual('');
			expect(caseTypeNameWithDefault(null)).toEqual('');
			expect(caseTypeNameWithDefault(undefined)).toEqual('');
		});

		it('returns empty string for unknown case type', () => {
			expect(caseTypeNameWithDefault('not a real case type')).toEqual('');
		});

		const CASE_TYPES_ARRAY = Object.values(CASE_TYPES);
		it.each([CASE_TYPES_ARRAY])('looks up case type: %s', async (caseType) => {
			expect(caseTypeNameWithDefault(caseType.processCode)).toEqual(caseType.type);
		});

		it.each([
			[CASE_TYPES.G.processCode, CASE_TYPES.G.type],
			[CASE_TYPES.L.processCode, CASE_TYPES.L.type],
			[CASE_TYPES.Q.processCode, CASE_TYPES.Q.type],
			[CASE_TYPES.TPO.processCode, CASE_TYPES.TPO.type],
			[CASE_TYPES.TRN.processCode, CASE_TYPES.TRN.type],
			[CASE_TYPES.HH.processCode, CASE_TYPES.HH.type],
			[CASE_TYPES.HR.processCode, CASE_TYPES.HR.type],
			[CASE_TYPES.ENV.processCode, CASE_TYPES.ENV.type]
		])('maps Group C processCode %s to display name %s', (code, expectedName) => {
			expect(caseTypeNameWithDefault(code)).toEqual(expectedName);
		});
	});
});
