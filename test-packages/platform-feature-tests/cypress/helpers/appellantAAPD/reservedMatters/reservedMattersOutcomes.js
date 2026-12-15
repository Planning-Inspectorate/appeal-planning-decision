import { reservedMattersData } from './reservedMattersData';

export const reservedMattersTestCases = [
    { ...reservedMattersData, statusOfOriginalApplication: 'granted', tag: '@reserved-matters-granted' },
    { ...reservedMattersData, statusOfOriginalApplication: 'no decision', tag: '@reserved-matters-nodecision' },
    { ...reservedMattersData, statusOfOriginalApplication: 'refused', tag: '@reserved-matters-refused' }
];