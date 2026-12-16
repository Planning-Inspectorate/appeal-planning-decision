import { reservedMattersData } from './reservedMattersData';

export const reservedMattersGrantedTestCases = [
    {
        ...reservedMattersData,
        tags: ['smoke', 'expedited', '@reserved-matters-granted-expedited'],
        statusOfOriginalApplication: 'granted',
        expeditedAppeal: true
    },
    {
        ...reservedMattersData,
        tags: ['smoke', '@reserved-matters-granted'],
        statusOfOriginalApplication: 'granted',
        expeditedAppeal: false
    }
];
