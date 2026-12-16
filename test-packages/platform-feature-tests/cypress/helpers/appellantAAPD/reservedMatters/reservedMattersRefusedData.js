import { reservedMattersData } from './reservedMattersData';

export const reservedMattersRefusedTestCases = [
    {
        ...reservedMattersData,
        tags: ['smoke', 'expedited', '@reserved-matters-refused-expedited'],
        statusOfOriginalApplication: 'refused',
        expeditedAppeal: true
    },
    {
        ...reservedMattersData,
        tags: ['smoke', '@reserved-matters-refused'],
        statusOfOriginalApplication: 'refused',
        expeditedAppeal: false
    }
];
