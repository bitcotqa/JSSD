// One-off bulk creation: adds 20 Fixed Price + 30 Biddable labhs to the first
// existing event in the Events list. Retries are disabled so a mid-run retry
// cannot double-create records. Delete this spec after running.
describe('JSSD Admin Portal - bulk labh creation', () => {
  const email = 'krithikadandapani+Approved@bitcot.com';
  const password = 'Bitcot@123';
  const runStamp = Date.now();

  const openFirstEventLabhs = () => {
    cy.contains('h1', 'Events Management', { timeout: 30000 }).should('be.visible');
    cy.get('a[href*="/events/"][href*="/labhs"]', { timeout: 30000 })
      .filter(':visible')
      .first()
      .click({ force: true });
    cy.url({ timeout: 30000 }).should('include', '/labhs');
    cy.contains(/loading biddable labhs/i, { timeout: 30000 }).should('not.exist');
  };

  const createLabh = (type, index) => {
    const data = {
      name: `Cypress Bulk ${type} ${runStamp}-${index}`,
      amount: '101',
      endDate: '2026-08-19',
      endTime: '18:30',
      labharthiCount: '1',
      description: `Bulk ${type} labh #${index} created by Cypress on ${runStamp}.`
    };

    // Open the create-labh form.
    cy.contains('button, a', /add labh|create labh|new labh/i, { timeout: 30000 })
      .filter(':visible')
      .first()
      .should('not.be.disabled')
      .click();
    cy.url({ timeout: 30000 }).should('include', '/create-labh');
    cy.contains('h1', 'Create New Labh').should('be.visible');

    // Fill the form.
    cy.get('input[placeholder="Enter labh name"]').clear().type(data.name);
    cy.contains('[role="combobox"]', /select labh type/i).click();
    cy.get('[role="option"]', { timeout: 10000 }).contains(new RegExp(`^${type}$`, 'i')).click();

    if (/biddable/i.test(type)) {
      cy.get('input[type="number"], input[placeholder="0.00"]').eq(0).clear().type(data.amount);
      cy.get('input[type="date"]').eq(0).clear({ force: true }).type(data.endDate, { force: true });
      cy.get('input[type="time"]').eq(0).clear({ force: true }).type(data.endTime, { force: true });
      cy.get('input[type="number"]').last().clear().type(data.labharthiCount);
    } else {
      cy.get('input[type="number"], input[placeholder="0.00"]').clear().type(data.amount);
    }

    cy.get('textarea[placeholder="Enter labh description"]').clear().type(data.description);

    // Submit and wait until we are back on the labhs list.
    cy.contains('button', /^Create Labh$/).click();
    cy.url({ timeout: 30000 }).should('include', '/labhs').and('not.include', 'create-labh');
    cy.contains(/loading biddable labhs/i, { timeout: 30000 }).should('not.exist');
    cy.log(`Created ${type} labh ${index}`);
  };

  it('creates 20 Fixed Price and 30 Biddable labhs in the first event', { retries: 0 }, () => {
    cy.login(email, password, '/events');
    openFirstEventLabhs();

    for (let i = 1; i <= 20; i += 1) {
      createLabh('Fixed Price', i);
    }
    for (let i = 1; i <= 30; i += 1) {
      createLabh('Biddable', i);
    }
  });
});
