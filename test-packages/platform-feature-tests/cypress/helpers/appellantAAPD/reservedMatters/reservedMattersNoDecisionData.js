import { reservedMattersData } from './reservedMattersData';

export const reservedMattersNoDecisionTestCases = [
    {
        ...reservedMattersData,
        tags: ['smoke', '@reserved-matters-nodecision'],
        statusOfOriginalApplication: 'no decision',
        expeditedAppeal: false
    }
];
