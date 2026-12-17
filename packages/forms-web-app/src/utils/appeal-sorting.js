const {
	sortByDateFieldDesc,
	sortByCaseDecisionDate,
	sortByCaseReference
} = require('@pins/common/src/lib/appeal-sorting');
const { GROUP_C_PROCESS_CODES } = require('@pins/common/src/database/data-static');

/**
 * @typedef {import('appeals-service-api').Api.AppealCaseDetailed} AppealCaseDetailed
 */

/**
 * @param {AppealCaseDetailed[]} appeals
 * @returns {AppealCaseDetailed[]}
 */
const getOpenAppeals = (appeals) => {
	const currentDate = new Date();
	// only include appeals with interestedPartyRepsDueDate set and not Group C.
	return appeals.filter(
		(appeal) =>
			!GROUP_C_PROCESS_CODES.includes(appeal.appealTypeCode) &&
			appeal.interestedPartyRepsDueDate &&
			new Date(appeal.interestedPartyRepsDueDate) > currentDate
	);
};

/**
 * @param {AppealCaseDetailed[]} appeals
 * @returns {AppealCaseDetailed[]}
 */
const getClosedAppeals = (appeals) => {
	const currentDate = new Date();
	// include Group C appeals and appeals with interestedPartyRepsDueDate not set or in the past.
	return appeals.filter(
		(appeal) =>
			GROUP_C_PROCESS_CODES.includes(appeal.appealTypeCode) ||
			!appeal.interestedPartyRepsDueDate ||
			new Date(appeal.interestedPartyRepsDueDate) < currentDate
	);
};

/**
 * @typedef {function(AppealCaseDetailed, AppealCaseDetailed): number} AppealSorter
 */

/** @type {AppealSorter} */
const sortByInterestedPartyRepsDueDate = sortByDateFieldDesc('interestedPartyRepsDueDate');

module.exports = {
	getOpenAppeals,
	getClosedAppeals,
	sortByInterestedPartyRepsDueDate,
	sortByCaseReference,
	sortByCaseDecisionDate
};
