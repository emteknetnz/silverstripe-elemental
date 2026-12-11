const adminDir = '<rootDir>/../../silverstripe/admin';

// One React: every react import, including Elemental's own testing library, resolves to admin's copy
module.exports = {
  testEnvironment: 'jsdom',
  roots: ['<rootDir>/client/src/esm'],
  testMatch: ['**/tests/**/*-test.js?(x)'],
  transform: { '.*': 'babel-jest' },
  moduleDirectories: [
    'node_modules',
    `${adminDir}/client/src`,
    `${adminDir}/node_modules`,
  ],
  moduleNameMapper: {
    '^react$': `${adminDir}/node_modules/react`,
    '^react/(.*)$': `${adminDir}/node_modules/react/$1`,
    '^react-dom$': `${adminDir}/node_modules/react-dom`,
    '^react-dom/(.*)$': `${adminDir}/node_modules/react-dom/$1`,
    '^@tanstack/react-query$': `${adminDir}/node_modules/@tanstack/react-query`,
    '\\.css$': '<rootDir>/client/src/esm/tests/styleStub.js',
    '^@silverstripe/admin$': '<rootDir>/client/src/esm/tests/adminFacade.js',
  },
};
