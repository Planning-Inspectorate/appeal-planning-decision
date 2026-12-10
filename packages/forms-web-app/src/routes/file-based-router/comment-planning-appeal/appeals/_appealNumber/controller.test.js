const { selectedAppeal } = require('./controller');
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
const {
	isChildLinkedAppeal,
	isEnforcementChildLinkedAppeal
} = require('@pins/common/src/lib/linked-appeals');
const { APPEAL_DOCUMENT_TYPE } = require('@planning-inspectorate/data-model');

jest.mock('#utils/appeal-status');
jest.mock('../../../../../utils/format-deadline-text');
jest.mock('../../../../../utils/format-comment-decided-data');
jest.mock('../../../../../utils/format-headline-text');
jest.mock('../../../../../utils/format-comment-inquiry-text');
jest.mock('../../../../../utils/format-comment-hearing-text');
jest.mock('@pins/common');
jest.mock('../../../../../services/department.service');
jest.mock('../../../../../services/interested-party.service');
jest.mock('@pins/common/src/lib/linked-appeals');

describe('selectedAppeal Controller Tests', () => {
	let req, res;

	const defaultLpa = { name: 'Local Planning Authority' };
	const defaultStatus = 'In Progress';
	const defaultHeadlineText = 'Headline Text';
	const defaultDeadlineText = 'Deadline Text';
	const defaultDecidedData = 'Decided Data';
	const defaultHeadlineData = 'Headline Data';

	beforeEach(() => {
		req = {
			params: { appealNumber: '12345' },
			appealCase: {
				caseReference: '12345',
				LPACode: 'LPA123',
				siteAddressPostcode: 'AB12 3CD',
				Events: [],
				Documents: []
			},
			appealsApiClient: {
				getDocumentsByCaseRef: jest.fn()
			}
		};
		res = {
			render: jest.fn()
		};

		getDepartmentFromCode.mockResolvedValue(defaultLpa);
		isChildLinkedAppeal.mockReturnValue(false);
		isEnforcementChildLinkedAppeal.mockReturnValue(false);
		getAppealStatus.mockReturnValue(defaultStatus);
		formatCommentHeadlineText.mockReturnValue(defaultHeadlineText);
		formatCommentDeadlineText.mockReturnValue(defaultDeadlineText);
		formatCommentDecidedData.mockReturnValue(defaultDecidedData);
		formatCommentInquiryText.mockReturnValue([]);
		formatCommentHearingText.mockReturnValue([]);
		formatHeadlineData.mockReturnValue(defaultHeadlineData);
	});

	afterEach(() => {
		jest.resetAllMocks();
	});

	it('should render the appeal page with formatted data - not child linked appeal', async () => {
		await selectedAppeal(req, res);

		expect(createInterestedPartySession).toHaveBeenCalledWith(req, '12345', 'AB12 3CD', {
			canComment: false
		});
		expect(getDepartmentFromCode).toHaveBeenCalledWith('LPA123');
		expect(req.appealsApiClient.getDocumentsByCaseRef).not.toHaveBeenCalled();
		expect(getAppealStatus).toHaveBeenCalledWith(req.appealCase);
		expect(formatCommentHeadlineText).toHaveBeenCalledWith('12345', defaultStatus);
		expect(formatCommentDeadlineText).toHaveBeenCalledWith(req.appealCase, defaultStatus);
		expect(formatCommentDecidedData).toHaveBeenCalledWith(req.appealCase, []);
		expect(formatCommentInquiryText).toHaveBeenCalledWith(req.appealCase.Events);
		expect(formatCommentHearingText).toHaveBeenCalledWith(
			req.appealCase.Events,
			req.appealCase.caseStatus
		);
		expect(formatHeadlineData).toHaveBeenCalledWith({
			caseData: req.appealCase,
			lpaName: defaultLpa.name
		});
		expect(res.render).toHaveBeenCalledWith('comment-planning-appeal/appeals/_appealNumber/index', {
			appeal: {
				...req.appealCase,
				status: defaultStatus,
				isGroupC: false,
				headlineText: defaultHeadlineText,
				deadlineText: defaultDeadlineText,
				decidedData: defaultDecidedData,
				inquiries: [],
				hearings: []
			},
			headlineData: defaultHeadlineData
		});
	});

	it('should render the appeal page with formatted data - child linked enforcement appeal', async () => {
		req.appealCase.linkedCases = [
			{
				leadCaseReference: 'testLeadRef',
				childCaseReference: '12345'
			}
		];

		const decisionDocumentTypes = [
			APPEAL_DOCUMENT_TYPE.APPELLANT_COSTS_DECISION_LETTER,
			APPEAL_DOCUMENT_TYPE.LPA_COSTS_DECISION_LETTER,
			APPEAL_DOCUMENT_TYPE.CASE_DECISION_LETTER
		];

		const decisionDocuments = [
			{
				id: '31c354b1-287b-4492-92d7-4e23e3aa211c',
				publishedDocumentURI: 'https://example.com/published/doc_002',
				filename: 'lpa-costs-doc.txt',
				documentType: 'lpaCostsDecisionLetter',
				datePublished: null,
				redacted: true,
				virusCheckStatus: 'scanned',
				published: true
			},
			{
				id: '31c354b1-287b-4492-92d7-4e23e3aa211e',
				publishedDocumentURI: 'https://example.com/published/doc_001',
				filename: 'cost-decision-doc.txt',
				documentType: 'appellantCostsDecisionLetter',
				datePublished: null,
				redacted: true,
				virusCheckStatus: 'scanned',
				published: true
			},
			{
				id: '41c354b1-287b-4492-92d7-4e23e3aa211e',
				publishedDocumentURI: 'https://example.com/published/doc_001',
				filename: 'cost-decision-doc.txt',
				documentType: 'appellantCostsDecisionLetter',
				datePublished: null,
				redacted: true,
				virusCheckStatus: 'scanned',
				published: false
			}
		];

		isChildLinkedAppeal.mockReturnValue(true);
		isEnforcementChildLinkedAppeal.mockReturnValue(true);
		req.appealsApiClient.getDocumentsByCaseRef.mockResolvedValue(decisionDocuments);

		await selectedAppeal(req, res);

		expect(createInterestedPartySession).toHaveBeenCalledWith(req, '12345', 'AB12 3CD', {
			canComment: false
		});
		expect(getDepartmentFromCode).toHaveBeenCalledWith('LPA123');
		expect(getAppealStatus).toHaveBeenCalledWith(req.appealCase);
		expect(req.appealsApiClient.getDocumentsByCaseRef).toHaveBeenCalledWith(
			'testLeadRef',
			decisionDocumentTypes
		);
		expect(formatCommentHeadlineText).toHaveBeenCalledWith('12345', defaultStatus);
		expect(formatCommentDeadlineText).toHaveBeenCalledWith(req.appealCase, defaultStatus);
		expect(formatCommentDecidedData).toHaveBeenCalledWith(req.appealCase, decisionDocuments);
		expect(formatCommentInquiryText).not.toHaveBeenCalled();
		expect(formatCommentHearingText).not.toHaveBeenCalled();
		expect(formatHeadlineData).toHaveBeenCalledWith({
			caseData: req.appealCase,
			lpaName: defaultLpa.name
		});
		expect(res.render).toHaveBeenCalledWith('comment-planning-appeal/appeals/_appealNumber/index', {
			appeal: {
				...req.appealCase,
				status: defaultStatus,
				isGroupC: false,
				headlineText: defaultHeadlineText,
				deadlineText: defaultDeadlineText,
				decidedData: defaultDecidedData,
				inquiries: [],
				hearings: []
			},
			headlineData: defaultHeadlineData
		});
	});

	it('should render successfully when LPA is undefined', async () => {
		getDepartmentFromCode.mockResolvedValue(undefined);

		await selectedAppeal(req, res);

		expect(formatHeadlineData).toHaveBeenCalledWith({
			caseData: req.appealCase,
			lpaName: undefined
		});
		expect(res.render).toHaveBeenCalledWith(
			'comment-planning-appeal/appeals/_appealNumber/index',
			expect.any(Object)
		);
	});

	it('should mark Group C appeal with isGroupC true and canComment false', async () => {
		req.appealCase.appealTypeCode = 'TPO';
		getAppealStatus.mockReturnValue('closed');

		await selectedAppeal(req, res);

		expect(createInterestedPartySession).toHaveBeenCalledWith(req, '12345', 'AB12 3CD', {
			canComment: false
		});
		expect(res.render).toHaveBeenCalledWith(
			'comment-planning-appeal/appeals/_appealNumber/index',
			expect.objectContaining({
				appeal: expect.objectContaining({
					isGroupC: true,
					status: 'closed'
				})
			})
		);
	});
});
