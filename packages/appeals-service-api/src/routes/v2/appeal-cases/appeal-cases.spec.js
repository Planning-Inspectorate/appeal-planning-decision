const { buildQueryString } = require('@pins/common/src/client/utils');
const {
	LISTED_RELATION_TYPES,
	CASE_RELATION_TYPES,
	CASE_TYPES
} = require('@pins/common/src/database/data-static');
const config = require('../../../configuration/config');
const {
	createTestAppealCase
} = require('../../../../__tests__/developer/fixtures/appeals-case-data');
const {
	exampleHASDataModel
} = require('../../../../__tests__/developer/fixtures/appeals-HAS-data-model');
const {
	exampleS78DataModel
} = require('../../../../__tests__/developer/fixtures/appeals-S78-data-model');
const {
	exampleS20DataModel
} = require('../../../../__tests__/developer/fixtures/appeals-S20-data-model');
const {
	exampleCasPlanningDataModel
} = require('../../../../__tests__/developer/fixtures/appeals-cas-planning-data-model');
const {
	exampleCasAdvertsDataModel
} = require('../../../../__tests__/developer/fixtures/appeals-cas-adverts-data-model');
const {
	exampleAdvertsDataModel
} = require('../../../../__tests__/developer/fixtures/appeals-adverts-data-model');
const {
	exampleEnforcementDataModel
} = require('../../../../__tests__/developer/fixtures/appeals-enforcement-data-model');
const {
	exampleLDCDataModel
} = require('../../../../__tests__/developer/fixtures/appeals-ldc-data-model');
const {
	exampleEnforcementListedDataModel
} = require('../../../../__tests__/developer/fixtures/appeals-enforcement-listed-data-model');
const { APPEAL_CASE_STATUS, SERVICE_USER_TYPE } = require('@planning-inspectorate/data-model');
const { APPEAL_USER_ROLES } = require('@pins/common/src/constants');

const { appendLinkedCasesForMultipleAppeals } = require('./service');
const { APPEAL_DOCUMENT_TYPE } = require('@planning-inspectorate/data-model');

/**
 * @param {Object} dependencies
 * @param {function(): import('@pins/database/src/client/client').PrismaClient} dependencies.getSqlClient
 * @param {function(string): void} dependencies.setCurrentSub
 * @param {function(string): void} dependencies.setCurrentLpa
 * @param {import('../index.test').NotifyClientMock} dependencies.mockNotifyClient
 * @param {import('supertest').Agent} dependencies.appealsApi
 */
