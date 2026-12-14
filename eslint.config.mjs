import firebaseRulesPlugin from '@firebase/eslint-plugin-security-rules';

export default [
  {
    ignores: ['dist/**/*', 'node_modules/**/*', 'tmp/**/*'],
  },
  firebaseRulesPlugin.configs['flat/recommended'],
];
