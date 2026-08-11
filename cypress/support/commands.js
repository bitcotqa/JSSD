// Custom commands
Cypress.Commands.add('login', (email, password, targetPath = '/overview') => {
  cy.visit(targetPath, { failOnStatusCode: false });

  cy.url({ timeout: 20000 }).then((url) => {
    if (url.includes('/login')) {
      cy.get('input[type="email"], input[placeholder*="Email"]', { timeout: 20000 })
        .first()
        .clear()
        .type(email);
      cy.get('input[type="password"], input[placeholder*="Password"]')
        .first()
        .clear()
        .type(password);
      cy.contains('button', /sign in|login/i).click();
      cy.url({ timeout: 30000 }).should('not.include', '/login');
      cy.visit(targetPath, { failOnStatusCode: false });
    }
  });

  cy.url({ timeout: 20000 }).should('include', targetPath);
});

Cypress.Commands.add('getElementText', (selector) => {
  return cy.get(selector).invoke('text');
});

Cypress.Commands.add('getElementCount', (selector) => {
  return cy.get(selector).its('length');
});