module.exports = ({ getSqlClient, setCurrentSub, setCurrentLpa, mockNotifyClient, appealsApi }) => {
	const sqlClient = getSqlClient();

	/** @type {string[]} */
	let appealCaseIds = [];
	/** @type {number[]} */
	let appealCaseRelationshipIds = [];
	/** @type {string[]} */
	let serviceUserIds = [];

	let caseRef = 5555555;

	/**
	 * @param {string} lpaCode
	 * @param {string} postCode
	 * @param {boolean} casePublished
	 * @returns {import('@pins/database/src/client/client').Prisma.AppealCaseCreateInput}
	 */
	function appealCase(lpaCode, postCode, casePublished = true, caseStarted = false) {
		caseRef++;

		const appealCase = createTestAppealCase(
			caseRef.toString(),
			'HAS',
			lpaCode,
			postCode,
			casePublished,
			caseStarted
		);

		appealCase.Appeal = { create: {} };

		return appealCase;
	}

	const postCodes = ['BS1 6PM', 'BS1 6AA', 'BS1 6PO', 'BS1 6PP'];
	const LPAs = ['LPA1', 'LPA1a', 'LPA2', 'LPA2a', 'LPA3', 'LPA3a'];

	/** @type {import('@pins/database/src/client/client').Prisma.AppealCaseCreateInput[]} */
	const publishedTestCases = [
		appealCase('LPA1', 'BS1 6PM'),
		appealCase('LPA1', 'BS1 6AA', true, true),
		appealCase('LPA1', 'BS1 6PO'),
		appealCase('LPA1a', 'BS1 6PP'),
		appealCase('LPA1', 'BS1 6PP'),
		appealCase('LPA2', 'BS1 6PM'),
		appealCase('LPA2a', 'BS1 6AA'),
		appealCase('LPA2', 'BS1 6AA'),
		appealCase('LPA3', 'BS1 6PO'),
		appealCase('LPA3a', 'BS1 6PO')
	];

	/** @type {import('@pins/database/src/client/client').Prisma.AppealCaseCreateInput[]} */
	const notPublishedCases = [
		appealCase('LPA1', 'BS1 6PM', false),
		appealCase('LPA1', 'BS1 6AA', false),
		appealCase('LPA1', 'BS1 6PO', false),
		appealCase('LPA1a', 'BS1 6PP', false),
		appealCase('LPA1', 'BS1 6PP', false),
		appealCase('LPA2', 'BS1 6PM', false),
		appealCase('LPA2a', 'BS1 6AA', false),
		appealCase('LPA2', 'BS1 6AA', false),
		appealCase('LPA3', 'BS1 6PO', false),
		appealCase('LPA3a', 'BS1 6PO', false)
	];

	/** @type {import('@pins/database/src/client/client').Prisma.AppealCaseCreateInput[]} */
	const testCases = [...publishedTestCases, ...notPublishedCases];

	afterAll(async () => {
		await _clearSqlData();
	});

	describe('appeal-cases', () => {
		describe('list', () => {
			describe('validate request', () => {
				const tests = [
					{
						name: 'empty',
						params: {},
						want: {
							status: 400,
							errors: ['lpa-code || postcode is required']
						}
					},
					{
						name: 'invalid',
						params: { hello: 'world' },
						want: {
							status: 400,
							errors: ['lpa-code || postcode is required']
						}
					},
					{
						name: 'invalid bool',
						params: { postcode: 'BS1', 'decided-only': 'decided' },
						want: {
							status: 400,
							errors: ['decided-only must be true or false']
						}
					},
					{
						name: 'valid',
						params: { postcode: 'BS1', 'decided-only': 'true' },
						want: {
							status: 200
						}
					}
				];

				for (const { name, params, want } of tests) {
					it(name, async () => {
						const response = await appealsApi
							.get(`/api/v2/appeal-cases` + buildQueryString(params))
							.send();
						expect(response.status).toBe(want.status);
						expect(response.body.errors).toEqual(want.errors);
					});
				}
			});

			describe('by lpa code', () => {
				beforeAll(async () => {
					// seed cases
					for (const data of testCases) {
						await _createSqlAppealCase(data);
					}
				});
				afterAll(async () => {
					await _clearSqlData();
				});

				for (const lpa of LPAs) {
					it(`returns for ${lpa}`, async () => {
						setCurrentLpa(lpa);

						const response = await appealsApi
							.get(`/api/v2/appeal-cases` + buildQueryString({ 'lpa-code': lpa }))
							.send();
						expect(response.status).toBe(200);
						expect(response.body.length).toEqual(testCases.filter((c) => c.LPACode === lpa).length);
					});
				}

				it('returns users when with-appellant is true', async () => {
					const testCase = publishedTestCases[0];
					setCurrentLpa(testCase.LPACode);
					await _createSqlServiceUser({
						id: `usr_${testCase.caseReference}`,
						caseReference: testCase.caseReference,
						serviceUserType: SERVICE_USER_TYPE.APPELLANT,
						emailAddress: `${testCase.caseReference}@example.com`,
						firstName: 'Case',
						lastName: 'Owner'
					});

					const response = await appealsApi
						.get(
							`/api/v2/appeal-cases` +
								buildQueryString({
									'lpa-code': testCase.LPACode,
									'decided-only': 'false',
									'with-appellant': 'true'
								})
						)
						.send();

					expect(response.status).toBe(200);
					const returnedCase = response.body.find(
						(appeal) => appeal.caseReference === testCase.caseReference
					);
					expect(returnedCase?.users).toEqual(
						expect.arrayContaining([
							expect.objectContaining({
								caseReference: testCase.caseReference,
								serviceUserType: SERVICE_USER_TYPE.APPELLANT,
								firstName: 'Case',
								lastName: 'Owner'
							})
						])
					);
				});

				it(`400 if lpa code in query doesn't match token`, async () => {
					setCurrentLpa('invalidLpa');

					const response = await appealsApi
						.get(`/api/v2/appeal-cases` + buildQueryString({ 'lpa-code': LPAs[0] }))
						.send();
					expect(response.status).toBe(400);
				});
			});

			describe('by postcode', () => {
				beforeAll(async () => {
					// seed cases
					for (const data of testCases) {
						await _createSqlAppealCase(data);
					}
				});
				afterAll(async () => {
					await _clearSqlData();
				});

				for (const postCode of postCodes) {
					it(`returns for ${postCode}`, async () => {
						const response = await appealsApi
							.get(`/api/v2/appeal-cases` + buildQueryString({ postcode: postCode }))
							.send();
						expect(response.status).toBe(200);
						expect(response.body.length).toEqual(
							// only published cases
							publishedTestCases.filter((c) => c.siteAddressPostcode === postCode).length
						);
					});
				}

				it('returns users when with-appellant is true', async () => {
					const testCase = publishedTestCases[1];
					await _createSqlServiceUser({
						id: `usr_${testCase.caseReference}`,
						caseReference: testCase.caseReference,
						serviceUserType: SERVICE_USER_TYPE.APPELLANT,
						emailAddress: `${testCase.caseReference}@example.com`,
						firstName: 'Post',
						lastName: 'Code'
					});

					const response = await appealsApi
						.get(
							`/api/v2/appeal-cases` +
								buildQueryString({
									postcode: testCase.siteAddressPostcode,
									'decided-only': 'false',
									'with-appellant': 'true',
									isStarted: 'true'
								})
						)
						.send();

					expect(response.status).toBe(200);
					const returnedCase = response.body.find(
						(appeal) => appeal.caseReference === testCase.caseReference
					);
					expect(returnedCase?.users).toEqual(
						expect.arrayContaining([
							expect.objectContaining({
								caseReference: testCase.caseReference,
								serviceUserType: SERVICE_USER_TYPE.APPELLANT,
								firstName: 'Post',
								lastName: 'Code'
							})
						])
					);
				});

				it("doesn't return started cases in validation or ready_to_start", async () => {
					const validationCase = appealCase('LPA1', 'BS1 6AA', true, true);
					validationCase.CaseStatus = {
						connect: { key: APPEAL_CASE_STATUS.VALIDATION }
					};

					const readyToStartCase = appealCase('LPA1', 'BS1 6AA', true, true);
					readyToStartCase.CaseStatus = {
						connect: { key: APPEAL_CASE_STATUS.READY_TO_START }
					};

					await _createSqlAppealCase(validationCase);
					await _createSqlAppealCase(readyToStartCase);

					const response = await appealsApi
						.get(
							`/api/v2/appeal-cases` +
								buildQueryString({
									postcode: 'BS1 6AA',
									'decided-only': 'false',
									isStarted: 'true'
								})
						)
						.send();

					expect(response.status).toBe(200);
					expect(response.body).not.toEqual(
						expect.arrayContaining([
							expect.objectContaining({ caseReference: validationCase.caseReference })
						])
					);
					expect(response.body).not.toEqual(
						expect.arrayContaining([
							expect.objectContaining({ caseReference: readyToStartCase.caseReference })
						])
					);
				});
			});
		});

		describe('count', () => {
			describe('by lpa code', () => {
				beforeAll(async () => {
					// seed cases
					for (const data of testCases) {
						await _createSqlAppealCase(data);
					}
				});
				afterAll(async () => {
					await _clearSqlData();
				});

				for (const lpa of LPAs) {
					it(`returns count for ${lpa}`, async () => {
						const response = await appealsApi
							.get(`/api/v2/appeal-cases/count` + buildQueryString({ 'lpa-code': lpa }))
							.send();
						expect(response.status).toBe(200);
						expect(response.body).toEqual({
							count: testCases.filter((c) => c.LPACode === lpa).length
						});
					});
				}
			});
		});

		describe('get', () => {
			beforeAll(async () => {
				// seed cases
				for (const data of testCases) {
					await _createSqlAppealCase(data);
				}
			});
			afterAll(async () => {
				await _clearSqlData();
			});

			// only published cases
			for (const testCase of publishedTestCases) {
				it(`returns case for ${testCase.caseReference}`, async () => {
					const response = await appealsApi
						.get(`/api/v2/appeal-cases/` + testCase.caseReference)
						.send();
					expect(response.status).toBe(200);
					expect(response.body).toHaveProperty('caseReference', testCase.caseReference);
				});
			}

			// only not published cases
			for (const testCase of notPublishedCases) {
				it(`doesn't return non-published case ${testCase.caseReference}`, async () => {
					const response = await appealsApi
						.get(`/api/v2/appeal-cases/` + testCase.caseReference)
						.send();
					expect(response.status).toBe(404);
				});
			}

			it(`handles select in query string`, async () => {
				const response = await appealsApi
					.get(
						`/api/v2/appeal-cases/${publishedTestCases[0].caseReference}?fields=${encodeURIComponent(JSON.stringify({ caseReference: true, LPACode: true }))}`
					)
					.send();
				expect(response.status).toBe(200);
				expect(response.body).toEqual({
					caseReference: publishedTestCases[0].caseReference,
					LPACode: publishedTestCases[0].LPACode,
					caseValidationIncompleteDetails: [],
					caseValidationInvalidDetails: [],
					designatedSitesNames: [],
					lpaQuestionnaireValidationDetails: [],
					siteAccessDetails: [],
					siteSafetyDetails: []
				});
			});

			it(`handles select comment planning appeal select`, async () => {
				const testCase = publishedTestCases[0];

				const response = await appealsApi
					.get(
						`/api/v2/appeal-cases/${testCase.caseReference}?fields=${encodeURIComponent(
							JSON.stringify({
								// case data
								caseReference: true,
								appealTypeCode: true,
								LPACode: true,
								caseProcedure: true,
								caseStatus: true,
								applicationReference: true,
								enforcementReference: true,

								// address
								siteAddressLine1: true,
								siteAddressLine2: true,
								siteAddressTown: true,
								siteAddressPostcode: true,
								siteGridReferenceEasting: true,
								siteGridReferenceNorthing: true,

								// decision
								caseDecisionOutcome: true,
								caseDecisionOutcomeDate: true,

								// due dates
								interestedPartyRepsDueDate: true,

								// includes:
								Documents: {
									select: {
										id: true,
										filename: true,
										documentType: true
									},
									where: {
										documentType: APPEAL_DOCUMENT_TYPE.CASE_DECISION_LETTER
									}
								},
								Events: {
									select: {
										type: true,
										startDate: true
									}
								},

								// extras
								users: true,
								linkedCases: true
							})
						)}`
					)
					.send();
				expect(response.status).toBe(200);
				expect(response.body).toEqual({
					Documents: [],
					Events: [],
					LPACode: testCase.LPACode,
					appealTypeCode: testCase.CaseType?.connect?.processCode ?? null,
					applicationReference: testCase.applicationReference,
					caseDecisionOutcome: testCase.CaseDecisionOutcome?.connect?.key ?? null,
					caseDecisionOutcomeDate: testCase.caseDecisionOutcomeDate,
					caseProcedure: testCase.ProcedureType?.connect?.key ?? null,
					caseReference: testCase.caseReference,
					caseStatus: testCase.CaseStatus?.connect?.key ?? null,
					caseValidationIncompleteDetails: [],
					caseValidationInvalidDetails: [],
					designatedSitesNames: [],
					enforcementReference: testCase.enforcementReference,
					interestedPartyRepsDueDate: testCase.interestedPartyRepsDueDate ?? null,
					lpaQuestionnaireValidationDetails: [],
					siteAccessDetails: [],
					siteAddressLine1: testCase.siteAddressLine1,
					siteAddressLine2: testCase.siteAddressLine2 ?? null,
					siteAddressPostcode: testCase.siteAddressPostcode,
					siteAddressTown: testCase.siteAddressTown,
					siteGridReferenceEasting: testCase.siteGridReferenceEasting ?? null,
					siteGridReferenceNorthing: testCase.siteGridReferenceNorthing ?? null,
					siteSafetyDetails: [],
					users: []
				});
			});

			it(`returns 404 when not found`, async () => {
				const response = await appealsApi.get(`/api/v2/appeal-cases/abcdefg`).send();
				expect(response.status).toBe(404);
			});
		});

		describe('put', () => {
			const expectEmails = (email, appealReferenceNumber) => {
				expect(mockNotifyClient.sendEmail).toHaveBeenCalledTimes(2);
				expect(mockNotifyClient.sendEmail).toHaveBeenNthCalledWith(
					1,
					config.services.notify.templates.generic,
					'lpa@example.com',
					{
						personalisation: {
							subject: expect.stringContaining('We have received'),
							content: expect.stringContaining('We will contact you when we start the appeal.') // v2 lpa alert email content
						},
						reference: expect.any(String),
						emailReplyToId: undefined
					}
				);
				expect(mockNotifyClient.sendEmail).toHaveBeenNthCalledWith(
					2,
					config.services.notify.templates.generic,
					email,
					{
						personalisation: {
							subject: `We have processed your appeal: ${appealReferenceNumber}`,
							content: expect.stringContaining('We have processed your appeal.') // start of v2FollowUp email content
						},
						reference: expect.any(String),
						emailReplyToId: undefined
					}
				);
				mockNotifyClient.sendEmail.mockClear();
			};

			afterAll(async () => {
				await _clearSqlData();
			});

			const hasExample = { ...exampleHASDataModel };
			const s78Example = { ...exampleS78DataModel };
			const s20Example = { ...exampleS20DataModel };
			const casPlanningExample = { ...exampleCasPlanningDataModel };
			const casAdvertsExample = { ...exampleCasAdvertsDataModel };
			const advertsExample = { ...exampleAdvertsDataModel };
			const enforcementExample = { ...exampleEnforcementDataModel };
			const ldcExample = { ...exampleLDCDataModel };
			const enforcementListedExample = { ...exampleEnforcementListedDataModel };

			const appealExamples = [
				{ name: CASE_TYPES.HAS.processCode, data: hasExample },
				{ name: CASE_TYPES.S78.processCode, data: s78Example },
				{ name: CASE_TYPES.S20.processCode, data: s20Example },
				{ name: CASE_TYPES.CAS_PLANNING.processCode, data: casPlanningExample },
				{ name: CASE_TYPES.CAS_ADVERTS.processCode, data: casAdvertsExample },
				{ name: CASE_TYPES.ADVERTS.processCode, data: advertsExample },
				{ name: CASE_TYPES.ENFORCEMENT.processCode, data: enforcementExample },
				{ name: CASE_TYPES.LDC.processCode, data: ldcExample },
				{ name: CASE_TYPES.ENFORCEMENT_LISTED.processCode, data: enforcementListedExample }
			];

			for (const appealExample of appealExamples) {
				it(`creates initial case for ${appealExample.name}`, async () => {
					const data = structuredClone(appealExample.data);
					data.lpaCode = 'Q1111';
					const testCaseRef = 'put-initial-case-test-' + appealExample.name;
					const submission = await sqlClient.appellantSubmission.create({
						data: {
							appealTypeCode: appealExample.name,
							LPACode: 'Q1111',
							Appeal: { create: {} }
						},
						select: {
							id: true,
							Appeal: {
								select: {
									id: true
								}
							}
						}
					});
					const email = 'test@example.com';

					const user = await sqlClient.appealUser.upsert({
						where: { email },
						create: { email },
						update: {}
					});

					await sqlClient.appealToUser.create({
						data: {
							userId: user.id,
							appealId: submission.Appeal.id,
							role: 'Appellant'
						}
					});
					data.submissionId = submission.Appeal.id;
					data.caseReference = testCaseRef;
					const response = await appealsApi.put(`/api/v2/appeal-cases/` + testCaseRef).send(data);
					expect(response.status).toBe(200);
					expect(response.body).toEqual({
						id: expect.any(String),
						appealId: expect.any(String),
						appealTypeCode: appealExample.name,
						caseId: data.caseId ?? null,
						caseReference: data.caseReference ?? null,
						caseOfficerId: data.caseOfficerId ?? null,
						inspectorId: data.inspectorId ?? null,
						allocationLevel: data.allocationLevel ?? null,
						allocationBand: data.allocationBand ?? null,
						anySignificantChanges: null,
						anySignificantChanges_courtJudgementSignificantChanges: null,
						anySignificantChanges_localPlanSignificantChanges: null,
						anySignificantChanges_nationalPolicySignificantChanges: null,
						anySignificantChanges_otherSignificantChanges: null,
						caseSubmittedDate: data.caseSubmittedDate ?? null,
						caseCreatedDate: data.caseCreatedDate ?? null,
						caseUpdatedDate: data.caseUpdatedDate ?? null,
						caseValidDate: data.caseValidDate ?? null,
						caseValidationDate: data.caseValidationDate ?? null,
						caseExtensionDate: data.caseExtensionDate ?? null,
						caseStartedDate: data.caseStartedDate ?? null,
						casePublishedDate: data.casePublishedDate ?? null,
						lpaQuestionnaireDueDate: data.lpaQuestionnaireDueDate ?? null,
						lpaQuestionnaireSubmittedDate: data.lpaQuestionnaireSubmittedDate ?? null,
						lpaQuestionnaireCreatedDate: data.lpaQuestionnaireCreatedDate ?? null,
						lpaQuestionnairePublishedDate: data.lpaQuestionnairePublishedDate ?? null,
						lpaQuestionnaireValidationOutcomeDate:
							data.lpaQuestionnaireValidationOutcomeDate ?? null,
						lpaStatement: data.lpaStatement ?? null,
						caseWithdrawnDate: data.caseWithdrawnDate ?? null,
						caseTransferredDate: data.caseTransferredDate ?? null,
						transferredCaseClosedDate: data.transferredCaseClosedDate ?? null,
						caseDecisionOutcomeDate: data.caseDecisionOutcomeDate ?? null,
						caseDecisionPublishedDate: data.caseDecisionPublishedDate ?? null,
						caseCompletedDate: data.caseCompletedDate ?? null,
						enforcementNotice: data.enforcementNotice ?? null,
						applicationReference: data.applicationReference ?? null,
						applicationDate: data.applicationDate ?? null,
						applicationDecision: data.applicationDecision ?? null,
						applicationDecisionDate: data.applicationDecisionDate ?? null,
						caseSubmissionDueDate: data.caseSubmissionDueDate ?? null,
						siteAddressLine1: data.siteAddressLine1 ?? null,
						siteAddressLine2: data.siteAddressLine2 ?? null,
						siteAddressTown: data.siteAddressTown ?? null,
						siteAddressCounty: data.siteAddressCounty ?? null,
						siteGridReferenceEasting: data.siteGridReferenceEasting ?? null,
						siteGridReferenceNorthing: data.siteGridReferenceNorthing ?? null,
						siteAreaSquareMetres: data.siteAreaSquareMetres?.toString() ?? null,
						floorSpaceSquareMetres: data.floorSpaceSquareMetres?.toString() ?? null,
						isCorrectAppealType: data.isCorrectAppealType ?? null,
						isGreenBelt: data.isGreenBelt ?? null,
						inConservationArea: data.inConservationArea ?? null,
						ownsAllLand: data.ownsAllLand ?? null,
						ownsSomeLand: data.ownsSomeLand ?? null,
						knowsOtherOwners: data.knowsOtherOwners ?? null,
						knowsAllOwners: data.knowsAllOwners ?? null,
						advertisedAppeal: data.advertisedAppeal ?? null,
						ownersInformed: data.ownersInformed ?? null,
						originalDevelopmentDescription: data.originalDevelopmentDescription ?? null,
						changedDevelopmentDescription: data.changedDevelopmentDescription ?? null,
						newConditionDetails: data.newConditionDetails ?? null,
						appellantCostsAppliedFor: data.appellantCostsAppliedFor ?? null,
						lpaCostsAppliedFor: data.lpaCostsAppliedFor ?? null,
						typeOfPlanningApplication: data.typeOfPlanningApplication ?? null,
						reasonForAppealAppellant: null,
						reasonForNeighbourVisits: data.reasonForNeighbourVisits ?? null,
						statutoryConsultees: data.hasStatutoryConsultees ?? null,
						consultedBodiesDetails: data.consultedBodiesDetails ?? null,
						hasLandownersPermission: data.hasLandownersPermission ?? null,
						siteAddressPostcode: data.siteAddressPostcode ?? null,
						siteAddressPostcodeSanitized: data.siteAddressPostcode?.toUpperCase().replace(' ', ''),
						scheduledMonument: data.affectsScheduledMonument ?? null,
						protectedSpecies: data.hasProtectedSpecies ?? null,
						areaOutstandingBeauty: data.isAonbNationalLandscape ?? null,
						designatedSitesNames: data.designatedSitesNames
							? JSON.stringify(data.designatedSitesNames)
							: null,
						lpaProcedurePreference: data.lpaProcedurePreference ?? null,
						lpaProcedurePreferenceDetails: data.lpaProcedurePreferenceDetails ?? null,
						lpaProcedurePreferenceDuration: data.lpaProcedurePreferenceDuration ?? null,
						wasApplicationRefusedDueToHighwayOrTraffic:
							data.wasApplicationRefusedDueToHighwayOrTraffic ?? null,
						isSiteInAreaOfSpecialControlAdverts: data.isSiteInAreaOfSpecialControlAdverts ?? null,
						didAppellantSubmitCompletePhotosAndPlans:
							data.didAppellantSubmitCompletePhotosAndPlans ?? null,
						ownerOccupancyStatus: data.ownerOccupancyStatus ?? null,
						occupancyConditionsMet: data.occupancyConditionsMet ?? null,
						applicationMadeAndFeePaid: data.applicationMadeAndFeePaid ?? null,
						retrospectiveApplication: data.retrospectiveApplication ?? null,
						groundAFeePaid: data.groundAFeePaid ?? null,
						previousPlanningPermissionGranted: data.previousPlanningPermissionGranted ?? null,
						issueDateOfEnforcementNotice: data.issueDateOfEnforcementNotice ?? null,
						effectiveDateOfEnforcementNotice: data.effectiveDateOfEnforcementNotice ?? null,
						didAppellantAppealLpaDecision: data.didAppellantAppealLpaDecision ?? null,
						dateLpaDecisionDue: data.dateLpaDecisionDue ?? null,
						dateLpaDecisionReceived: data.dateLpaDecisionReceived ?? null,
						enforcementReference: data.enforcementNoticeReference ?? null,
						descriptionOfAllegedBreach: data.descriptionOfAllegedBreach ?? null,
						applicationPartOrWholeDevelopment: data.applicationPartOrWholeDevelopment ?? null,
						contactPlanningInspectorateDate: data.dateAppellantContactedPins ?? null,
						agriculturalHolding: data.agriculturalHolding ?? null,
						tenantAgriculturalHolding: data.tenantAgriculturalHolding ?? null,
						otherTenantsAgriculturalHolding: data.otherTenantsAgriculturalHolding ?? null,
						informedTenantsAgriculturalHolding: data.informedTenantsAgriculturalHolding ?? null,
						appellantProcedurePreference: data.appellantProcedurePreference ?? null,
						appellantProcedurePreferenceDetails: data.appellantProcedurePreferenceDetails ?? null,
						appellantProcedurePreferenceDuration: data.appellantProcedurePreferenceDuration ?? null,
						appellantProcedurePreferenceWitnessCount:
							data.appellantProcedurePreferenceWitnessCount ?? null,
						statusPlanningObligation: data.statusPlanningObligation ?? null,
						gypsyTraveller: data.isGypsyOrTravellerSite ?? null,
						publicRightOfWay: data.isPublicRightOfWay ?? null,
						environmentalImpactSchedule: data.eiaEnvironmentalImpactSchedule ?? null,
						developmentDescription: data.eiaDevelopmentDescription ?? null,
						sensitiveAreaDetails: data.eiaSensitiveAreaDetails ?? null,
						columnTwoThreshold: data.eiaColumnTwoThreshold ?? null,
						screeningOpinion: data.eiaScreeningOpinion ?? null,
						screeningOpinionIndicatesEiaRequired: null,
						requiresEnvironmentalStatement: data.eiaRequiresEnvironmentalStatement ?? null,
						completedEnvironmentalStatement: data.eiaCompletedEnvironmentalStatement ?? null,
						infrastructureLevy: data.hasInfrastructureLevy ?? null,
						infrastructureLevyAdopted: data.isInfrastructureLevyFormallyAdopted ?? null,
						infrastructureLevyAdoptedDate: data.infrastructureLevyAdoptedDate ?? null,
						infrastructureLevyExpectedDate: data.infrastructureLevyExpectedDate ?? null,
						caseworkReason: data.caseworkReason ?? null,
						developmentType: data.developmentType ?? null,
						importantInformation: data.importantInformation ?? null,
						jurisdiction: data.jurisdiction ?? null,
						redeterminedIndicator: data.redeterminedIndicator ?? null,
						dateCostsReportDespatched: data.dateCostsReportDespatched ?? null,
						dateNotRecoveredOrDerecovered: data.dateNotRecoveredOrDerecovered ?? null,
						dateRecovered: data.dateRecovered ?? null,
						originalCaseDecisionDate: data.originalCaseDecisionDate ?? null,
						targetDate: data.targetDate ?? null,
						appellantCommentsSubmittedDate: data.appellantCommentsSubmittedDate ?? null,
						appellantStatementSubmittedDate: data.appellantStatementSubmittedDate ?? null,
						appellantProofsSubmittedDate: data.appellantProofsSubmittedDate ?? null,
						finalCommentsDueDate: data.finalCommentsDueDate ?? null,
						interestedPartyRepsDueDate: data.interestedPartyRepsDueDate ?? null,
						LPACommentsSubmittedDate: data.lpaCommentsSubmittedDate ?? null,
						LPAProofsSubmittedDate: data.lpaProofsSubmittedDate ?? null,
						LPAStatementSubmittedDate: data.lpaStatementSubmittedDate ?? null,
						proofsOfEvidenceDueDate: data.proofsOfEvidenceDueDate ?? null,
						siteNoticesSentDate: data.siteNoticesSentDate ?? null,
						statementDueDate: data.statementDueDate ?? null,
						numberOfResidencesNetChange: data.numberOfResidencesNetChange ?? null,
						siteViewableFromRoad: data.siteViewableFromRoad ?? null,
						siteWithinSSSI: data.siteWithinSSSI ?? null,
						preserveGrantLoan: data.preserveGrantLoan ?? null,
						consultHistoricEngland: data.consultHistoricEngland ?? null,
						caseStatus: data.caseStatus,
						caseDecisionOutcome: data.caseDecisionOutcome,
						caseValidationOutcome: data.caseValidationOutcome,
						lpaQuestionnaireValidationOutcome: data.lpaQuestionnaireValidationOutcome,
						caseProcedure: data.caseProcedure,
						LPACode: data.lpaCode,
						caseSpecialisms: data.caseSpecialisms ? JSON.stringify(data.caseSpecialisms) : null,
						caseValidationInvalidDetails: data.caseValidationInvalidDetails
							? JSON.stringify(data.caseValidationInvalidDetails)
							: null,
						caseValidationIncompleteDetails: data.caseValidationIncompleteDetails
							? JSON.stringify(data.caseValidationIncompleteDetails)
							: null,
						lpaQuestionnaireValidationDetails: data.lpaQuestionnaireValidationDetails
							? JSON.stringify(data.lpaQuestionnaireValidationDetails)
							: null,
						siteAccessDetails: data.siteAccessDetails
							? JSON.stringify(data.siteAccessDetails)
							: null,
						siteSafetyDetails: data.siteSafetyDetails
							? JSON.stringify(data.siteSafetyDetails)
							: null,
						changeOfUseMineralExtraction: data.changeOfUseMineralExtraction ?? null,
						changeOfUseMineralStorage: data.changeOfUseMineralStorage ?? null,
						changeOfUseRefuseOrWaste: data.changeOfUseRefuseOrWaste ?? null,
						article4AffectedDevelopmentRights: data.article4AffectedDevelopmentRights ?? null,
						affectedTrunkRoadName: data.affectedTrunkRoadName ?? null,
						noticeRelatesToBuildingEngineeringMiningOther:
							data.noticeRelatesToBuildingEngineeringMiningOther ?? null,
						isSiteOnCrownLand: data.isSiteOnCrownLand ?? null,
						areaOfAllegedBreachInSquareMetres:
							data.areaOfAllegedBreachInSquareMetres?.toString() ?? null,
						floorSpaceCreatedByBreachInSquareMetres:
							data.floorSpaceCreatedByBreachInSquareMetres?.toString() ?? null,
						relatesToBuildingSingleDwellingHouse: data.relatesToBuildingSingleDwellingHouse ?? null,
						relatesToBuildingWithAgriculturalPurpose:
							data.relatesToBuildingWithAgriculturalPurpose ?? null,
						relatesToErectionOfBuildingOrBuildings:
							data.relatesToErectionOfBuildingOrBuildings ?? null,
						applicationMadeUnderActSection: data.applicationMadeUnderActSection ?? null,
						siteUseAtTimeOfApplication: data.siteUseAtTimeOfApplication ?? null,
						appealUnderActSection: data.appealUnderActSection ?? null,
						lpaConsiderAppealInvalid: data.lpaConsiderAppealInvalid ?? null,
						lpaAppealInvalidReasons: data.lpaAppealInvalidReasons ?? null,
						listOfDocumentsBeforeDecision: data.listOfDocumentsBeforeDecision ?? null,
						anySignificantChangesLpa: null,
						anySignificantChangesLpa_courtJudgementSignificantChanges: null,
						anySignificantChangesLpa_localPlanSignificantChanges: null,
						anySignificantChangesLpa_nationalPolicySignificantChanges: null,
						anySignificantChangesLpa_otherSignificantChanges: null
					});
					expectEmails(email, testCaseRef);
				});
			}

			it('creates an initial appeal case for a child enforcement appeal', async () => {
				const data = structuredClone(enforcementExample);
				data.lpaCode = 'Q1111';
				const initialTestCaseRef = 'initialEnforcementRef';
				const childTestCaseRef = 'childEnforcementRef';
				const submission = await sqlClient.appellantSubmission.create({
					data: {
						appealTypeCode: CASE_TYPES.ENFORCEMENT.processCode,
						LPACode: 'Q1111',
						Appeal: { create: {} }
					},
					select: {
						id: true,
						Appeal: {
							select: {
								id: true
							}
						}
					}
				});

				const unconnectedAppeal = await sqlClient.appeal.create({
					data: {
						leadAppellantSubmissionId: submission.id
					}
				});
				const email = 'test@example.com';

				const user = await sqlClient.appealUser.upsert({
					where: { email },
					create: { email },
					update: {}
				});

				await sqlClient.appealToUser.create({
					data: {
						userId: user.id,
						appealId: submission.Appeal.id,
						role: 'Appellant'
					}
				});

				await sqlClient.appealToUser.create({
					data: {
						userId: user.id,
						appealId: unconnectedAppeal.id,
						role: 'Agent'
					}
				});

				data.submissionId = submission.Appeal.id;
				data.caseReference = initialTestCaseRef;
				await appealsApi.put(`/api/v2/appeal-cases/` + initialTestCaseRef).send(data);
				const newData = structuredClone(enforcementExample);
				newData.lpaCode = 'Q1111';
				newData.submissionId = submission.Appeal.id;
				newData.caseReference = childTestCaseRef;
				const response = await appealsApi
					.put(`/api/v2/appeal-cases/` + childTestCaseRef)
					.send(newData);
				expect(response.status).toBe(200);
				expect(response.body).toEqual({
					id: expect.any(String),
					appealId: expect.any(String),
					appealTypeCode: CASE_TYPES.ENFORCEMENT.processCode,
					caseId: data.caseId ?? null,
					caseReference: newData.caseReference ?? null,
					caseOfficerId: data.caseOfficerId ?? null,
					inspectorId: data.inspectorId ?? null,
					allocationLevel: data.allocationLevel ?? null,
					allocationBand: data.allocationBand ?? null,
					anySignificantChanges: null,
					anySignificantChanges_courtJudgementSignificantChanges: null,
					anySignificantChanges_localPlanSignificantChanges: null,
					anySignificantChanges_nationalPolicySignificantChanges: null,
					anySignificantChanges_otherSignificantChanges: null,
					caseSubmittedDate: data.caseSubmittedDate ?? null,
					caseCreatedDate: data.caseCreatedDate ?? null,
					caseUpdatedDate: data.caseUpdatedDate ?? null,
					caseValidDate: data.caseValidDate ?? null,
					caseValidationDate: data.caseValidationDate ?? null,
					caseExtensionDate: data.caseExtensionDate ?? null,
					caseStartedDate: data.caseStartedDate ?? null,
					casePublishedDate: data.casePublishedDate ?? null,
					lpaQuestionnaireDueDate: data.lpaQuestionnaireDueDate ?? null,
					lpaQuestionnaireSubmittedDate: data.lpaQuestionnaireSubmittedDate ?? null,
					lpaQuestionnaireCreatedDate: data.lpaQuestionnaireCreatedDate ?? null,
					lpaQuestionnairePublishedDate: data.lpaQuestionnairePublishedDate ?? null,
					lpaQuestionnaireValidationOutcomeDate: data.lpaQuestionnaireValidationOutcomeDate ?? null,
					lpaStatement: data.lpaStatement ?? null,
					caseWithdrawnDate: data.caseWithdrawnDate ?? null,
					caseTransferredDate: data.caseTransferredDate ?? null,
					transferredCaseClosedDate: data.transferredCaseClosedDate ?? null,
					caseDecisionOutcomeDate: data.caseDecisionOutcomeDate ?? null,
					caseDecisionPublishedDate: data.caseDecisionPublishedDate ?? null,
					caseCompletedDate: data.caseCompletedDate ?? null,
					enforcementNotice: data.enforcementNotice ?? null,
					applicationReference: data.applicationReference ?? null,
					applicationDate: data.applicationDate ?? null,
					applicationDecision: data.applicationDecision ?? null,
					applicationDecisionDate: data.applicationDecisionDate ?? null,
					caseSubmissionDueDate: data.caseSubmissionDueDate ?? null,
					siteAddressLine1: data.siteAddressLine1 ?? null,
					siteAddressLine2: data.siteAddressLine2 ?? null,
					siteAddressTown: data.siteAddressTown ?? null,
					siteAddressCounty: data.siteAddressCounty ?? null,
					siteGridReferenceEasting: data.siteGridReferenceEasting ?? null,
					siteGridReferenceNorthing: data.siteGridReferenceNorthing ?? null,
					siteAreaSquareMetres: data.siteAreaSquareMetres?.toString() ?? null,
					floorSpaceSquareMetres: data.floorSpaceSquareMetres?.toString() ?? null,
					isCorrectAppealType: data.isCorrectAppealType ?? null,
					isGreenBelt: data.isGreenBelt ?? null,
					inConservationArea: data.inConservationArea ?? null,
					ownsAllLand: data.ownsAllLand ?? null,
					ownsSomeLand: data.ownsSomeLand ?? null,
					knowsOtherOwners: data.knowsOtherOwners ?? null,
					knowsAllOwners: data.knowsAllOwners ?? null,
					advertisedAppeal: data.advertisedAppeal ?? null,
					ownersInformed: data.ownersInformed ?? null,
					originalDevelopmentDescription: data.originalDevelopmentDescription ?? null,
					changedDevelopmentDescription: data.changedDevelopmentDescription ?? null,
					newConditionDetails: data.newConditionDetails ?? null,
					appellantCostsAppliedFor: data.appellantCostsAppliedFor ?? null,
					lpaCostsAppliedFor: data.lpaCostsAppliedFor ?? null,
					typeOfPlanningApplication: data.typeOfPlanningApplication ?? null,
					reasonForAppealAppellant: null,
					reasonForNeighbourVisits: data.reasonForNeighbourVisits ?? null,
					statutoryConsultees: data.hasStatutoryConsultees ?? null,
					consultedBodiesDetails: data.consultedBodiesDetails ?? null,
					hasLandownersPermission: data.hasLandownersPermission ?? null,
					siteAddressPostcode: data.siteAddressPostcode ?? null,
					siteAddressPostcodeSanitized: data.siteAddressPostcode?.toUpperCase().replace(' ', ''),
					scheduledMonument: data.affectsScheduledMonument ?? null,
					protectedSpecies: data.hasProtectedSpecies ?? null,
					areaOutstandingBeauty: data.isAonbNationalLandscape ?? null,
					designatedSitesNames: data.designatedSitesNames
						? JSON.stringify(data.designatedSitesNames)
						: null,
					lpaProcedurePreference: data.lpaProcedurePreference ?? null,
					lpaProcedurePreferenceDetails: data.lpaProcedurePreferenceDetails ?? null,
					lpaProcedurePreferenceDuration: data.lpaProcedurePreferenceDuration ?? null,
					wasApplicationRefusedDueToHighwayOrTraffic:
						data.wasApplicationRefusedDueToHighwayOrTraffic ?? null,
					isSiteInAreaOfSpecialControlAdverts: data.isSiteInAreaOfSpecialControlAdverts ?? null,
					didAppellantSubmitCompletePhotosAndPlans:
						data.didAppellantSubmitCompletePhotosAndPlans ?? null,
					ownerOccupancyStatus: data.ownerOccupancyStatus ?? null,
					occupancyConditionsMet: data.occupancyConditionsMet ?? null,
					applicationMadeAndFeePaid: data.applicationMadeAndFeePaid ?? null,
					retrospectiveApplication: data.retrospectiveApplication ?? null,
					groundAFeePaid: data.groundAFeePaid ?? null,
					previousPlanningPermissionGranted: data.previousPlanningPermissionGranted ?? null,
					issueDateOfEnforcementNotice: data.issueDateOfEnforcementNotice ?? null,
					effectiveDateOfEnforcementNotice: data.effectiveDateOfEnforcementNotice ?? null,
					didAppellantAppealLpaDecision: data.didAppellantAppealLpaDecision ?? null,
					dateLpaDecisionDue: data.dateLpaDecisionDue ?? null,
					dateLpaDecisionReceived: data.dateLpaDecisionReceived ?? null,
					enforcementReference: data.enforcementNoticeReference ?? null,
					descriptionOfAllegedBreach: data.descriptionOfAllegedBreach ?? null,
					applicationPartOrWholeDevelopment: data.applicationPartOrWholeDevelopment ?? null,
					contactPlanningInspectorateDate: data.dateAppellantContactedPins ?? null,
					agriculturalHolding: data.agriculturalHolding ?? null,
					tenantAgriculturalHolding: data.tenantAgriculturalHolding ?? null,
					otherTenantsAgriculturalHolding: data.otherTenantsAgriculturalHolding ?? null,
					informedTenantsAgriculturalHolding: data.informedTenantsAgriculturalHolding ?? null,
					appellantProcedurePreference: data.appellantProcedurePreference ?? null,
					appellantProcedurePreferenceDetails: data.appellantProcedurePreferenceDetails ?? null,
					appellantProcedurePreferenceDuration: data.appellantProcedurePreferenceDuration ?? null,
					appellantProcedurePreferenceWitnessCount:
						data.appellantProcedurePreferenceWitnessCount ?? null,
					statusPlanningObligation: data.statusPlanningObligation ?? null,
					gypsyTraveller: data.isGypsyOrTravellerSite ?? null,
					publicRightOfWay: data.isPublicRightOfWay ?? null,
					environmentalImpactSchedule: data.eiaEnvironmentalImpactSchedule ?? null,
					developmentDescription: data.eiaDevelopmentDescription ?? null,
					sensitiveAreaDetails: data.eiaSensitiveAreaDetails ?? null,
					columnTwoThreshold: data.eiaColumnTwoThreshold ?? null,
					screeningOpinion: data.eiaScreeningOpinion ?? null,
					screeningOpinionIndicatesEiaRequired: null,
					requiresEnvironmentalStatement: data.eiaRequiresEnvironmentalStatement ?? null,
					completedEnvironmentalStatement: data.eiaCompletedEnvironmentalStatement ?? null,
					infrastructureLevy: data.hasInfrastructureLevy ?? null,
					infrastructureLevyAdopted: data.isInfrastructureLevyFormallyAdopted ?? null,
					infrastructureLevyAdoptedDate: data.infrastructureLevyAdoptedDate ?? null,
					infrastructureLevyExpectedDate: data.infrastructureLevyExpectedDate ?? null,
					caseworkReason: data.caseworkReason ?? null,
					developmentType: data.developmentType ?? null,
					importantInformation: data.importantInformation ?? null,
					jurisdiction: data.jurisdiction ?? null,
					redeterminedIndicator: data.redeterminedIndicator ?? null,
					dateCostsReportDespatched: data.dateCostsReportDespatched ?? null,
					dateNotRecoveredOrDerecovered: data.dateNotRecoveredOrDerecovered ?? null,
					dateRecovered: data.dateRecovered ?? null,
					originalCaseDecisionDate: data.originalCaseDecisionDate ?? null,
					targetDate: data.targetDate ?? null,
					appellantCommentsSubmittedDate: data.appellantCommentsSubmittedDate ?? null,
					appellantStatementSubmittedDate: data.appellantStatementSubmittedDate ?? null,
					appellantProofsSubmittedDate: data.appellantProofsSubmittedDate ?? null,
					finalCommentsDueDate: data.finalCommentsDueDate ?? null,
					interestedPartyRepsDueDate: data.interestedPartyRepsDueDate ?? null,
					LPACommentsSubmittedDate: data.lpaCommentsSubmittedDate ?? null,
					LPAProofsSubmittedDate: data.lpaProofsSubmittedDate ?? null,
					LPAStatementSubmittedDate: data.lpaStatementSubmittedDate ?? null,
					proofsOfEvidenceDueDate: data.proofsOfEvidenceDueDate ?? null,
					siteNoticesSentDate: data.siteNoticesSentDate ?? null,
					statementDueDate: data.statementDueDate ?? null,
					numberOfResidencesNetChange: data.numberOfResidencesNetChange ?? null,
					siteViewableFromRoad: data.siteViewableFromRoad ?? null,
					siteWithinSSSI: data.siteWithinSSSI ?? null,
					preserveGrantLoan: data.preserveGrantLoan ?? null,
					consultHistoricEngland: data.consultHistoricEngland ?? null,
					caseStatus: data.caseStatus,
					caseDecisionOutcome: data.caseDecisionOutcome,
					caseValidationOutcome: data.caseValidationOutcome,
					lpaQuestionnaireValidationOutcome: data.lpaQuestionnaireValidationOutcome,
					caseProcedure: data.caseProcedure,
					LPACode: data.lpaCode,
					caseSpecialisms: data.caseSpecialisms ? JSON.stringify(data.caseSpecialisms) : null,
					caseValidationInvalidDetails: data.caseValidationInvalidDetails
						? JSON.stringify(data.caseValidationInvalidDetails)
						: null,
					caseValidationIncompleteDetails: data.caseValidationIncompleteDetails
						? JSON.stringify(data.caseValidationIncompleteDetails)
						: null,
					lpaQuestionnaireValidationDetails: data.lpaQuestionnaireValidationDetails
						? JSON.stringify(data.lpaQuestionnaireValidationDetails)
						: null,
					siteAccessDetails: data.siteAccessDetails ? JSON.stringify(data.siteAccessDetails) : null,
					siteSafetyDetails: data.siteSafetyDetails ? JSON.stringify(data.siteSafetyDetails) : null,
					changeOfUseMineralExtraction: data.changeOfUseMineralExtraction ?? null,
					changeOfUseMineralStorage: data.changeOfUseMineralStorage ?? null,
					changeOfUseRefuseOrWaste: data.changeOfUseRefuseOrWaste ?? null,
					article4AffectedDevelopmentRights: data.article4AffectedDevelopmentRights ?? null,
					affectedTrunkRoadName: data.affectedTrunkRoadName ?? null,
					noticeRelatesToBuildingEngineeringMiningOther:
						data.noticeRelatesToBuildingEngineeringMiningOther ?? null,
					isSiteOnCrownLand: data.isSiteOnCrownLand ?? null,
					areaOfAllegedBreachInSquareMetres:
						data.areaOfAllegedBreachInSquareMetres?.toString() ?? null,
					floorSpaceCreatedByBreachInSquareMetres:
						data.floorSpaceCreatedByBreachInSquareMetres?.toString() ?? null,
					relatesToBuildingSingleDwellingHouse: data.relatesToBuildingSingleDwellingHouse ?? null,
					relatesToBuildingWithAgriculturalPurpose:
						data.relatesToBuildingWithAgriculturalPurpose ?? null,
					relatesToErectionOfBuildingOrBuildings:
						data.relatesToErectionOfBuildingOrBuildings ?? null,
					applicationMadeUnderActSection: data.applicationMadeUnderActSection ?? null,
					siteUseAtTimeOfApplication: data.siteUseAtTimeOfApplication ?? null,
					appealUnderActSection: data.appealUnderActSection ?? null,
					lpaConsiderAppealInvalid: data.lpaConsiderAppealInvalid ?? null,
					lpaAppealInvalidReasons: data.lpaAppealInvalidReasons ?? null,
					listOfDocumentsBeforeDecision: data.listOfDocumentsBeforeDecision ?? null,
					anySignificantChangesLpa: null,
					anySignificantChangesLpa_courtJudgementSignificantChanges: null,
					anySignificantChangesLpa_localPlanSignificantChanges: null,
					anySignificantChangesLpa_nationalPolicySignificantChanges: null,
					anySignificantChangesLpa_otherSignificantChanges: null
				});
			});

			for (const testCase of testCases) {
				it(`upserts case for ${testCase.caseReference}`, async () => {
					hasExample.caseReference = testCase.caseReference;
					const response = await appealsApi
						.put(`/api/v2/appeal-cases/` + testCase.caseReference)
						.send(hasExample);
					expect(response.status).toBe(200);
					expect(response.body).toHaveProperty('caseReference', testCase.caseReference);
				});

				it(`upserts S78 case for ${testCase.caseReference}`, async () => {
					s78Example.caseReference = testCase.caseReference;
					const response = await appealsApi
						.put(`/api/v2/appeal-cases/` + testCase.caseReference)
						.send(s78Example);
					expect(response.status).toBe(200);
					expect(response.body).toHaveProperty('caseReference', testCase.caseReference);
				});

				it(`upserts S20 case for ${testCase.caseReference}`, async () => {
					s20Example.caseReference = testCase.caseReference;
					const response = await appealsApi
						.put(`/api/v2/appeal-cases/` + testCase.caseReference)
						.send(s20Example);
					expect(response.status).toBe(200);
					expect(response.body).toHaveProperty('caseReference', testCase.caseReference);
				});

				it(`upserts cas planning case for ${testCase.caseReference}`, async () => {
					casPlanningExample.caseReference = testCase.caseReference;
					const response = await appealsApi
						.put(`/api/v2/appeal-cases/` + testCase.caseReference)
						.send(casPlanningExample);
					expect(response.status).toBe(200);
					expect(response.body).toHaveProperty('caseReference', testCase.caseReference);
				});

				it(`upserts cas adverts case for ${testCase.caseReference}`, async () => {
					casAdvertsExample.caseReference = testCase.caseReference;
					const response = await appealsApi
						.put(`/api/v2/appeal-cases/` + testCase.caseReference)
						.send(casAdvertsExample);
					expect(response.status).toBe(200);
					expect(response.body).toHaveProperty('caseReference', testCase.caseReference);
				});

				it(`upserts adverts case for ${testCase.caseReference}`, async () => {
					advertsExample.caseReference = testCase.caseReference;
					const response = await appealsApi
						.put(`/api/v2/appeal-cases/` + testCase.caseReference)
						.send(advertsExample);
					expect(response.status).toBe(200);
					expect(response.body).toHaveProperty('caseReference', testCase.caseReference);
				});

				it(`upserts enforcement case for ${testCase.caseReference}`, async () => {
					enforcementExample.caseReference = testCase.caseReference;
					const response = await appealsApi
						.put(`/api/v2/appeal-cases/` + testCase.caseReference)
						.send(enforcementExample);
					expect(response.status).toBe(200);
					expect(response.body).toHaveProperty('caseReference', testCase.caseReference);
				});

				it(`upserts ldc case for ${testCase.caseReference}`, async () => {
					ldcExample.caseReference = testCase.caseReference;
					const response = await appealsApi
						.put(`/api/v2/appeal-cases/` + testCase.caseReference)
						.send(ldcExample);
					expect(response.status).toBe(200);
					expect(response.body).toHaveProperty('caseReference', testCase.caseReference);
				});

				it(`upserts enforcement listed case for ${testCase.caseReference}`, async () => {
					enforcementListedExample.caseReference = testCase.caseReference;
					const response = await appealsApi
						.put(`/api/v2/appeal-cases/` + testCase.caseReference)
						.send(enforcementListedExample);
					expect(response.status).toBe(200);
					expect(response.body).toHaveProperty('caseReference', testCase.caseReference);
				});
			}

			const testCase1 = testCases[0];

			it('upserts all relational data for HAS', async () => {
				hasExample.caseReference = testCase1.caseReference;
				await appealsApi.put(`/api/v2/appeal-cases/` + testCase1.caseReference).send(hasExample);

				await sqlClient.appealCaseListedBuilding.create({
					data: {
						AppealCase: {
							connect: {
								caseReference: testCase1.caseReference
							}
						},
						ListedBuilding: {
							create: {
								reference: 'unknown'
							}
						}
					}
				});

				await appealsApi.put(`/api/v2/appeal-cases/` + testCase1.caseReference).send(hasExample);

				const appealCase = await sqlClient.appealCase.findFirst({
					where: { caseReference: testCase1.caseReference },
					include: {
						ListedBuildings: true,
						AppealCaseLpaNotificationMethod: true,
						NeighbouringAddresses: true,
						CaseType: true,
						ProcedureType: true
					}
				});

				expect(
					appealCase?.ListedBuildings.filter((x) => x.type === LISTED_RELATION_TYPES.affected)
						.length
				).toBe(3); // the number of listed buildings in example json
				expect(appealCase?.AppealCaseLpaNotificationMethod.length).toBe(2); // the number of notification methods in example json
				expect(appealCase?.NeighbouringAddresses.length).toBe(4); // the number of neighbouring addresses in example json
				expect(appealCase?.CaseType?.processCode).toBe('HAS');
				expect(appealCase?.ProcedureType?.name).toBe('Written representations');

				const appealRelations = await sqlClient.appealCaseRelationship.findMany({
					where: {
						OR: [
							{
								caseReference: testCase1.caseReference
							},
							{
								caseReference2: testCase1.caseReference
							}
						]
					}
				});
				expect(appealRelations.length).toBe(5); // nearbyCaseReferences (linked bi-directional) + leadCaseReference (one-directional)
			});

			it('maps reasonForAppealAppellant and significant changes for HAS', async () => {
				const hasWithExpedited = {
					...hasExample,
					caseReference: testCase1.caseReference,
					reasonForAppealAppellant: 'My appeal reason is very strong',
					significantChangesAffectingApplicationAppellant: [
						{ value: 'adopted-a-new-local-plan', comment: 'local plan comment' },
						{ value: 'other', comment: 'other comment' }
					]
				};
				await appealsApi
					.put(`/api/v2/appeal-cases/` + testCase1.caseReference)
					.send(hasWithExpedited);

				const appealCase = await sqlClient.appealCase.findFirst({
					where: { caseReference: testCase1.caseReference }
				});

				expect(appealCase?.reasonForAppealAppellant).toBe('My appeal reason is very strong');
				expect(appealCase?.anySignificantChanges).toBe('adopted-a-new-local-plan,other');
				expect(appealCase?.anySignificantChanges_localPlanSignificantChanges).toBe(
					'local plan comment'
				);
				expect(appealCase?.anySignificantChanges_otherSignificantChanges).toBe('other comment');
			});

			it('upserts all relational data for S78', async () => {
				s78Example.caseReference = testCase1.caseReference;
				await appealsApi.put(`/api/v2/appeal-cases/` + testCase1.caseReference).send(s78Example);

				await appealsApi.put(`/api/v2/appeal-cases/` + testCase1.caseReference).send(s78Example);

				const appealCase = await sqlClient.appealCase.findFirst({
					where: { caseReference: testCase1.caseReference },
					include: {
						ListedBuildings: true,
						AppealCaseLpaNotificationMethod: true,
						NeighbouringAddresses: true,
						CaseType: true,
						ProcedureType: true
					}
				});

				expect(
					appealCase?.ListedBuildings.filter((x) => x.type === LISTED_RELATION_TYPES.affected)
						.length
				).toBe(3); // the number of listed buildings in example json
				expect(appealCase?.AppealCaseLpaNotificationMethod.length).toBe(2); // the number of notification methods in example json
				expect(appealCase?.NeighbouringAddresses.length).toBe(4); // the number of neighbouring addresses in example json
				expect(appealCase?.CaseType?.processCode).toBe('S78');
				expect(appealCase?.ProcedureType?.name).toBe('Written representations');

				const appealRelations = await sqlClient.appealCaseRelationship.findMany({
					where: {
						OR: [
							{
								caseReference: testCase1.caseReference
							},
							{
								caseReference2: testCase1.caseReference
							}
						]
					}
				});
				expect(appealRelations.length).toBe(5); // nearbyCaseReferences (linked bi-directional) + leadCaseReference (one-directional)
			});

			it('upserts all relational data for adverts', async () => {
				advertsExample.caseReference = testCase1.caseReference;
				await appealsApi
					.put(`/api/v2/appeal-cases/` + testCase1.caseReference)
					.send(advertsExample);

				await appealsApi
					.put(`/api/v2/appeal-cases/` + testCase1.caseReference)
					.send(advertsExample);

				const appealCase = await sqlClient.appealCase.findFirst({
					where: { caseReference: testCase1.caseReference },
					include: {
						ListedBuildings: true,
						AppealCaseLpaNotificationMethod: true,
						NeighbouringAddresses: true,
						CaseType: true,
						ProcedureType: true,
						AdvertDetails: true
					}
				});

				expect(appealCase?.AdvertDetails.length).toBe(3); // the number of advert details in example json
				expect(
					appealCase?.ListedBuildings.filter((x) => x.type === LISTED_RELATION_TYPES.affected)
						.length
				).toBe(3); // the number of listed buildings in example json
				expect(appealCase?.AppealCaseLpaNotificationMethod.length).toBe(2); // the number of notification methods in example json
				expect(appealCase?.NeighbouringAddresses.length).toBe(4); // the number of neighbouring addresses in example json
				expect(appealCase?.CaseType?.processCode).toBe('ADVERTS');
				expect(appealCase?.ProcedureType?.name).toBe('Written representations');

				const appealRelations = await sqlClient.appealCaseRelationship.findMany({
					where: {
						OR: [
							{
								caseReference: testCase1.caseReference
							},
							{
								caseReference2: testCase1.caseReference
							}
						]
					}
				});
				expect(appealRelations.length).toBe(5); // nearbyCaseReferences (linked bi-directional) + leadCaseReference (one-directional)
			});

			it('upserts all relational data for enforcement', async () => {
				enforcementExample.caseReference = testCase1.caseReference;
				await appealsApi
					.put(`/api/v2/appeal-cases/` + testCase1.caseReference)
					.send(enforcementExample);

				await appealsApi
					.put(`/api/v2/appeal-cases/` + testCase1.caseReference)
					.send(enforcementExample);

				const appealCase = await sqlClient.appealCase.findFirst({
					where: { caseReference: testCase1.caseReference },
					include: {
						ListedBuildings: true,
						AppealCaseLpaNotificationMethod: true,
						NeighbouringAddresses: true,
						CaseType: true,
						ProcedureType: true,
						EnforcementAppealGroundsDetails: true
					}
				});

				expect(appealCase?.EnforcementAppealGroundsDetails.length).toBe(2); // the number of appeal ground details in example json
				expect(
					appealCase?.ListedBuildings.filter((x) => x.type === LISTED_RELATION_TYPES.affected)
						.length
				).toBe(3); // the number of listed buildings in example json
				expect(appealCase?.AppealCaseLpaNotificationMethod.length).toBe(2); // the number of notification methods in example json
				expect(appealCase?.NeighbouringAddresses.length).toBe(4); // the number of neighbouring addresses in example json
				expect(appealCase?.CaseType?.processCode).toBe('ENFORCEMENT');
				expect(appealCase?.ProcedureType?.name).toBe('Written representations');

				const appealRelations = await sqlClient.appealCaseRelationship.findMany({
					where: {
						OR: [
							{
								caseReference: testCase1.caseReference
							},
							{
								caseReference2: testCase1.caseReference
							}
						]
					}
				});
				expect(appealRelations.length).toBe(5); // nearbyCaseReferences (linked bi-directional) + leadCaseReference (one-directional)
			});

			it('upserts all relational data for enforcement listed building', async () => {
				enforcementListedExample.caseReference = testCase1.caseReference;
				await appealsApi
					.put(`/api/v2/appeal-cases/` + testCase1.caseReference)
					.send(enforcementListedExample);

				await appealsApi
					.put(`/api/v2/appeal-cases/` + testCase1.caseReference)
					.send(enforcementListedExample);

				const appealCase = await sqlClient.appealCase.findFirst({
					where: { caseReference: testCase1.caseReference },
					include: {
						ListedBuildings: true,
						AppealCaseLpaNotificationMethod: true,
						NeighbouringAddresses: true,
						CaseType: true,
						ProcedureType: true,
						EnforcementAppealGroundsDetails: true
					}
				});

				expect(appealCase?.EnforcementAppealGroundsDetails.length).toBe(3); // the number of appeal ground details in example json
				expect(
					appealCase?.ListedBuildings.filter((x) => x.type === LISTED_RELATION_TYPES.affected)
						.length
				).toBe(3); // the number of listed buildings in example json
				expect(appealCase?.AppealCaseLpaNotificationMethod.length).toBe(2); // the number of notification methods in example json
				expect(appealCase?.NeighbouringAddresses.length).toBe(4); // the number of neighbouring addresses in example json
				expect(appealCase?.CaseType?.processCode).toBe('ENFORCEMENT_LISTED');
				expect(appealCase?.ProcedureType?.name).toBe('Written representations');

				const appealRelations = await sqlClient.appealCaseRelationship.findMany({
					where: {
						OR: [
							{
								caseReference: testCase1.caseReference
							},
							{
								caseReference2: testCase1.caseReference
							}
						]
					}
				});
				expect(appealRelations.length).toBe(5); // nearbyCaseReferences (linked bi-directional) + leadCaseReference (one-directional)
			});

			it('does not add or delete a linked relation for a lead appeal', async () => {
				const testLeadData = structuredClone(s78Example);
				const testChildData = structuredClone(s78Example);
				const testCase2 = testCases[1];

				testLeadData.caseReference = testCase1.caseReference;
				testLeadData.linkedCaseStatus = 'lead';
				testLeadData.leadCaseReference = testCase1.caseReference;

				testChildData.caseReference = testCase2.caseReference;
				testChildData.linkedCaseStatus = 'child';
				testLeadData.leadCaseReference = testCase1.caseReference;

				await appealsApi.put(`/api/v2/appeal-cases/` + testCase1.caseReference).send(testLeadData);

				await appealsApi.put(`/api/v2/appeal-cases/` + testCase1.caseReference).send(testLeadData);

				const leadAppealRelations = await sqlClient.appealCaseRelationship.findMany({
					where: {
						AND: [
							{
								OR: [
									{
										caseReference: testCase1.caseReference
									},
									{
										caseReference2: testCase1.caseReference
									}
								]
							},
							{
								type: CASE_RELATION_TYPES.linked
							}
						]
					}
				});
				expect(leadAppealRelations.length).toBe(0);

				// create a linked appeal relationship for child

				await appealsApi.put(`/api/v2/appeal-cases/` + testCase2.caseReference).send(testChildData);

				const childAppealRelations = await sqlClient.appealCaseRelationship.findMany({
					where: {
						AND: [
							{
								caseReference: testCase2.caseReference
							},
							{
								type: CASE_RELATION_TYPES.linked
							}
						]
					}
				});
				expect(childAppealRelations.length).toBe(1);

				// is not deleted by update to lead

				await appealsApi.put(`/api/v2/appeal-cases/` + testCase1.caseReference).send(testLeadData);

				const childAppealRelations2 = await sqlClient.appealCaseRelationship.findMany({
					where: {
						AND: [
							{
								caseReference: testCase2.caseReference
							},
							{
								type: CASE_RELATION_TYPES.linked
							}
						]
					}
				});
				expect(childAppealRelations2.length).toBe(1);
			});

			it('upserts all relational data for S20', async () => {
				s20Example.caseReference = testCase1.caseReference;
				await appealsApi.put(`/api/v2/appeal-cases/` + testCase1.caseReference).send(s20Example);

				await appealsApi.put(`/api/v2/appeal-cases/` + testCase1.caseReference).send(s20Example);

				const appealCase = await sqlClient.appealCase.findFirst({
					where: { caseReference: testCase1.caseReference },
					include: {
						ListedBuildings: true,
						AppealCaseLpaNotificationMethod: true,
						NeighbouringAddresses: true,
						CaseType: true,
						ProcedureType: true
					}
				});

				expect(
					appealCase?.ListedBuildings.filter((x) => x.type === LISTED_RELATION_TYPES.affected)
						.length
				).toBe(3); // the number of listed buildings in example json
				expect(appealCase?.AppealCaseLpaNotificationMethod.length).toBe(2); // the number of notification methods in example json
				expect(appealCase?.NeighbouringAddresses.length).toBe(4); // the number of neighbouring addresses in example json
				expect(appealCase?.CaseType?.processCode).toBe('S20');
				expect(appealCase?.ProcedureType?.name).toBe('Written representations');
				expect(appealCase?.preserveGrantLoan).toBe(true);
				expect(appealCase?.consultHistoricEngland).toBe(true);

				const appealRelations = await sqlClient.appealCaseRelationship.findMany({
					where: {
						OR: [
							{
								caseReference: testCase1.caseReference
							},
							{
								caseReference2: testCase1.caseReference
							}
						]
					}
				});
				expect(appealRelations.length).toBe(5); // nearbyCaseReferences (linked bi-directional) + leadCaseReference (one-directional)
			});

			it('links to initial submission', async () => {
				const appeal = await sqlClient.appeal.create({});

				hasExample.caseReference = 'link-to-submission';
				hasExample.submissionId = appeal.id;

				await appealsApi.put(`/api/v2/appeal-cases/` + hasExample.caseReference).send(hasExample);

				const appealCase = await sqlClient.appealCase.findFirst({
					where: { caseReference: hasExample.caseReference },
					select: {
						appealId: true
					}
				});

				expect(appealCase?.appealId).toBe(appeal.id);
			});

			it(`returns 400 for bad requests`, async () => {
				const badData = {
					caseType: 'D'
				};
				const response = await appealsApi.put(`/api/v2/appeal-cases/abcdefg`).send(badData);
				expect(response.status).toBe(400);
			});
		});

		describe('appendLinkedCasesForMultipleAppeals', () => {
			const child1 = {
				caseReference: 'testChildRef1'
			};
			const child2 = {
				caseReference: 'testChildRef2'
			};
			const lead = {
				caseReference: 'testLeadRef'
			};
			const unlinked = {
				caseReference: 'unlinked'
			};
			const linkedCasesData = [
				{
					caseReference: child1.caseReference,
					caseReference2: lead.caseReference,
					type: 'linked'
				},
				{
					caseReference: child2.caseReference,
					caseReference2: lead.caseReference,
					type: 'linked'
				}
			];

			beforeAll(async () => {
				// seed linked appealCaseRelationship
				for (const data of linkedCasesData) {
					await _createSqlLinkedCases(data);
				}
			});

			afterAll(async () => {
				await _clearSqlData();
			});

			const inputArray = [child1, child2, lead, unlinked];

			const enhancedChild1 = {
				...child1,
				linkedCases: [
					{
						childCaseReference: child1.caseReference,
						leadCaseReference: lead.caseReference
					}
				]
			};
			const enhancedChild2 = {
				...child2,
				linkedCases: [
					{
						childCaseReference: child2.caseReference,
						leadCaseReference: lead.caseReference
					}
				]
			};
			const enhancedLead = {
				...lead,
				linkedCases: [
					{
						childCaseReference: child1.caseReference,
						leadCaseReference: lead.caseReference
					},
					{
						childCaseReference: child2.caseReference,
						leadCaseReference: lead.caseReference
					}
				]
			};

			it('appends linked case information', async () => {
				const results = await appendLinkedCasesForMultipleAppeals(inputArray);
				expect(results).toEqual([enhancedChild1, enhancedChild2, enhancedLead, unlinked]);
			});
		});

		describe('get', () => {
			let validUser = '0';
			let validLpa = 'LPA1';
			const currentCaseRef = crypto.randomUUID();
			beforeAll(async () => {
				setCurrentSub('random');
				setCurrentLpa('random');
				const user = await sqlClient.appealUser.create({
					data: {
						email: crypto.randomUUID() + '@example.com'
					}
				});
				validUser = user.id;

				const appeal = await sqlClient.appeal.create({
					include: {
						AppealCase: true
					},
					data: {
						Users: {
							create: {
								userId: validUser,
								role: APPEAL_USER_ROLES.APPELLANT
							}
						},
						AppealCase: {
							create: createTestAppealCase(currentCaseRef, 'S78', validLpa)
						}
					}
				});

				appealCaseIds.push(appeal.id);
			});
			afterAll(async () => {
				await _clearSqlData();
			});

			it(`checks access for LPA`, async () => {
				setCurrentLpa(validLpa);
				const response = await appealsApi
					.get(`/api/v2/appeal-cases/${currentCaseRef}/confirm-access`)
					.send();
				expect(response.status).toBe(200);
			});

			it(`returns 403 when LPA not authorized`, async () => {
				setCurrentLpa('not allowed lpa');
				const response = await appealsApi
					.get(`/api/v2/appeal-cases/${currentCaseRef}/confirm-access`)
					.send();
				expect(response.status).toBe(403);
			});

			it(`checks access for user`, async () => {
				setCurrentSub(validUser);
				setCurrentLpa(null);
				const response = await appealsApi
					.get(`/api/v2/appeal-cases/${currentCaseRef}/confirm-access`)
					.send();
				expect(response.status).toBe(200);
			});

			it(`returns 403 when user not authorized`, async () => {
				setCurrentSub('not allowed user');
				const response = await appealsApi
					.get(`/api/v2/appeal-cases/${currentCaseRef}/confirm-access`)
					.send();
				expect(response.status).toBe(403);
			});
		});
	});

	/**
	 * @returns {Promise.<void>}
	 */
	const _clearSqlData = async () => {
		await sqlClient.serviceUser.deleteMany({
			where: {
				id: {
					in: serviceUserIds
				}
			}
		});

		const testAppealsClause = {
			in: appealCaseIds
		};

		const testRelationshipsClause = {
			in: appealCaseRelationshipIds
		};

		await sqlClient.appealCase.deleteMany({
			where: {
				id: testAppealsClause
			}
		});

		await sqlClient.appealCaseRelationship.deleteMany({
			where: {
				id: testRelationshipsClause
			}
		});

		appealCaseIds = [];
		appealCaseRelationshipIds = [];
		serviceUserIds = [];
	};

	/**
	 * @param {import('@pins/database/src/client/client').Prisma.AppealCaseCreateInput} data
	 * @returns {Promise.<import('@pins/database/src/client/client').AppealCase>}
	 */
	async function _createSqlAppealCase(data) {
		const appeal = await sqlClient.appealCase.create({ data });

		appealCaseIds.push(appeal.id);

		return appeal;
	}

	/**
	 * @param {import('@pins/database/src/client/client').Prisma.ServiceUserCreateInput} data
	 * @returns {Promise.<import('@pins/database/src/client/client').ServiceUser>}
	 */
	async function _createSqlServiceUser(data) {
		const serviceUser = await sqlClient.serviceUser.create({ data });

		serviceUserIds.push(serviceUser.id);

		return serviceUser;
	}

	/**
	 * @param {import('@pins/database/src/client/client').Prisma.AppealCaseRelationshipCreateInput} data
	 * @returns {Promise.<import('@pins/database/src/client/client').AppealCaseRelationship>}
	 */
	async function _createSqlLinkedCases(data) {
		const appealCaseRelationship = await sqlClient.appealCaseRelationship.create({ data });

		appealCaseRelationshipIds.push(appealCaseRelationship.id);

		return appealCaseRelationship;
	}
};
