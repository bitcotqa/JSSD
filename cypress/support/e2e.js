// Support file
// Import commands
import { register as registerCypressGrep } from '@cypress/grep';
import './commands';

registerCypressGrep();

// Disable uncaught exception handling for debugging
Cypress.on('uncaught:exception', (err, runnable) => {
  // returning false here prevents Cypress from
  // failing the test
  if (err.message.includes('ResizeObserver loop limit exceeded') || err.message.includes('Minified React error #418')) {
    return false;
  }
  return true;
});
