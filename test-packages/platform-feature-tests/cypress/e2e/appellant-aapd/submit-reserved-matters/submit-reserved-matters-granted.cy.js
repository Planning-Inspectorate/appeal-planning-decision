// @ts-nocheck
/// <reference types="cypress"/>
import { reservedMattersGrantedTestCases } from '../../../helpers/appellantAAPD/reservedMatters/reservedMattersGrantedData';
import { fullAppealQuestionnaireTestCases as questionnaireTestCases } from '../../../helpers/lpaManageAppeals/fullAppealQuestionnaireData';
import { statementTestCases } from '../../../helpers/lpaManageAppeals/statementData';
import { users } from '../../../fixtures/users.js';
const { submitAppealFlow } = require('../../../support/flows/sections/appellantAAPD/appeal');

describe('Submit a granted reserved matters appeal', { tags: ['@reserved-matters', '@reserved-matters-granted'] }, () => {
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

    reservedMattersGrantedTestCases.forEach((context) => {
        const {
            statusOfOriginalApplication,
            typeOfDecisionRequested,
            statusOfPlanningObligation,
            typeOfPlanningApplication,
            expeditedAppeal
        } = context;

        it(`submits a reserved matters appeal when the outcome is ${statusOfOriginalApplication} and expedited is ${expeditedAppeal}`, { tags: context.tags || [] }, () => {
            submitAppealFlow({
                statusOfOriginalApplication,
                typeOfDecisionRequested,
                statusOfPlanningObligation,
                planning: typeOfPlanningApplication,
                expeditedAppeal,
                context,
                prepareAppealData,
                lpaManageAppealsData,
                questionnaireTestCases,
                statementTestCases
            });
        });
    });
});