import base from './playwright.config.js';
export default { ...base, projects: undefined, reporter: [["line"]], use: { ...base.use, browserName: 'firefox', launchOptions: {} } };
