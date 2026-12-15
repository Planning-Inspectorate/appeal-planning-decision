// @ts-nocheck
/// <reference types="cypress"/>
import { reservedMattersTestCases } from '../../../helpers/appellantAAPD/reservedMatters/reservedMattersOutcomes';
import { fullAppealQuestionnaireTestCases as questionnaireTestCases } from '../../../helpers/lpaManageAppeals/fullAppealQuestionnaireData';
import { statementTestCases } from '../../../helpers/lpaManageAppeals/statementData';
import { users } from '../../../fixtures/users.js';
const { submitAppealFlow } = require('../../../support/flows/sections/appellantAAPD/appeal');

describe('Submit a reserved matters appeal', { tags: '@reserved-matters' }, () => {
    let prepareAppealData;
    let lpaManageAppealsData;

    before(() => {
        cy.login(users.appeals.authUser);
    });

    beforeEach(() => {
        cy.fixture('prepareAppealData').then((data) => {
            prepareAppealData = data;
        });
        cy.fixture('lpaManageAppealsData').then((data) => {
            lpaManageAppealsData = data;
        });
    });

    reservedMattersTestCases.forEach((context) => {
        const { statusOfOriginalApplication, typeOfDecisionRequested, statusOfPlanningObligation, typeOfPlanningApplication, tag } = context;

        it(`submits a reserved matters appeal when the outcome is ${statusOfOriginalApplication}`, { tags: ['smoke', tag] }, () => {
            submitAppealFlow({
                statusOfOriginalApplication,
                typeOfDecisionRequested,
                statusOfPlanningObligation,
                planning: typeOfPlanningApplication,
                context,
                prepareAppealData,
                lpaManageAppealsData,
                questionnaireTestCases,
                statementTestCases
            });
        });
    });
});