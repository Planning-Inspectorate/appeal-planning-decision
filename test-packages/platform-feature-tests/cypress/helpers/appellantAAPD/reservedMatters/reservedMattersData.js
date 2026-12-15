export const reservedMattersData = {
    typeOfPlanningApplication: 'answer-reserved-matters',
    typeOfDecisionRequested: 'written',
    statusOfPlanningObligation: 'in draft',
    endToEndIntegration: true,
    applicationForm: {
        isAppellant: true,
        areaUnits: 'hectare',
        appellantInGreenBelt: true,
        isOwnsAllLand: false,
        isOwnsSomeLand: true,
        knowsOtherOwners: 'yes',
        isAgriculturalHolding: false,
        majorMionorDevelopmentData: 'major',
        applicationAboutData: 'householder',
        isInspectorNeedAccess: true,
        isAppellantSiteSafety: true,
        iaUpdateDevelopmentDescription: true,
        appellantProcedurePreference: 'written',
        anyOtherAppeals: true,
        isAppellantLinkedCaseAdd: false,
        anySignificantChangesCondition: true
    },
    uploadDocuments: {
        submitPlanningObligation: true,
        finalisedPlanningStatus: 'ready',
        haveSeparateOwnershipAndLandDecl: true,
        isApplyAwardCost: true,
        isSubmitDesignAndAccessStmt: true,
        isNewPlanOrDrawingAvailable: true,
        isOtherNewDocumentAvailable: true
    },
    documents: {
        uploadAppealStmt: 'appeal-statement-valid.pdf',
        uploadApplicationForAppealCost: 'other-supporting-docs.pdf',
        uploadNewPlanOrDrawing: 'plans-drawings.jpeg',
        uploadOtherNewSupportDoc: 'other-supporting-docs.pdf',
        uploadSeparateOwnershipCertAndAgricultureDoc: 'draft-planning-obligation.pdf',
        uploadDesignAndAccessStmt: 'design-and-access-statement.pdf',
        uploadPlansDrawingAndSupportingDocs: 'plans-drawings-and-supporting-documents.pdf',
        uploadFinalisingDocReady: 'additional-final-comments-2.pdf',
        uploadDevelopmentDescription: 'additional-final-comments-1.pdf',
        uploadDecisionLetter: 'decision-letter.pdf',
        uploadPlanningApplConfirmLetter: 'letter-confirming-planning-application.pdf'
    },
    otherAppeals: [{ appealReferenceNumber: '1234567' }, { appealReferenceNumber: '7654321' }],
    finalComments: { check: false, uploadAdditionalDocuments: false }
};