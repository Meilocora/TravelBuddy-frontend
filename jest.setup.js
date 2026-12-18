require('react-native-gesture-handler/jestSetup');

// Reanimated 4 runs its worklets in react-native-worklets, which has no
// native part in jest, so it needs its own mock.
jest.mock('react-native-worklets', () =>
  require('react-native-worklets/lib/module/mock'),
);

// Reanimated 4.7 calls setCSSEventHandler while it is imported, and the JS
// implementation it uses in jest throws there. A no-op keeps the import working.
jest.mock('react-native-reanimated/src/css/native/proxy', () => ({
  ...jest.requireActual('react-native-reanimated/src/css/native/proxy'),
  setCSSEventHandler: () => {},
}));

jest.mock('react-native-reanimated', () =>
  require('react-native-reanimated/mock'),
);

jest.mock('@react-native-async-storage/async-storage', () =>
  require('@react-native-async-storage/async-storage/jest/async-storage-mock'),
);

jest.mock('react-native-safe-area-context', () => {
  const React = require('react');

  return {
    SafeAreaProvider: ({children}) => children,
    SafeAreaView: ({children}) => children,
    useSafeAreaInsets: () => ({top: 0, right: 0, bottom: 0, left: 0}),
  };
});