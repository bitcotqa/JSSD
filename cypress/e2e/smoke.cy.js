// Login Test - Smoke Test
describe('JSSD Admin Portal - Authentication', () => {
  const email = 'krithikadandapani+Approved@bitcot.com';
  const password = 'Bitcot@123';

  it('Should login successfully with valid credentials', () => {
    cy.visit('/overview');
    // Check if already logged in
    cy.url().then((url) => {
      if (url.includes('login')) {
        cy.login(email, password);
      }
    });
    cy.url().should('include', '/overview');
    cy.get('body').should('exist');
  });

  it('Should navigate to dashboard after login', () => {
    cy.login(email, password);
    cy.url().should('include', '/overview');
    // Verify header/navigation exists
    cy.get('[class*="navbar"], header, nav').should('exist');
  });
});
