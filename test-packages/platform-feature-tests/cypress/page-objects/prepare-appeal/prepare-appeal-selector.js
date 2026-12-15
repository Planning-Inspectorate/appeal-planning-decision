export class PrepareAppealSelector {

    _commonDecisionDateSelectors = {
        decisionDateDay: '#decision-date-day',
        decisionDateMonth: '#decision-date-month',
        decisionDateYear: '#decision-date-year'
    }

    _commonApplicationDateSelectors = {
        applicationDateDay: '#application-date-day',
        applicationDateMonth: '#application-date-month',
        applicationDateYear: '#application-date-year'
    }

    _selectors = {
        emailCode: '#email-code',
        applicationReference: '#applicationReference',
        applicationNumber: 'application-number',
        referenceNumber: 'reference-number',
        emailAddress: 'email-address',
        onApplicationDateDay: '#onApplicationDate_day',
        onApplicationDateMonth: '#onApplicationDate_month',
        onApplicationDateYear: '#onApplicationDate_year',
        developmentDescriptionOriginal: '#developmentDescriptionOriginal',
        whyAreYouAppealing: '#whyAreYouAppealing',
        siteUseAtTimeOfApplication: '#siteUseAtTimeOfApplication',
        govukFieldsetHeading: ".govuk-fieldset__heading",
        govukLabelGovUkLabel1: "label.govuk-label.govuk-label--l",
        fullPlanningApplicaitonType: "full-planning",
        houseHolderApplicaitonType: "householder",
        casPlanningApplicationType: "cas-planning",
        advertApplicationType: "adverts",
        listedBuildingApplicaitonType: "listed-building",
        ldcApplicationType: "ldc",
        enforcementApplicationType: "enforcement",
        appellantOther: "other",
        uploadApplicationForm: "upload-application-form",
        statusOfOriginalApplicationWritten: "written",
        statusOfOriginalApplicationRefused: "refused",
        statusOfOriginalApplicationNoDecision: "no decision",
        answerFullAppeal: "answer-full-appeal",
        answerOutlinePlanning: "answer-outline-planning",
        answerReservedMatters: "answer-reserved-matters",
        answerPriorApproval: "answer-prior-approval",
        answerRemovalOrVariationOfConditions: "answer-removal-or-variation-of-conditions",
        answerHouseholderPlanning: "answer-householder-planning",
        answerListedBuilding: "answer-listed-building",
        answerMinorCommercialDevelopment: "answer-minor-commercial-development",
        answerLawfulDevelopmentCertificate: "answer-lawful-development-certificate",
        answerMinorCommercialAdvertisement: "answer-minor-commercial-advertisment",
        fullAppealText: "Full appeal",
        outlinePlanningText: "Outline planning",
        reservedMattersText: "Reserved matters",
        priorApprovalText: "Prior approval",
        removalOrVariationOfConditionsText: "Removal or variation of conditions",
        householderPlanningText: "Householder planning",
        casPlanningText: "Minor commercial development",
        advertText: "Advertisement",
        ldcText: "Lawful development certificate",
        advertisementAppealCaption: "Advertisement appeal",
        commercialAdvertisementAppealCaption: "Commercial advertisement appeal",
        listedBuildingText: "Listed building consent",
        systemTest2BoroughCouncil: "System Test Borough Council 2"
    }
    _fullAppealselectors = {
        ...this._commonDecisionDateSelectors,
        ...this._commonApplicationDateSelectors
    }
    _houseHolderSelectors = {
        decisionDateHouseholderDay: '#decision-date-householder-day',
        decisionDateHouseholderMonth: '#decision-date-householder-month',
        decisionDateHouseholderYear: '#decision-date-householder-year',
    }
    _listedBuildingSelectors = {
        ...this._commonDecisionDateSelectors,
    }
    _casPlanningSelectors = {
        ...this._commonDecisionDateSelectors,
    }
    _advertSelectors = {
        ...this._commonDecisionDateSelectors,
        ...this._commonApplicationDateSelectors,
    }

    _ldcAppealSelectors = {
        ...this._commonDecisionDateSelectors,
    }
    _enforcementAppealSelectors = {
        enforcementIssueDateDay: '#enforcement-issue-date-day',
        enforcementIssueDateMonth: '#enforcement-issue-date-month',
        enforcementIssueDateYear: '#enforcement-issue-date-year',   
        enforcementEffectiveDateDay: '#enforcement-effective-date-day',
        enforcementEffectiveDateMonth: '#enforcement-effective-date-month',
        enforcementEffectiveDateYear: '#enforcement-effective-date-year',
        contactPlanningInspectorateDateDay: '#contact-planning-inspectorate-date-day',
        contactPlanningInspectorateDateMonth: '#contact-planning-inspectorate-date-month',
        contactPlanningInspectorateDateYear: '#contact-planning-inspectorate-date-year',
        answerOrganisation: 'answer-organisation',
        answerAdditionalAppellants: 'answer-group',
        answerIndividual: 'answer-individual',
        appellantFirstName: '#appellantFirstName',
        appellantLastName: '#appellantLastName',
        contactPhoneNumber: '#contactPhoneNumber',
        answerInterestInLandOther: 'answer-other',
        answerInterestInLandTenant: 'answer-tenant',
        answerInterestInLandMortgageLender: 'answer-mortgageLender',
        answerInterestInLandOwner: 'answer-owner',
        interestInAppealLandDetails: '#interestInAppealLand_interestInAppealLandDetails',
        allegedBreachDescription: '#allegedBreachDescription',
        uploadPriorCorrespondenceTask: 'upload-planning-inspectorate-communication',
        uploadEnforcementNoticeTask: 'upload-enforcement-notice',
        namedIndividualFirstName: '#namedIndividual_firstName',
        namedIndividualLastName: '#namedIndividual_lastName',
        answerSelectYourNameNone: 'answer-None',
        enforcementOrganisationName: '#enforcementOrganisationName',
    }

    _houseHolderURLs = {
        beforeYouStart: '/before-you-start',
        appealHouseholderDecison: '/appeal-householder-decision',
        appealsHouseholderAppealForm: '/appeals/householder/appeal-form',
        appealsHouseholderPrepareAppeal: '/appeals/householder/prepare-appeal',
        appealsHouseholderUploadDocuments: '/appeals/householder/upload-documents'
    }
    _casPlanningURLs = {
        beforeYouStart: '/before-you-start',
        casplanning: '/cas-planning',
        appealsCasplanningAppealForm: '/appeals/cas-planning/appeal-form',
        appealsCasplanningPrepareAppeal: '/appeals/cas-planning/prepare-appeal',
        appealsCasplanningUploadDocuments: '/appeals/cas-planning/upload-documents'
    }
    _advertURLs = {
        beforeYouStart: '/before-you-start',
        advert: '/adverts',
        appealsAdvertAppealForm: '/appeals/adverts/appeal-form',
        appealsAdvertPrepareAppeal: '/appeals/adverts/prepare-appeal',
        appealsAdvertUploadDocuments: '/appeals/adverts/upload-documents'
    }
    _enforcementAppealURLs = {
        beforeYouStart: '/before-you-start',
        enforcement: '/enforcement',
        appealsEnforcementAppealForm: '/appeals/enforcement/appeal-form',
        appealsEnforcementPrepareAppeal: '/appeals/enforcement/prepare-appeal',
        appealsEnforcementUploadDocuments: '/appeals/enforcement/upload-documents',
        appealsEnforcementSubmitDeclaration: '/appeals/enforcement/submit/declaration'
    }

    _fullAppealURLs = {
        beforeYouStart: '/before-you-start',
        fullAppealSubmit: '/full-appeal/submit-appeal',
        appealsFullPlanningAppealForm: '/appeals/full-planning/appeal-form',
        appealsFullPlanningPrepareAppeal: '/appeals/full-planning/prepare-appeal',
        appealsFullPlanningUploadDocuments: '/appeals/full-planning/upload-documents'
    }
    _listedBuildingURLs = {
        beforeYouStart: '/before-you-start',
        listedBuildingSubmit: '/listed-building',
        appealslistedBuildingAppealForm: '/appeals/listed-building/appeal-form',
        appealslistedBuildingPrepareAppeal: '/appeals/listed-building/prepare-appeal',
        appealslistedBuildingUploadDocuments: '/appeals/listed-building/upload-documents'
    }
    _ldcAppealURLs = {
        beforeYouStart: '/before-you-start',
        ldcAppealSubmit: '/ldc',
        appealsLdcAppealForm: '/appeals/ldc/appeal-form',
        appealsLdcAppealPrepareAppeal: '/appeals/ldc/prepare-appeal',
        appealsLdcAppealUploadDocuments: '/appeals/ldc/upload-documents'
    }
}