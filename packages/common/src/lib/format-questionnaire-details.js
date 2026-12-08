const {
	APPEAL_CASE_PROCEDURE,
	APPEAL_EIA_ENVIRONMENTAL_IMPACT_SCHEDULE
} = require('@planning-inspectorate/data-model');
const { PROCEDURE_TYPES } = require('../database/data-static');

/**
 * @typedef {import("../client/appeals-api-client").AppealCaseDetailed} AppealCaseDetailed
 */

/**
 * @template T
 * @param {T} caseData
 * @param {keyof T} propertyName
 */
exports.formatYesOrNo = (caseData, propertyName) => boolToYesNo(caseData[propertyName]);

/**
 * if boolean then will return Yes/No string, otherwise empty string
 * @param {any} check
 * @returns {String}
 */
const boolToYesNo = (check) => {
	if (check === false) return 'No';
	if (check === true) return 'Yes';

	return '';
};

exports.boolToYesNo = boolToYesNo;

/**
 * @param {AppealCaseDetailed} caseData
 */
exports.formatDesignations = (caseData) => {
	if (!caseData.designatedSitesNames || caseData.designatedSitesNames.length === 0) {
		return 'No';
	}

	return caseData.designatedSitesNames.join('\n');
};

/**
 * @param {AppealCaseDetailed} caseData
 */
exports.formatSensitiveArea = (caseData) =>
	caseData.sensitiveAreaDetails ? `Yes\n${caseData.sensitiveAreaDetails ?? ''}` : 'No';

/**
 * @param {AppealCaseDetailed} caseData
 */
exports.formatEnvironmentalImpactSchedule = (caseData) => {
	if (
		caseData.environmentalImpactSchedule === APPEAL_EIA_ENVIRONMENTAL_IMPACT_SCHEDULE.SCHEDULE_1
	) {
		return 'Schedule 1';
	}

	if (
		caseData.environmentalImpactSchedule === APPEAL_EIA_ENVIRONMENTAL_IMPACT_SCHEDULE.SCHEDULE_2
	) {
		return 'Schedule 2';
	}

	return 'Other';
};

/**
 * @type {Object.<string, string>}
 */
const developmentDescriptions = {
	'agriculture-aquaculture': 'Agriculture and aquaculture',
	'change-extensions': 'Changes and extensions',
	'chemical-industry': 'Chemical industry',
	'energy-industry': 'Energy industry',
	'extractive-industry': 'Extractive industry',
	'food-industry': 'Food industry',
	'infrastructure-projects': 'Infrastructure projects',
	'mineral-industry': 'Mineral industry',
	'other-projects': 'Other projects',
	'production-processing-of-metals': 'Production and processing of metals',
	'rubber-industry': 'Rubber industry',
	'textile-industries': 'Textile, leather, wood and paper industries',
	'tourism-leisure': 'Tourism and leisure'
};

/**
 * @param {AppealCaseDetailed} caseData
 */
exports.formatDevelopmentDescription = (caseData) => {
	const key = caseData.developmentDescription;
	return key !== undefined && key in developmentDescriptions
		? developmentDescriptions[key]
		: 'None';
};

/**
 * @param {AppealCaseDetailed} caseData
 * @returns {string} safety details provided by LPA User
 */
exports.formatSiteSafetyRisks = (caseData) => {
	if (!caseData.siteSafetyDetails || !caseData.siteSafetyDetails[1]) return 'No';

	const details = caseData.siteSafetyDetails[1];

	return `Yes\n${details}`;
};

/**
 * @param {AppealCaseDetailed} caseData
 * @returns {string} access details provided by LPA User
 */
exports.formatSiteAccessDetails = (caseData) => {
	if (!caseData.siteAccessDetails || !caseData.siteAccessDetails[1]) return '';
	return caseData.siteAccessDetails[1];
};

/**
 * @param {AppealCaseDetailed} caseData
 */
exports.formatLPAProcedurePreference = (caseData) => {
	const { lpaProcedurePreference, lpaProcedurePreferenceDetails, lpaProcedurePreferenceDuration } =
		caseData;

	if (!lpaProcedurePreference || !(lpaProcedurePreference in PROCEDURE_TYPES)) {
		return '';
	}

	const procedureValueText = PROCEDURE_TYPES[lpaProcedurePreference].name;

	// LPA cannot select WRITTEN_PART_1 or WRITTEN_PART_2
	if (lpaProcedurePreference === APPEAL_CASE_PROCEDURE.WRITTEN) {
		return procedureValueText;
	} else {
		const valueText = [procedureValueText, lpaProcedurePreferenceDetails ?? '']
			.filter(Boolean)
			.join('\n');

		if (
			lpaProcedurePreference === APPEAL_CASE_PROCEDURE.INQUIRY &&
			lpaProcedurePreferenceDuration
		) {
			return `${valueText}\nExpected duration: ${lpaProcedurePreferenceDuration} days`;
		}
		return valueText;
	}
};

/**
 * @param {AppealCaseDetailed} caseData
 */
exports.formatConditions = (caseData) =>
	(caseData.newConditionDetails && `Yes\n${caseData.newConditionDetails ?? ''}`) || 'No';

/**
 * @param {AppealCaseDetailed} caseData
 */
exports.formatListOfDocumentsBeforeDecision = (caseData) => {
	if (caseData.listOfDocumentsBeforeDecision && caseData.listOfDocumentsBeforeDecision.length > 0) {
		return caseData.listOfDocumentsBeforeDecision.join('\n');
	}
	return 'No';
};
