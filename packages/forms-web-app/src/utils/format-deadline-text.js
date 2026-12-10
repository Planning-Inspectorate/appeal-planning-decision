const { formatDateForDisplay } = require('@pins/common/src/lib/format-date');
const { GROUP_C_PROCESS_CODES } = require('@pins/common/src/database/data-static');

/**
 * @typedef {import("./appeals-view").AppealViewModel} AppealViewModel
 * @param {AppealViewModel} appeal
 * @param {string | undefined} status
 * @returns {string }
 */
exports.formatCommentDeadlineText = (appeal, status) => {
	if (GROUP_C_PROCESS_CODES.includes(appeal.appealTypeCode)) return '';
	if (!appeal.interestedPartyRepsDueDate) return '';

	const formattedDeadline = formatDateForDisplay(appeal.interestedPartyRepsDueDate, {
		format: 'd MMMM yyyy'
	});

	if (appeal.caseStatus === 'withdrawn') {
		return '';
	}

	switch (status) {
		case 'open':
			return `You can comment on this appeal until 11:59pm on ${formattedDeadline}.`;
		case 'closed':
			return `The deadline for comment was ${formattedDeadline}.`;
		default:
			return '';
	}
};
