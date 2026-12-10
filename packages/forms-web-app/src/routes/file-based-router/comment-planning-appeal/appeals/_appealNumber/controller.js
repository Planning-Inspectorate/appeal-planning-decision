const { getAppealStatus } = require('#utils/appeal-status');
const { formatCommentDeadlineText } = require('../../../../../utils/format-deadline-text');
const { formatCommentDecidedData } = require('../../../../../utils/format-comment-decided-data');
const { formatCommentHeadlineText } = require('../../../../../utils/format-headline-text');
const { formatCommentInquiryText } = require('../../../../../utils/format-comment-inquiry-text');
const { formatCommentHearingText } = require('../../../../../utils/format-comment-hearing-text');
const { formatHeadlineData } = require('@pins/common');
const { getDepartmentFromCode } = require('../../../../../services/department.service');
const {
	createInterestedPartySession
} = require('../../../../../services/interested-party.service');
const { APPEAL_DOCUMENT_TYPE } = require('@planning-inspectorate/data-model');
const {
	isChildLinkedAppeal,
	isEnforcementChildLinkedAppeal
} = require('@pins/common/src/lib/linked-appeals');
const { GROUP_C_PROCESS_CODES } = require('@pins/common/src/database/data-static');

const decisionDocumentTypes = [
	APPEAL_DOCUMENT_TYPE.APPELLANT_COSTS_DECISION_LETTER,
	APPEAL_DOCUMENT_TYPE.LPA_COSTS_DECISION_LETTER,
	APPEAL_DOCUMENT_TYPE.CASE_DECISION_LETTER
];

/** @type {import('express').Handler} */
const selectedAppeal = async (req, res) => {
	/** @type {import('appeals-service-api').Api.AppealCaseDetailed} */
	const appeal = req.appealCase;

	const status = getAppealStatus(appeal);
	const isGroupC = GROUP_C_PROCESS_CODES.includes(appeal.appealTypeCode);

	createInterestedPartySession(req, appeal.caseReference, appeal.siteAddressPostcode, {
		canComment: !isGroupC && status === 'open'
	});

	const lpa = await getDepartmentFromCode(appeal.LPACode);
	const headlineData = formatHeadlineData({ caseData: appeal, lpaName: lpa?.name });

	const headlineText = formatCommentHeadlineText(appeal.caseReference, status);

	const deadlineText = formatCommentDeadlineText(appeal, status);

	const unfilteredDecisionDocuments = isChildLinkedAppeal(appeal)
		? await req.appealsApiClient.getDocumentsByCaseRef(
				// @ts-ignore
				appeal.linkedCases[0]?.leadCaseReference,
				decisionDocumentTypes
			)
		: appeal.Documents;

	const decidedData = formatCommentDecidedData(appeal, unfilteredDecisionDocuments);

	const isEnforcementChildLinked = isEnforcementChildLinkedAppeal(appeal);

	const inquiries =
		!isEnforcementChildLinked && appeal.Events ? formatCommentInquiryText(appeal.Events) : [];
	const hearings =
		!isEnforcementChildLinked && appeal.Events
			? formatCommentHearingText(appeal.Events, appeal.caseStatus)
			: [];

	res.render(`comment-planning-appeal/appeals/_appealNumber/index`, {
		appeal: {
			...appeal,
			status,
			isGroupC,
			headlineText,
			deadlineText,
			decidedData,
			inquiries,
			hearings
		},
		headlineData
	});
};

module.exports = { selectedAppeal };
