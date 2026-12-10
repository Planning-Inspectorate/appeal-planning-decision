const { isEnforcementChildLinkedAppeal } = require('@pins/common/src/lib/linked-appeals');
const { GROUP_C_PROCESS_CODES } = require('@pins/common/src/database/data-static');

/**
 * @typedef {import("./appeals-view").AppealViewModel} AppealViewModel
 * @param {AppealViewModel} appeal
 * @returns {AppealViewModel["status"]}
 */
exports.getAppealStatus = (appeal) => {
	if (appeal.caseDecisionOutcomeDate) {
		return 'decided';
	} else if (
		appeal.interestedPartyRepsDueDate &&
		new Date(appeal.interestedPartyRepsDueDate) > new Date() &&
		!isEnforcementChildLinkedAppeal(appeal) &&
		!GROUP_C_PROCESS_CODES.includes(appeal.appealTypeCode)
	) {
		return 'open';
	}
	return 'closed';
};
