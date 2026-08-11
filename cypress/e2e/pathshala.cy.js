// Pathshala Module Tests
describe('JSSD Admin Portal - Pathshala Module', () => {
  const email = 'krithikadandapani+Approved@bitcot.com';
  const password = 'Bitcot@123';

  const pathshalaPath = '/pathshala';

  // Registered student used to exercise the approve/reject actions on the
  // "Registered Students" tab. The search term must resolve to a single row.
  const registeredStudent = 'james cameron';

  // Volunteer date-slot inputs for the "Pathshala Settings" tab (these slots are what
  // members see when booking food-serving / cleaning volunteer duties). Every value can
  // be supplied by the user at runtime via Cypress env, e.g.:
  //   --env slotDate=2027-08-15,slotFood=10,slotCleaning=4,slotNote="Orientation day"
  // The defaults are unique per run so the test stays repeatable and self-cleaning.
  const slotStamp = Date.now();
  const uniqueSlotDate = () => {
    const base = new Date(2035, 0, 1);
    base.setDate(base.getDate() + (slotStamp % 3000));
    return base.toISOString().slice(0, 10);
  };
  const slotInput = {
    date: Cypress.env('slotDate') || uniqueSlotDate(),
    food: String(Cypress.env('slotFood') || '7'),
    cleaning: String(Cypress.env('slotCleaning') || '3'),
    note: Cypress.env('slotNote') || `Cypress ADD ${slotStamp}`
  };
  const slotUpdate = {
    food: String(Cypress.env('slotEditFood') || '9'),
    cleaning: String(Cypress.env('slotEditCleaning') || '5'),
    note: Cypress.env('slotEditNote') || `Cypress EDIT ${slotStamp}`
  };

  const mockEvent = () => {
    const timestamp = Date.now();
    return {
      name: `Cypress Pathshala ${timestamp}`,
      date: '2026-12-15',
      location: '123 Cypress Automation Hall, San Jose, CA',
      description: 'Automated Pathshala event created by Cypress',
      rsvpMessage: 'Please RSVP for this automated Cypress test event'
    };
  };

  const mockEventUpdate = () => {
    const timestamp = Date.now();
    return {
      date: '2026-12-20',
      location: '456 Updated Cypress Blvd, San Jose, CA',
      description: `Updated automated description ${timestamp}`,
      rsvpMessage: 'Updated automated RSVP message'
    };
  };

  // Waits for content loaders to clear before interacting with the page. Used on tabs
  // whose loader resolves normally (Manage, Registered Students, Settings).
  const settleLoaders = () => {
    cy.get('.animate-spin', { timeout: 30000 }).should('not.exist');
  };

  // The Volunteer Slot Tracking tab keeps a persistent inline loader (the cleaning-service
  // card / tab-bar count) that can spin indefinitely, so waiting for all spinners to clear
  // times out there. Use a fixed settle after actions on that tab instead.
  const settleVolunteer = () => {
    cy.wait(1500);
  };

  const openPathshala = () => {
    cy.login(email, password, pathshalaPath);
    cy.url().should('include', pathshalaPath);
    cy.contains('button, [role="tab"], a', /manage pathshala/i, { timeout: 30000 }).should('be.visible');
    cy.contains('button', /create pathshala/i, { timeout: 30000 }).should('be.visible');
  };

  const searchPathshala = (name) => {
    cy.get('input[placeholder*="Search pathshala"]', { timeout: 30000 })
      .filter(':visible')
      .first()
      .should('not.be.disabled')
      .then(($input) => {
        const input = $input[0];
        const setter = Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype, 'value').set;
        setter.call(input, name);
        input.dispatchEvent(new Event('input', { bubbles: true }));
        input.dispatchEvent(new Event('change', { bubbles: true }));
      });
    cy.wait(1500);
  };

  const setDialogField = (name, value) => {
    cy.get('[role="dialog"]', { timeout: 30000 })
      .find(`[name="${name}"]`)
      .then(($element) => {
        const element = $element[0];
        const proto = element.tagName === 'TEXTAREA' ? window.HTMLTextAreaElement.prototype : window.HTMLInputElement.prototype;
        const setter = Object.getOwnPropertyDescriptor(proto, 'value').set;
        setter.call(element, value);
        element.dispatchEvent(new Event('input', { bubbles: true }));
        element.dispatchEvent(new Event('change', { bubbles: true }));
        element.dispatchEvent(new Event('blur', { bubbles: true }));
      });
  };

  const fillEventDialog = (data) => {
    if (data.name !== undefined) setDialogField('name', data.name);
    if (data.date !== undefined) setDialogField('date', data.date);
    if (data.location !== undefined) setDialogField('location', data.location);
    if (data.description !== undefined) setDialogField('description', data.description);
    if (data.rsvpMessage !== undefined) setDialogField('rsvpMessage', data.rsvpMessage);
  };

  const createPathshalaEvent = (data) => {
    // The events list renders a spinner during its initial load; clicking the
    // Create button while it is still loading gets swallowed by the re-render
    // and the dialog never opens. Wait for the spinner to clear first.
    settleLoaders();
    cy.contains('button', /create pathshala/i, { timeout: 30000 }).click({ force: true });
    cy.contains('[role="dialog"]', /create pathshala event/i, { timeout: 30000 }).should('be.visible');
    fillEventDialog(data);
    cy.get('[role="dialog"]').contains('button', /^create event$/i).should('not.be.disabled').click({ force: true });
    cy.contains(/created successfully/i, { timeout: 30000 }).should('be.visible');
  };

  // Locates the event card by its heading, opens the 3-dots dropdown and clicks a menu item.
  const clickCardMenuItem = (eventName, itemMatcher) => {
    searchPathshala(eventName);
    cy.contains('h2, h3, h4', eventName, { timeout: 30000 }).should('be.visible');
    cy.get('body').then(($body) => {
      const heading = [...$body.find('h2, h3, h4')].find((element) => (element.textContent || '').includes(eventName));
      expect(heading, `card heading for ${eventName}`).to.exist;

      let card = heading;
      while (card && !(card.querySelector && card.querySelector('button[data-slot="dropdown-menu-trigger"]'))) {
        card = card.parentElement;
      }
      const trigger = card && card.querySelector('button[data-slot="dropdown-menu-trigger"]');
      expect(trigger, `3-dots menu trigger for ${eventName}`).to.exist;
      cy.wrap(trigger).scrollIntoView().click({ force: true });
    });
    cy.contains('[role="menuitem"]', itemMatcher, { timeout: 15000 }).filter(':visible').first().click({ force: true });
  };

  const openFoodRsvp = (eventName) => {
    searchPathshala(eventName);
    cy.contains('h2, h3, h4', eventName, { timeout: 30000 }).should('be.visible');
    cy.get('body').then(($body) => {
      const heading = [...$body.find('h2, h3, h4')].find((element) => (element.textContent || '').includes(eventName));
      expect(heading, `card heading for ${eventName}`).to.exist;

      let card = heading;
      for (let depth = 0; depth < 8 && card; depth += 1) {
        const foodButton = [...card.querySelectorAll('button')].find((button) => /food rsvp/i.test(button.textContent || ''));
        if (foodButton) {
          cy.wrap(foodButton).scrollIntoView().click({ force: true });
          return;
        }
        card = card.parentElement;
      }
      throw new Error(`Food RSVP button not found for ${eventName}`);
    });
    cy.contains('h1, h2', /food rsvp management/i, { timeout: 30000 }).should('be.visible');
    cy.url().should('include', '/rsvp');
  };

  // ----- Pathshala Settings (volunteer date slots) helpers -----

  const openPathshalaSettings = () => {
    settleLoaders();
    cy.contains('[role="tab"], button', /pathshala settings/i, { timeout: 30000 }).click({ force: true });
    cy.contains('button', /add date slot/i, { timeout: 30000 }).should('be.visible');
  };

  // Sets a slot dialog field (looked up by id) using the native value setter so the
  // React-controlled inputs register the change.
  const setSlotField = (id, value) => {
    cy.get('[role="dialog"]', { timeout: 30000 }).find(`#${id}`).then(($element) => {
      const element = $element[0];
      const proto = element.tagName === 'TEXTAREA' ? window.HTMLTextAreaElement.prototype : window.HTMLInputElement.prototype;
      const setter = Object.getOwnPropertyDescriptor(proto, 'value').set;
      setter.call(element, value);
      element.dispatchEvent(new Event('input', { bubbles: true }));
      element.dispatchEvent(new Event('change', { bubbles: true }));
      element.dispatchEvent(new Event('blur', { bubbles: true }));
    });
  };

  const fillSlotDialog = (data) => {
    // Set the numeric / text fields first and the date last: the date is a
    // React-controlled input whose change must be the final commit before saving,
    // otherwise a re-render triggered by a later field can drop it and the save is
    // rejected (leaving the dialog open).
    if (data.food !== undefined) setSlotField('food-cap', data.food);
    if (data.cleaning !== undefined) setSlotField('cleaning-cap', data.cleaning);
    if (data.note !== undefined) setSlotField('note', data.note);
    if (data.date !== undefined) setSlotField('slot-date', data.date);
  };

  const saveSlot = () => {
    // Let the controlled inputs settle so the save submits the committed values.
    cy.wait(500);
    cy.get('[role="dialog"]').contains('button', /save slot/i).should('not.be.disabled').click({ force: true });
    cy.get('[role="dialog"]', { timeout: 30000 }).should('not.exist');
  };

  // The settings roster does not auto-refetch after a save/delete, so reload it explicitly.
  const refreshSlots = () => {
    cy.contains('button', /refresh/i, { timeout: 30000 }).click({ force: true });
    cy.wait(1500);
  };

  // The roster is paginated (ascending by date) so a newly added far-future slot lands
  // on the last page. Jump to the highest-numbered page when pagination is present.
  const goToLastSlotPage = () => {
    cy.get('body').then(($body) => {
      const pageButtons = $body
        .find('.customPagi button')
        .toArray()
        .filter((element) => /^\d+$/.test(element.innerText.trim()));
      if (pageButtons.length > 1) {
        cy.get('.customPagi button')
          .filter((index, element) => /^\d+$/.test(element.innerText.trim()))
          .last()
          .click({ force: true });
        cy.wait(1200);
      }
    });
  };

  // Returns the edit / delete icon button on the slot row identified by its note text.
  // The icon buttons carry no text, so they are located by their lucide svg class.
  const slotRowButton = (note, svgClass) =>
    cy.contains(note, { timeout: 30000 }).should('be.visible').then(($noteEl) => {
      let row = $noteEl[0];
      for (let depth = 0; depth < 12 && row; depth += 1) {
        if (row.querySelector && row.querySelector(`svg.${svgClass}`)) break;
        row = row.parentElement;
      }
      expect(row, `slot row for note "${note}"`).to.exist;
      const button = [...row.querySelectorAll('button')].find((element) => element.querySelector(`svg.${svgClass}`));
      expect(button, `${svgClass} action button`).to.exist;
      return cy.wrap(button);
    });

  // Opens the "Registered Students" tab and waits for the roster to settle.
  const openRegisteredStudents = () => {
    settleLoaders();
    cy.contains('[role="tab"], button', /registered students/i, { timeout: 30000 }).click({ force: true });
    cy.get('input[placeholder*="Search registered students"]', { timeout: 30000 }).should('be.visible');
    settleLoaders();
  };

  // Debounced, controlled search input: set the value natively and dispatch a single
  // input event so the roster refetches to the matching student.
  const searchRegisteredStudent = (name) => {
    cy.get('input[placeholder*="Search registered students"]', { timeout: 30000 })
      .filter(':visible')
      .first()
      .then(($input) => {
        const input = $input[0];
        const setter = Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype, 'value').set;
        setter.call(input, name);
        input.dispatchEvent(new Event('input', { bubbles: true }));
        input.dispatchEvent(new Event('change', { bubbles: true }));
      });
    cy.wait(1200);
    settleLoaders();
  };

  // Reads the "N Approved" summary badge as a number.
  const getApprovedCount = () => {
    settleLoaders();
    return cy.get('body').then(($body) => {
      const text = [...$body.find('*')]
        .map((element) => (element.textContent || '').trim())
        .find((value) => /^\d+\s*Approved$/i.test(value));
      expect(text, 'Approved count badge').to.exist;
      return Number((text.match(/\d+/) || ['0'])[0]);
    });
  };

  // Waits for the "N Approved" badge to settle on the expected value.
  const assertApprovedCount = (expected) => {
    settleLoaders();
    cy.contains(new RegExp(`^\\s*${expected}\\s*Approved\\s*$`, 'i'), { timeout: 30000 }).should('be.visible');
  };

  // Status is the 5th column: Student Name, Grade, Family Name, Contact Details, Status, ...
  const assertRowStatus = (statusMatcher) => {
    settleLoaders();
    cy.get('tbody tr:visible', { timeout: 30000 })
      .first()
      .find('td')
      .eq(4)
      .invoke('text')
      .should('match', statusMatcher);
  };

  const clickRowAction = (actionMatcher) => {
    cy.get('tbody tr:visible', { timeout: 30000 })
      .first()
      .contains('button', actionMatcher)
      .click({ force: true });
    settleLoaders();
  };

  // ----- Volunteer Slot Tracking helpers -----

  const openVolunteerSlots = () => {
    settleLoaders();
    cy.contains('[role="tab"], button', /volunteer slot tracking/i, { timeout: 30000 }).click({ force: true });
    cy.contains('[data-slot="card"]', /food serving slot assignments/i, { timeout: 30000 }).should('be.visible');
    settleVolunteer();
  };

  const selectSlotStatus = (matcher) => {
    cy.get('[role="combobox"]', { timeout: 30000 }).first().click({ force: true });
    cy.get('[role="option"]:visible', { timeout: 15000 }).should('have.length.greaterThan', 0);
    cy.get('[role="option"]:visible').then(($options) => {
      const option = [...$options].find((element) => matcher.test((element.textContent || '').trim()));
      expect(option, `status option ${matcher}`).to.exist;
      cy.wrap(option).click({ force: true });
    });
    settleVolunteer();
    cy.wait(800);
  };

  // Reads the "N Confirmed" / "N Pending" summary badge as a number.
  const getSlotCount = (label) => {
    settleVolunteer();
    return cy.get('body').then(($body) => {
      const text = [...$body.find('*')]
        .map((element) => (element.textContent || '').trim())
        .find((value) => new RegExp(`^\\d+\\s*${label}$`, 'i').test(value));
      expect(text, `${label} badge`).to.exist;
      return Number((text.match(/\d+/) || ['0'])[0]);
    });
  };

  const assertSlotCount = (label, expected) => {
    settleVolunteer();
    cy.contains(new RegExp(`^\\s*${expected}\\s*${label}\\s*$`, 'i'), { timeout: 30000 }).should('be.visible');
  };

  // Locates the assignment card by title, finds the first row whose status badge matches
  // and that exposes the wanted action, then clicks that action. The row status is
  // re-validated (rather than trusting the filter) to avoid acting on a stale row while
  // the roster is still refetching.
  const findSlotRow = ($cards, cardTitle, statusMatcher, actionMatcher) => {
    const card = [...$cards].find((element) => (element.textContent || '').toLowerCase().includes(cardTitle));
    if (!card) return null;
    const content = card.querySelector('[data-slot="card-content"]');
    const rows = content && content.firstElementChild ? [...content.firstElementChild.children] : [];
    return rows.find((row) => {
      const badge = row.querySelector('[data-slot="badge"]');
      const status = badge ? (badge.textContent || '').trim() : '';
      return statusMatcher.test(status) &&
        [...row.querySelectorAll('button')].some((button) => actionMatcher.test((button.textContent || '').trim()));
    }) || null;
  };

  // Finds a matching row across the given rosters (in preference order); the first roster
  // that has an actionable row wins, so the test survives one roster being emptied of a
  // particular status by earlier runs.
  const findSlotRowInAny = ($cards, order, statusMatcher, actionMatcher) => {
    for (const cardTitle of order) {
      const row = findSlotRow($cards, cardTitle, statusMatcher, actionMatcher);
      if (row) return row;
    }
    return null;
  };

  const slotRowExists = (order, statusMatcher, actionMatcher) =>
    cy.get('[data-slot="card"]').then(($cards) => Boolean(findSlotRowInAny($cards, order, statusMatcher, actionMatcher)));

  const actOnSlot = (order, statusMatcher, actionMatcher) => {
    cy.get('[data-slot="card"]', { timeout: 30000 }).should(($cards) => {
      expect(findSlotRowInAny($cards, order, statusMatcher, actionMatcher), `roster row (${statusMatcher}) with action ${actionMatcher}`).to.not.be.null;
    });
    cy.get('[data-slot="card"]').then(($cards) => {
      const row = findSlotRowInAny($cards, order, statusMatcher, actionMatcher);
      const button = [...row.querySelectorAll('button')].find((element) => actionMatcher.test((element.textContent || '').trim()));
      cy.wrap(button).scrollIntoView().click({ force: true });
    });
    settleVolunteer();
    cy.wait(1000);
  };

  beforeEach(() => {
    openPathshala();
  });

  it('Should create, edit, send reminder and delete a Pathshala event', { tags: '@pathshala-manage' }, () => {
    const event = mockEvent();
    const update = mockEventUpdate();

    // Create a disposable event to safely exercise the 3-dots actions.
    createPathshalaEvent(event);

    // Edit Event - fill mock data and save (name kept so the card stays findable).
    clickCardMenuItem(event.name, /edit event/i);
    cy.contains('[role="dialog"]', /edit pathshala event/i, { timeout: 30000 }).should('be.visible');
    fillEventDialog(update);
    cy.get('[role="dialog"]').contains('button', /save changes/i).should('not.be.disabled').click({ force: true });
    cy.contains(/updated successfully|saved|success/i, { timeout: 30000 }).should('be.visible');

    // Send Reminder - a brand new event has no registered families, so no emails are sent.
    clickCardMenuItem(event.name, /send reminder/i);
    cy.contains('[role="dialog"], [role="alertdialog"]', /send event reminder/i, { timeout: 30000 }).should('be.visible');
    cy.get('[role="dialog"], [role="alertdialog"]')
      .filter(':visible')
      .first()
      .contains('button', /^send reminder$/i)
      .click({ force: true });
    cy.contains('[role="dialog"], [role="alertdialog"]', /send event reminder/i, { timeout: 30000 }).should('not.exist');

    // Delete Event - cleans up the disposable event.
    clickCardMenuItem(event.name, /delete event/i);
    cy.contains('[role="dialog"], [role="alertdialog"]', /delete pathshala event/i, { timeout: 30000 }).should('be.visible');
    cy.get('[role="dialog"], [role="alertdialog"]')
      .filter(':visible')
      .first()
      .contains('button', /^delete event$/i)
      .click({ force: true });
    cy.contains(/deleted successfully/i, { timeout: 30000 }).should('be.visible');
  });

  it('Should open Food RSVP and view the attendee list', { tags: '@pathshala-food-rsvp' }, () => {
    // Food RSVP records are member-generated and cannot be seeded from the admin portal,
    // so this test is self-contained: create a disposable event, open its Food RSVP page,
    // verify the roster management UI renders (empty state + search / filter / export
    // controls), then delete the event. This keeps the test deterministic and immune to
    // changes in the live event data.
    const event = mockEvent();
    createPathshalaEvent(event);
    openFoodRsvp(event.name);

    // The RSVP management page and its controls are present even with no RSVPs yet.
    cy.contains(/food rsvp management/i).should('be.visible');
    cy.contains(/no rsvp records found/i, { timeout: 30000 }).should('be.visible');
    cy.get('input[placeholder*="Search by name"]', { timeout: 30000 }).filter(':visible').first().should('be.visible');
    cy.contains('[role="combobox"], button', /all preferences/i).should('be.visible');
    cy.contains('button', /export/i).should('be.visible');

    // Return to the roster (in-app navigation keeps the session) and delete the event.
    cy.contains('a, button', /back to pathshala/i, { timeout: 30000 }).click({ force: true });
    cy.contains('button', /create pathshala/i, { timeout: 30000 }).should('be.visible');
    settleLoaders();
    clickCardMenuItem(event.name, /delete event/i);
    cy.contains('[role="dialog"], [role="alertdialog"]', /delete pathshala event/i, { timeout: 30000 }).should('be.visible');
    cy.get('[role="dialog"], [role="alertdialog"]')
      .filter(':visible')
      .first()
      .contains('button', /^delete event$/i)
      .click({ force: true });
    cy.contains(/deleted successfully/i, { timeout: 30000 }).should('be.visible');
  });

  it('Should add a volunteer date slot and edit it in Pathshala Settings', { tags: '@pathshala-settings' }, () => {
    openPathshalaSettings();

    // ----- Add a new volunteer date slot (this is what members see when booking a
    // food-serving / cleaning volunteer slot from their login). Values come from the
    // user-configurable input (Cypress env) or the repeatable defaults. -----
    cy.contains('button', /add date slot/i).click({ force: true });
    cy.contains('[role="dialog"]', /add slot date/i, { timeout: 30000 }).should('be.visible');
    fillSlotDialog(slotInput);
    saveSlot();

    // The new slot appears in the roster (on the last page, since it sorts last by date).
    refreshSlots();
    goToLastSlotPage();
    cy.contains(slotInput.note, { timeout: 30000 }).scrollIntoView().should('be.visible');

    // ----- Edit the slot's capacities / note and save the changes. -----
    slotRowButton(slotInput.note, 'lucide-square-pen').scrollIntoView().click({ force: true });
    cy.contains('[role="dialog"]', /edit slot date/i, { timeout: 30000 }).should('be.visible');
    fillSlotDialog(slotUpdate);
    saveSlot();

    // The updated note replaces the original one.
    refreshSlots();
    goToLastSlotPage();
    cy.contains(slotUpdate.note, { timeout: 30000 }).scrollIntoView().should('be.visible');
    cy.contains(slotInput.note).should('not.exist');

    // ----- Clean up: delete the slot so re-runs start from a clean state. -----
    slotRowButton(slotUpdate.note, 'lucide-trash-2').scrollIntoView().click({ force: true });
    cy.contains('[role="dialog"], [role="alertdialog"]', /absolutely sure/i, { timeout: 30000 }).should('be.visible');
    cy.get('[role="dialog"], [role="alertdialog"]')
      .filter(':visible')
      .first()
      .contains('button', /^delete$/i)
      .click({ force: true });
    refreshSlots();
    goToLastSlotPage();
    cy.contains(slotUpdate.note, { timeout: 30000 }).should('not.exist');
  });

  it('Should approve and reject a registered student and keep the approved count in sync', { tags: '@pathshala-approve-reject' }, () => {
    openRegisteredStudents();

    // Narrow the roster down to the single student under test.
    searchRegisteredStudent(registeredStudent);
    cy.get('tbody tr:visible', { timeout: 30000 }).should('have.length', 1);

    // Normalise: an already-approved student only exposes "Reject", so reject first
    // to guarantee an "Approve" action is available for the assertions below.
    cy.get('tbody tr:visible').first().find('td').eq(4).invoke('text').then((status) => {
      if (/approved/i.test(status)) {
        clickRowAction(/^reject$/i);
        assertRowStatus(/rejected/i);
      }
    });

    // Approve -> status flips to Approved and the Approved count increments by one.
    getApprovedCount().then((baseline) => {
      clickRowAction(/^approve$/i);
      assertRowStatus(/approved/i);
      assertApprovedCount(baseline + 1);

      // Reject -> status flips to Rejected and the Approved count returns to baseline.
      clickRowAction(/^reject$/i);
      assertRowStatus(/rejected/i);
      assertApprovedCount(baseline);
    });
  });

  it('Should approve and reject volunteer slot assignments in both rosters and keep the counts in sync', { tags: '@pathshala-volunteer-slots' }, () => {
    const FOOD = 'food serving slot assignments';
    const CLEANING = 'cleaning service slot assignments';
    const PENDING = /^pending confirmation$/i;
    const CONFIRMED = /^confirmed$/i;
    const REJECTED = /^rejected$/i;

    openVolunteerSlots();

    // A pending assignment can be approved -> Confirmed +1, Pending -1.
    // Pending rows are the scarce resource (they cannot be regenerated), so this
    // scenario is skipped gracefully once no roster has a pending assignment left.
    selectSlotStatus(/pending confirmation/i);
    slotRowExists([FOOD, CLEANING], PENDING, /^approve$/i).then((exists) => {
      if (!exists) {
        cy.log('No pending assignment available to approve; skipping this scenario');
        return;
      }
      getSlotCount('Confirmed').then((confirmed) => {
        getSlotCount('Pending').then((pending) => {
          actOnSlot([FOOD, CLEANING], PENDING, /^approve$/i);
          assertSlotCount('Confirmed', confirmed + 1);
          assertSlotCount('Pending', pending - 1);
        });
      });
    });

    // A pending assignment can be rejected -> Pending -1 (Confirmed unchanged).
    selectSlotStatus(/pending confirmation/i);
    slotRowExists([CLEANING, FOOD], PENDING, /^reject$/i).then((exists) => {
      if (!exists) {
        cy.log('No pending assignment available to reject; skipping this scenario');
        return;
      }
      getSlotCount('Confirmed').then((confirmed) => {
        getSlotCount('Pending').then((pending) => {
          actOnSlot([CLEANING, FOOD], PENDING, /^reject$/i);
          assertSlotCount('Pending', pending - 1);
          assertSlotCount('Confirmed', confirmed);
        });
      });
    });

    // An accepted (confirmed) assignment can be rejected -> Confirmed -1.
    // This also guarantees at least one rejected assignment exists for the next scenario.
    selectSlotStatus(/^confirmed$/i);
    getSlotCount('Confirmed').then((confirmed) => {
      actOnSlot([FOOD, CLEANING], CONFIRMED, /^reject$/i);
      assertSlotCount('Confirmed', confirmed - 1);
    });

    // A rejected assignment can be approved -> Confirmed +1.
    selectSlotStatus(/^rejected$/i);
    getSlotCount('Confirmed').then((confirmed) => {
      actOnSlot([CLEANING, FOOD], REJECTED, /^approve$/i);
      assertSlotCount('Confirmed', confirmed + 1);
    });
  });
});
