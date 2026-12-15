// @ts-nocheck
/// <reference types="cypress"/>
import { PrepareAppealSelector } from "../../../../page-objects/prepare-appeal/prepare-appeal-selector";
import { BasePage } from "../../../../page-objects/base-page";
import { DateService } from "../../../../utils/dateService";
const initialiseHouseHolderPlanning = require("./initialiseHouseHolderPlanning");
const initialiseFullPlanning = require("./initialiseFullPlanning");
const initialiseListedBuilding = require("./initialiseListedBuilding");
const initialiseCasPlanning = require("./initialiseCasPlanning");
const initialiseAdvertPlanning = require("./initialiseAdvertPlanning");
const initialiseLDCPlanning = require("./initialiseLDCPlanning");
const { getApplicationDateValues } = require("./applicationDateValues");
const date = new DateService();

module.exports = (statusOfOriginalApplication, planning, expeditedAppeal, context, prepareAppealData, lpaManageAppealsData, questionnaireTestCases = [], statementTestCases = []) => {
	const prepareAppealSelector = new PrepareAppealSelector();
	const basePage = new BasePage();
	const applicationDateValues = getApplicationDateValues(expeditedAppeal);
	// Visit the "Before You Start" page
	cy.visit(`${Cypress.config('appeals_beta_base_url')}/before-you-start`);
	cy.advanceToNextPage();
	// Select the local planning authority
	cy.get(basePage?._selectors?.localPlanningDepartment).type(prepareAppealSelector?._selectors?.systemTest2BoroughCouncil);
	cy.get(basePage?._selectors?.localPlanningDepartmentOptionZero).click();
	cy.advanceToNextPage();
	// Select the application type
	cy.get(`[data-cy="${planning}"]`).click().should('be.checked');
	cy.advanceToNextPage();

	if (planning === prepareAppealSelector?._selectors?.answerPriorApproval) {
		cy.validateURL('/before-you-start/prior-approval-existing-home');
		const existingHomeAnswer = context.hasPriorApprovalForExistingHome
			? basePage._selectors.answerYes
			: basePage._selectors.answerNo;
		cy.getByData(existingHomeAnswer).click();
		cy.advanceToNextPage();
	}
	if (planning === prepareAppealSelector?._selectors?.answerRemovalOrVariationOfConditions) {
		cy.validateURL('/before-you-start/conditions-householder-permission');
		const hasHouseholderConditions = !context?.isListedBuilding &&
			statusOfOriginalApplication === prepareAppealSelector?._selectors?.statusOfOriginalApplicationRefused;
		cy.getByData(hasHouseholderConditions ? basePage._selectors.answerYes : basePage._selectors.answerNo).click();
		cy.advanceToNextPage();
		cy.validateURL(hasHouseholderConditions
			? '/before-you-start/listed-building-householder'
			: '/before-you-start/listed-building');
		const listedBuildingAnswer = context?.isListedBuilding
			? 'answer-full-planning'
			: 'answer-listed-building';
		cy.getByData(listedBuildingAnswer).click();
		cy.advanceToNextPage();
	}

	// Decision date step: may show decision-date or date-decision-due depending on status
	cy.url().then((url) => {
		if (url.includes('/decision-date') || url.includes('/date-decision-due')) {
			const decisionPath = url.includes('/date-decision-due') ? 'date-decision-due' : 'decision-date';
			cy.validateURL(`${prepareAppealSelector?._advertURLs?.beforeYouStart}/${decisionPath}`);
			cy.get(prepareAppealSelector?._advertSelectors?.decisionDateDay).type(date.today());
			cy.get(prepareAppealSelector?._advertSelectors?.decisionDateMonth).type(date.currentMonth());
			cy.get(prepareAppealSelector?._advertSelectors?.decisionDateYear).type(date.currentYear());
			cy.advanceToNextPage();
		}
	});

	if (planning === prepareAppealSelector?._selectors?.answerFullAppeal || planning === prepareAppealSelector?._selectors?.answerOutlinePlanning || planning === prepareAppealSelector?._selectors?.answerPriorApproval || planning === prepareAppealSelector?._selectors?.answerHouseholderPlanning || planning === prepareAppealSelector?._selectors?.answerMinorCommercialDevelopment || planning === prepareAppealSelector?._selectors?.answerRemovalOrVariationOfConditions) {
		// Application date step is conditional in staging; complete it only when shown.
		cy.url().then((url) => {
			if (url.includes('/application-date')) {
				cy.get(prepareAppealSelector?._fullAppealselectors?.applicationDateDay).clear();
				cy.get(prepareAppealSelector?._fullAppealselectors?.applicationDateDay).type(applicationDateValues.day);
				cy.get(prepareAppealSelector?._fullAppealselectors?.applicationDateMonth).clear();
				cy.get(prepareAppealSelector?._fullAppealselectors?.applicationDateMonth).type(applicationDateValues.month);
				cy.get(prepareAppealSelector?._fullAppealselectors?.applicationDateYear).clear();
				cy.get(prepareAppealSelector?._fullAppealselectors?.applicationDateYear).type(applicationDateValues.year);
				cy.advanceToNextPage();
			}
		});
	}

	// Application date for advert uses different selectors
	if (planning === prepareAppealSelector?._selectors?.answerMinorCommercialAdvertisement) {
		cy.url().then((url) => {
			if (url.includes('/application-date')) {
				cy.get(prepareAppealSelector?._advertSelectors?.applicationDateDay).clear();
				cy.get(prepareAppealSelector?._advertSelectors?.applicationDateDay).type(applicationDateValues.day);
				cy.get(prepareAppealSelector?._advertSelectors?.applicationDateMonth).clear();
				cy.get(prepareAppealSelector?._advertSelectors?.applicationDateMonth).type(applicationDateValues.month);
				cy.get(prepareAppealSelector?._advertSelectors?.applicationDateYear).clear();
				cy.get(prepareAppealSelector?._advertSelectors?.applicationDateYear).type(applicationDateValues.year);
				cy.advanceToNextPage();
			}
		});
	}

	if (planning === prepareAppealSelector?._selectors?.answerMinorCommercialDevelopment) {
		//planning-application-about if any one or all 4  check boxes selects then it should go to s78 route other wise cas planning
		if (context?.selectAllPlanningApplicationAbout) {
			cy.get('#planningApplicationAbout').click();
			cy.get('#planningApplicationAbout-2').click();
			cy.get('#planningApplicationAbout-3').click();
			cy.get('#planningApplicationAbout-4').click();
			//any one of the above selected then s78 route
		} else {
			cy.get('#planningApplicationAbout-6').click();
		}
		//casplanning route
		cy.advanceToNextPage();
	}

	if (planning === prepareAppealSelector?._selectors?.answerLawfulDevelopmentCertificate) {
		//planning-application-about if any one or all 4  check boxes selects then it should go to s78 route other wise cas planning
		if (context?.isListedBuilding) {
			//cy.getByData(basePage?._selectors.answerYes).click();
			basePage.clickRadioBtn('[data-cy="answer-full-planning"]');
			cy.advanceToNextPage();
		} else {
			basePage.clickRadioBtn('[data-cy="answer-listed-building"]');
			//	cy.getByData(basePage?._selectors.answerNo).click();
			cy.advanceToNextPage();
		}
	}

	// Select the application decision granted or refused or no decision
	let grantedOrRefusedId;
	if (statusOfOriginalApplication === prepareAppealSelector?._selectors?.statusOfOriginalApplicationRefused) {
		grantedOrRefusedId = basePage._selectors?.answerRefused;
	} else if (statusOfOriginalApplication === prepareAppealSelector?._selectors?.statusOfOriginalApplicationNoDecision) {
		grantedOrRefusedId = basePage._selectors?.answerNodecisionreceived;
	} else {
		grantedOrRefusedId = basePage._selectors?.answerGranted;
	}
	if (planning === prepareAppealSelector?._selectors?.answerPriorApproval) {
		context.hasPriorApprovalForExistingHome === true && statusOfOriginalApplication === prepareAppealSelector._selectors.statusOfOriginalApplicationRefused ?
			initialiseHouseHolderPlanning(planning, grantedOrRefusedId, prepareAppealSelector._selectors.priorApprovalText, expeditedAppeal, context, prepareAppealData, lpaManageAppealsData, questionnaireTestCases, statementTestCases) :
			initialiseFullPlanning(planning, grantedOrRefusedId, prepareAppealSelector._selectors.priorApprovalText, expeditedAppeal, context, prepareAppealData, lpaManageAppealsData, questionnaireTestCases, statementTestCases);
	} else if (planning === prepareAppealSelector?._selectors?.answerFullAppeal || planning === prepareAppealSelector?._selectors?.answerOutlinePlanning || planning === prepareAppealSelector?._selectors?.answerReservedMatters) {
		const applicationTypes = {
			[prepareAppealSelector._selectors.answerFullAppeal]: prepareAppealSelector._selectors.fullAppealText,
			[prepareAppealSelector._selectors.answerOutlinePlanning]: prepareAppealSelector._selectors.outlinePlanningText,
			[prepareAppealSelector._selectors.answerReservedMatters]: prepareAppealSelector._selectors.reservedMattersText
		};
		const applicationType = applicationTypes[planning];
		initialiseFullPlanning(planning, grantedOrRefusedId, applicationType, expeditedAppeal, context, prepareAppealData, lpaManageAppealsData, questionnaireTestCases, statementTestCases);
	} else if (planning === prepareAppealSelector?._selectors?.answerListedBuilding) {
		initialiseListedBuilding(planning, grantedOrRefusedId, prepareAppealSelector?._selectors?.listedBuildingText, context, prepareAppealData, lpaManageAppealsData, questionnaireTestCases, statementTestCases);
	} else if (planning === prepareAppealSelector?._selectors?.answerRemovalOrVariationOfConditions) {
		const applicationType = prepareAppealSelector?._selectors?.removalOrVariationOfConditionsText;
		if (context?.isListedBuilding) {
			initialiseListedBuilding(planning, grantedOrRefusedId, applicationType, context, prepareAppealData, lpaManageAppealsData, questionnaireTestCases, statementTestCases);
		} else if (grantedOrRefusedId === basePage._selectors?.answerRefused) {
			initialiseHouseHolderPlanning(planning, grantedOrRefusedId, applicationType, expeditedAppeal, context, prepareAppealData, lpaManageAppealsData, questionnaireTestCases, statementTestCases);
		} else {
			initialiseFullPlanning(planning, grantedOrRefusedId, applicationType, expeditedAppeal, context, prepareAppealData, lpaManageAppealsData, questionnaireTestCases, statementTestCases);
		}
	} else if (planning === prepareAppealSelector?._selectors?.answerHouseholderPlanning) {
		statusOfOriginalApplication === prepareAppealSelector?._selectors?.statusOfOriginalApplicationRefused ?
			initialiseHouseHolderPlanning(planning, grantedOrRefusedId, prepareAppealSelector?._selectors?.householderPlanningText, expeditedAppeal, context, prepareAppealData, lpaManageAppealsData, questionnaireTestCases, statementTestCases) : initialiseFullPlanning(planning, grantedOrRefusedId, prepareAppealSelector?._selectors?.householderPlanningText, expeditedAppeal, context, prepareAppealData, lpaManageAppealsData, questionnaireTestCases, statementTestCases);
	} else if (planning === prepareAppealSelector?._selectors?.answerMinorCommercialDevelopment) {
		if (context?.selectAllPlanningApplicationAbout) {
			//s78 route
			initialiseFullPlanning(planning, grantedOrRefusedId, prepareAppealSelector?._selectors?.casPlanningText, expeditedAppeal, context, prepareAppealData, lpaManageAppealsData, questionnaireTestCases, statementTestCases);
		} else {
			//cas planning route
			statusOfOriginalApplication === prepareAppealSelector?._selectors?.statusOfOriginalApplicationRefused ?
				initialiseCasPlanning(planning, grantedOrRefusedId, prepareAppealSelector?._selectors?.casPlanningText, expeditedAppeal, context, prepareAppealData, lpaManageAppealsData, questionnaireTestCases, statementTestCases) :
				initialiseFullPlanning(planning, grantedOrRefusedId, prepareAppealSelector?._selectors?.casPlanningText, expeditedAppeal, context, prepareAppealData, lpaManageAppealsData, questionnaireTestCases, statementTestCases);
		}
	} else if (planning === prepareAppealSelector?._selectors?.answerMinorCommercialAdvertisement) {
		statusOfOriginalApplication === prepareAppealSelector?._selectors?.statusOfOriginalApplicationRefused ?
			initialiseAdvertPlanning(planning, grantedOrRefusedId, prepareAppealSelector?._selectors?.advertText, expeditedAppeal, context, prepareAppealData, lpaManageAppealsData, questionnaireTestCases, statementTestCases) : initialiseAdvertPlanning(planning, grantedOrRefusedId, prepareAppealSelector?._selectors?.advertText, expeditedAppeal, context, prepareAppealData, lpaManageAppealsData, questionnaireTestCases, statementTestCases);
	} else if (planning === prepareAppealSelector?._selectors?.answerLawfulDevelopmentCertificate) {
		initialiseLDCPlanning(planning, grantedOrRefusedId, prepareAppealSelector?._selectors?.ldcText, context, prepareAppealData, lpaManageAppealsData, questionnaireTestCases, statementTestCases);
	}
};
