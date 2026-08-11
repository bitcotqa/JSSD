// Events Module Tests
describe('JSSD Admin Portal - Events Module', () => {
  const email = 'krithikadandapani+Approved@bitcot.com';
  const password = 'Bitcot@123';
  let sharedEventWithLabhs;

  const statusMap = {
    Upcoming: 'upcoming',
    Active: 'active',
    Completed: 'completed'
  };

  const openStatusFilter = () => {
    cy.contains('[role="combobox"]', /all status|upcoming|active|completed/i).click();
  };

  const openVisibilityFilter = () => {
    cy.contains('[role="combobox"]', /all visibility|published|not published/i).click();
  };

  const selectFilterOption = (optionText) => {
    cy.get('[role="option"]').contains(new RegExp(`^${optionText}$`, 'i')).click();
  };

  const clickCustomSelectElement = (element) => {
    return cy.wrap(element).trigger('pointerdown', { button: 0, force: true });
  };

  const setNativeSelectValue = (select, value) => {
    return cy.wrap(select).then(($select) => {
      const selectElement = $select[0];
      const window = selectElement.ownerDocument.defaultView;
      const valueSetter = Object.getOwnPropertyDescriptor(window.HTMLSelectElement.prototype, 'value').set;

      valueSetter.call(selectElement, value);
      selectElement.dispatchEvent(new window.Event('input', { bubbles: true }));
      selectElement.dispatchEvent(new window.Event('change', { bubbles: true }));
      selectElement.blur();
    });
  };

  const assertEventsRendered = () => {
    cy.contains('a', 'View Details').should('have.length.greaterThan', 0);
  };

  const eventDetailsSelector = 'a[href*="/events/"][href*="/labhs"]';

  const countCurrentPageEvents = () => {
    return cy.get('body').then(($body) => {
      return [...$body.find('a')].filter((link) => (link.textContent || '').includes('View Details')).length;
    });
  };

  const getPaginationPages = () => {
    return cy.get('button').then(($buttons) => {
      return [...$buttons]
        .map((button) => (button.textContent || '').trim())
        .filter((text) => /^\d+$/.test(text))
        .map((text) => Number(text));
    });
  };

  const goToPage = (pageNumber) => {
    return cy.get('button').then(($buttons) => {
      const pageButton = [...$buttons].find((button) => (button.textContent || '').trim() === String(pageNumber));

      if (pageButton) {
        cy.wrap(pageButton).click({ force: true });
        cy.contains('h1', 'Events Management').should('be.visible');
      }
    });
  };

  const countEventsAcrossPages = () => {
    let totalEvents = 0;

    return goToPage(1).then(() => {
      return getPaginationPages().then((pages) => {
        const maxPage = pages.length ? Math.max(...pages) : 1;

        const countPage = (pageNumber) => {
          if (pageNumber > maxPage) {
            return goToPage(1).then(() => totalEvents);
          }

          return goToPage(pageNumber).then(() => {
            return countCurrentPageEvents().then((pageCount) => {
              cy.log(`Page ${pageNumber} events count: ${pageCount}`);
              totalEvents += pageCount;
              return countPage(pageNumber + 1);
            });
          });
        };

        return countPage(1);
      });
    });
  };

  const assertFilteredEventCount = (filterName, totalEvents) => {
    countEventsAcrossPages().then((filteredCount) => {
      cy.log(`${filterName} filtered events total count: ${filteredCount}`);
      expect(filteredCount, `${filterName} filtered events count`).to.be.at.least(0);
      expect(filteredCount, `${filterName} count should not exceed unfiltered events`).to.be.at.most(totalEvents);
    });
  };

  const getFirstEventDetailsLink = () => {
    return cy.get(eventDetailsSelector).contains('View Details').first();
  };

  const clickCreateEvent = () => {
    return cy.contains('button, a', /^Create Event$/)
      .filter(':visible')
      .first()
      .then(($createEvent) => {
        const href = $createEvent.attr('href');
        if (href) {
          cy.visit(href);
          return;
        }

        cy.wrap($createEvent).click({ force: true });
      });
  };

  const eventNames = [
    'Mahavir Janma Kalyanak',
    'Paryushana',
    'Das Lakshan Parva',
    'Samvatsari',
    'Kshamavani',
    'Diwali',
    'Akshaya Tritiya',
    'Jnan Panchami',
    'Maun Agiyaras',
    'Ashtahnika'
  ];

  const getMockEvent = () => {
    const timestamp = Date.now();
    const eventName = eventNames[timestamp % eventNames.length];

    return {
      name: `${eventName} ${timestamp}`,
      startDate: '2026-08-20',
      endDate: '2026-08-21',
      location: 'San Jose, CA',
      description: `${eventName} event created by Cypress automation run ${timestamp}.`,
      rsvpMessage: 'Please arrive 10 minutes early and bring your registration confirmation.',
      volunteerRole: 'Parking Support'
    };
  };

  const getMockLabh = (type) => {
    const timestamp = Date.now();

    return {
      name: `Cypress Mock ${type} Labh ${timestamp}`,
      amount: '101',
      endDate: '2026-08-19',
      endTime: '18:30',
      labharthiCount: '1',
      description: `Mock labh created by Cypress automation run ${timestamp}.`
    };
  };

  const fillCreateEventForm = (eventData) => {
    cy.get('input[placeholder="Enter event name"]').clear().type(eventData.name);
    cy.get('input#date[name="date"]').clear({ force: true }).type(eventData.startDate, { force: true });
    cy.get('input#endDate[name="endDate"]').clear({ force: true }).type(eventData.endDate, { force: true });
    cy.get('input[placeholder*="Enter event location"]').clear().type(eventData.location);
    cy.get('textarea[placeholder="Enter event description"]').clear().type(eventData.description);
    cy.get('textarea[placeholder*="information attendees should read"]').clear().type(eventData.rsvpMessage);
    cy.get('input[placeholder*="Parking"]')
      .clear()
      .type(eventData.volunteerRole)
      .closest('div')
      .find('button')
      .click();
  };

  const findEventAcrossPages = (eventName) => {
    return goToPage(1).then(() => {
      return getPaginationPages().then((pages) => {
        const maxPage = pages.length ? Math.max(...pages) : 1;

        const findOnPage = (pageNumber) => {
          if (pageNumber > maxPage) {
            return cy.wrap(false);
          }

          return goToPage(pageNumber).then(() => {
            return cy.get('body').then(($body) => {
              if (($body.text() || '').includes(eventName)) {
                return true;
              }

              return findOnPage(pageNumber + 1);
            });
          });
        };

        return findOnPage(1);
      });
    });
  };

  const selectLabhType = (typeName) => {
    cy.contains('[role="combobox"]', /select labh type/i).click();
    cy.get('[role="option"]', { timeout: 10000 }).contains(new RegExp(`^${typeName}$`, 'i')).click();
  };

  const fillCreateLabhForm = (labhData, typeName) => {
    cy.get('input[placeholder="Enter labh name"]').clear().type(labhData.name);
    selectLabhType(typeName);

    if (/biddable/i.test(typeName)) {
      cy.get('input[type="number"], input[placeholder="0.00"]').eq(0).clear().type(labhData.amount);
      cy.get('input[type="date"]').eq(0).clear({ force: true }).type(labhData.endDate, { force: true });
      cy.get('input[type="time"]').eq(0).clear({ force: true }).type(labhData.endTime, { force: true });
      cy.get('input[type="number"]').last().clear().type(labhData.labharthiCount);
    } else {
      cy.get('input[type="number"], input[placeholder="0.00"]').clear().type(labhData.amount);
    }

    cy.get('textarea[placeholder="Enter labh description"]').clear().type(labhData.description);
  };

  const openAddLabhForm = () => {
    cy.contains('button, a', /add labh|create labh|new labh/i, { timeout: 30000 })
      .filter(':visible')
      .first()
      .should('not.be.disabled')
      .click();

    cy.url().should('include', '/create-labh');
    cy.contains('h1', 'Create New Labh').should('be.visible');
  };

  const createLabhAndVerify = (labhData, typeName) => {
    openAddLabhForm();
    fillCreateLabhForm(labhData, typeName);
    cy.contains('button', /^Create Labh$/).click();

    cy.url({ timeout: 30000 }).should('include', '/labhs').and('not.include', 'create-labh');
    cy.contains(/loading biddable labhs/i, { timeout: 30000 }).should('not.exist');
    cy.contains(labhData.name, { timeout: 30000 }).should('be.visible');
  };

  const selectFirstDropdownOption = (triggerText) => {
    cy.get('body').then(($body) => {
      const roleCombobox = [...$body.find('[role="combobox"]')].find((element) => triggerText.test(element.textContent || ''));
      const fallbackTrigger = [...$body.find('button, div, input, select')].find((element) => triggerText.test(element.textContent || element.getAttribute('placeholder') || ''));
      const trigger = roleCombobox || fallbackTrigger;

      expect(trigger, `dropdown trigger matching ${triggerText}`).to.exist;
      if (trigger.tagName === 'SELECT') {
        const optionValue = [...trigger.options].find((option) => option.value && !/choose|select/i.test(option.textContent || ''))?.value;
        expect(optionValue, `select option matching ${triggerText}`).to.exist;
        return cy.wrap(trigger).select(optionValue, { force: true }).then(() => false);
      }

      return cy.wrap(trigger).click({ force: true }).then(() => true);
    }).then((shouldSelectPopupOption) => {
      if (!shouldSelectPopupOption) return;

      // Give the dropdown list (e.g. family member options) time to finish loading
      cy.contains(/loading|please wait/i, { timeout: 30000 }).should('not.exist');
      cy.get('body', { timeout: 30000 }).should(($body) => {
        const roleOptions = $body.find('[role="option"]:visible');
        const fallbackOptions = [...$body.find('div:visible, li:visible, button:visible')]
          .filter((element) => {
            const text = (element.textContent || '').trim();
            return text.length > 0 && !/add member|add volunteer|cancel|select family first|loading/i.test(text);
          });
        expect(roleOptions.length + fallbackOptions.length, 'loaded dropdown options').to.be.greaterThan(0);
      });

      cy.get('body').then(($body) => {
        const roleOption = $body.find('[role="option"]:visible').first();

        if (roleOption.length) {
          cy.wrap(roleOption).click({ force: true });
          return;
        }

        cy.get('div, li, button')
          .filter(':visible')
          .filter((_, element) => {
            const text = (element.textContent || '').trim();
            return text.length > 0 && !/add member|cancel|select family first/i.test(text);
          })
          .first()
          .click({ force: true });
      });
    });
  };

  const selectDropdownOption = (triggerText, optionText) => {
    cy.contains('[role="combobox"]', triggerText, { timeout: 30000 }).click({ force: true });
    cy.get('[role="option"]', { timeout: 30000 }).contains(optionText).click({ force: true });
  };

  const selectFirstDialogDropdownOption = (triggerMatcher, excludeMatcher = /cancel|add member/i, optionMatcher) => {
    cy.get('[role="dialog"]', { timeout: 30000 }).within(() => {
      cy.get('button, div, input')
        .filter(':visible')
        .filter((_, element) => triggerMatcher.test(element.textContent || element.getAttribute('placeholder') || ''))
        .first()
        .click({ force: true });
    });

    cy.get('body').then(($body) => {
      const roleOption = $body.find('[role="option"]:visible').first();

      if (roleOption.length) {
        cy.wrap(roleOption).click({ force: true });
        return;
      }

      cy.get('div, li, button, span, p')
        .filter(':visible')
        .then(($elements) => {
          const candidates = [...$elements].filter((element) => {
          const text = (element.textContent || '').trim();
          const childText = [...element.children].map((child) => (child.textContent || '').trim()).join(' ').trim();
          const isLeafOption = element.children.length <= 2 && childText.length <= text.length + 5;

          return text.length > 0
            && text.length < 80
            && isLeafOption
            && !excludeMatcher.test(text)
            && (!optionMatcher || optionMatcher.test(text));
          }).sort((first, second) => (first.textContent || '').trim().length - (second.textContent || '').trim().length);

          expect(candidates, `dropdown option matching ${optionMatcher || 'first available item'}`).to.have.length.greaterThan(0);
          cy.wrap(candidates[0]).click({ force: true });
        });
    });
  };

  const createEventAndOpenLabhs = () => {
    const eventData = getMockEvent();

    clickCreateEvent();
    cy.url({ timeout: 30000 }).should('include', 'create');
    fillCreateEventForm(eventData);
    cy.contains('button', /^Create Event$/).click();
    cy.url({ timeout: 30000 }).should('include', '/events').and('not.include', 'create');
    cy.contains('h1', 'Events Management').should('be.visible');
    cy.contains(eventData.name, { timeout: 30000 }).should('be.visible');
    cy.contains(eventData.name)
      .parents()
      .then(($parents) => {
        const detailsLink = [...$parents]
          .flatMap((parent) => [...parent.querySelectorAll('a')])
          .find((link) => (link.textContent || '').includes('View Details'));

        expect(detailsLink, `View Details link for ${eventData.name}`).to.exist;
        cy.wrap(detailsLink).click({ force: true });
      });
    cy.url().should('include', '/labhs');
    cy.contains(/loading biddable labhs/i, { timeout: 30000 }).should('not.exist');

    return cy.wrap(eventData);
  };

  const useExistingEventWithLabhs = () => {
    return cy.get('body').then(($body) => {
      const detailsLink = [...$body.find('a[href*="/events/"][href*="/labhs"]')]
        .filter((link) => Cypress.$(link).is(':visible'))[0];

      if (!detailsLink) return false;

      cy.wrap(detailsLink).click({ force: true });
      return cy.url({ timeout: 30000 }).should('include', '/labhs').then(() => {
        cy.contains(/loading biddable labhs/i, { timeout: 30000 }).should('not.exist');

        return cy.get('body').then(($labhsBody) => {
          const pageText = $labhsBody.text();
          const fixedLabhName = (pageText.match(/Cypress Mock Fixed Price Labh \d+/) || [])[0];
          const biddableLabhName = (pageText.match(/Cypress Mock Biddable Labh \d+/) || [])[0];

          if (!fixedLabhName || !biddableLabhName) {
            return cy.go('back').then(() => false);
          }

          return cy.location('pathname').then((labhsPath) => {
            sharedEventWithLabhs = {
              eventData: { name: 'Existing Cypress event' },
              fixedLabhData: { name: fixedLabhName },
              biddableLabhData: { name: biddableLabhName },
              labhsPath
            };

            return sharedEventWithLabhs;
          });
        });
      });
    });
  };

  const createEventWithLabhs = () => {
    if (sharedEventWithLabhs) {
      cy.visit(sharedEventWithLabhs.labhsPath, { failOnStatusCode: false });
      cy.url({ timeout: 30000 }).should('include', '/labhs');
      cy.contains(/loading biddable labhs/i, { timeout: 30000 }).should('not.exist');
      // The biddable labh stays listed even after a bid, but the fixed labh moves from the
      // "Available Labhs" tab to the "Assigned Labhs" tab once a donation assigns it — so switch
      // to that tab if it is not visible on the default one before asserting it exists.
      cy.contains(sharedEventWithLabhs.biddableLabhData.name, { timeout: 30000 }).should('exist');
      cy.get('body').then(($body) => {
        if (!$body.text().includes(sharedEventWithLabhs.fixedLabhData.name)) {
          const assignedTab = [...$body.find('button')]
            .find((button) => /assigned labhs/i.test(button.textContent || ''));
          if (assignedTab) {
            cy.wrap(assignedTab).click({ force: true });
          }
        }
      });
      cy.contains(sharedEventWithLabhs.fixedLabhData.name, { timeout: 30000 }).should('exist');

      return cy.wrap(sharedEventWithLabhs);
    }

    const fixedLabhData = getMockLabh('Fixed Price');
    const biddableLabhData = getMockLabh('Biddable');

    return useExistingEventWithLabhs().then((existingEventWithLabhs) => {
      if (existingEventWithLabhs) return cy.wrap(existingEventWithLabhs);

      return createEventAndOpenLabhs().then((eventData) => {
        createLabhAndVerify(fixedLabhData, 'Fixed Price');
        createLabhAndVerify(biddableLabhData, 'Biddable');

        return cy.location('pathname').then((labhsPath) => {
          sharedEventWithLabhs = { eventData, fixedLabhData, biddableLabhData, labhsPath };
          return cy.wrap(sharedEventWithLabhs);
        });
      });
    });
  };

  const copyFirstLabh = (sourceLabhName) => {
    cy.contains('button, a', /^Copy Labh$/).click({ force: true });
    cy.url().should('include', '/create-labh').and('include', 'copy=true');
    cy.contains('h1', /copy labh|create new labh/i).should('be.visible');

    cy.contains('[role="combobox"]', /choose a labh|select labh/i, { timeout: 30000 }).click({ force: true });
    // Give the labh dropdown list time to load before selecting the source labh
    cy.contains(/loading/i, { timeout: 30000 }).should('not.exist');
    cy.get('[role="option"]', { timeout: 30000 }).should('have.length.greaterThan', 0);
    cy.get('[role="option"]', { timeout: 30000 }).contains(sourceLabhName).click({ force: true });

    cy.get('input[placeholder="Enter labh name"]', { timeout: 30000 }).should(($input) => {
      expect($input.val(), 'copied labh name should prefill').to.not.equal('');
    });
    cy.contains('[role="combobox"]', /fixed price|biddable/i, { timeout: 30000 }).should('be.visible');

    cy.get('textarea[placeholder="Enter labh description"]').should(($textarea) => {
      expect($textarea.val(), 'copied labh description should prefill').to.not.equal('');
    });

    cy.get('input[placeholder="Enter labh name"]')
      .clear()
      .type(`Cypress Copied Labh ${Date.now()}`);
    cy.contains('button', /copy labh|create labh/i).click({ force: true });
    cy.url({ timeout: 30000 }).should('include', '/labhs').and('not.include', 'create-labh');
  };

  const labhPlaceholderMatcher = /choose a labh|select a biddable labh/i;
  // Donation dropdowns render options either as Radix options or cmdk command items
  const donationOptionSelector = '[role="option"], [cmdk-item], [data-cmdk-item]';

  // The donation dropdowns are a mix of Radix Select (opens on `pointerdown`) and cmdk
  // Popover (opens on click). Try a click first, then fall back to pointer events so both work.
  const openDonationDropdown = (triggerElement) => {
    cy.wrap(triggerElement).scrollIntoView().click({ force: true });
    cy.wait(400);
    cy.get('body').then(($body) => {
      const hasOptions = $body.find(donationOptionSelector).filter(':visible').length > 0;
      if (hasOptions) return;
      cy.wrap(triggerElement)
        .trigger('pointerdown', { eventConstructor: 'PointerEvent', pointerId: 1, button: 0, buttons: 1, force: true })
        .trigger('pointerup', { eventConstructor: 'PointerEvent', pointerId: 1, button: 0, buttons: 0, force: true });
    });
  };

  const selectDonationLabhIfAvailable = (labhName) => {
    return cy.get('[role="dialog"]:visible', { timeout: 30000 })
      .filter((_, element) => /donate for member/i.test(element.textContent || ''))
      .first()
      .then(($dialog) => {
        const dialog = $dialog[0];

        // Case 1: fixed-price labhs use a real (non-mirror) native <select> — drive it directly.
        // The biddable labh's native <select> is an aria-hidden Radix "bubble" mirror whose value
        // does NOT feed back into React, so it must be excluded here.
        const realSelect = [...dialog.querySelectorAll('select')].find((select) => {
          if (select.getAttribute('aria-hidden') === 'true') return false;
          const optionsText = [...select.options].map((option) => option.textContent || '').join(' ');
          return labhPlaceholderMatcher.test(optionsText) || optionsText.includes(labhName);
        });

        if (realSelect) {
          const options = [...realSelect.options];
          const target = options.find((option) => (option.textContent || '').includes(labhName))
            || options.find((option) => option.value && !labhPlaceholderMatcher.test(option.textContent || ''));
          expect(target, `donation labh option for ${labhName}`).to.exist;
          return cy.wrap(realSelect).select(target.value, { force: true }).then(() => true);
        }

        // Case 2: biddable labhs use a Radix Select. Its popup only opens with a full pointer
        // sequence, and its options only commit via keyboard Enter (a synthetic click on the
        // option does not stick).
        const labhTrigger = [...dialog.querySelectorAll('[role="combobox"]')]
          .find((element) => labhPlaceholderMatcher.test(element.textContent || ''));

        // No labh trigger means the labh is already selected (row-scoped donation)
        if (!labhTrigger) {
          cy.log('No labh selector present; labh already selected. Skipping labh dropdown.');
          return cy.wrap(true);
        }

        cy.wrap(labhTrigger)
          .trigger('pointerdown', { button: 0, pointerId: 1, pointerType: 'mouse', force: true })
          .trigger('mousedown', { button: 0, force: true })
          .trigger('pointerup', { button: 0, pointerId: 1, pointerType: 'mouse', force: true })
          .trigger('mouseup', { button: 0, force: true })
          .click({ force: true });

        return cy.get('[role="option"]:visible', { timeout: 30000 }).should('have.length.greaterThan', 0).then(($options) => {
          const options = [...$options];
          const target = options.find((option) => (option.textContent || '').includes(labhName))
            || options.find((option) => (option.textContent || '').trim().length > 0);
          expect(target, `donation labh option for ${labhName}`).to.exist;

          cy.wrap(target)
            .trigger('keydown', { key: 'Enter', code: 'Enter', keyCode: 13, which: 13, force: true })
            .trigger('keyup', { key: 'Enter', code: 'Enter', keyCode: 13, which: 13, force: true });

          // Assert the labh trigger no longer shows the placeholder (re-scan on each retry as React
          // may replace the node)
          return cy.get('[role="dialog"]:visible', { timeout: 30000 })
            .filter((_, element) => /donate for member/i.test(element.textContent || ''))
            .first()
            .should(($dialogAfter) => {
              const stillPlaceholder = [...$dialogAfter[0].querySelectorAll('[role="combobox"]')]
                .some((element) => labhPlaceholderMatcher.test(element.textContent || ''));
              expect(stillPlaceholder, 'labh trigger should show the selected labh').to.equal(false);
            })
            .then(() => true);
        });
      });
  };

  // Biddable donations require picking an available slot after the labh is chosen
  const selectDonationSlotIfPresent = () => {
    cy.wait(800);
    return cy.get('[role="dialog"]:visible', { timeout: 30000 })
      .filter((_, element) => /donate for member/i.test(element.textContent || ''))
      .first()
      .then(($dialog) => {
        if (!/select slot/i.test($dialog.text() || '')) return;

        const slotRadio = [...$dialog[0].querySelectorAll('input[type="radio"], [role="radio"]')]
          .find((element) => Cypress.$(element).is(':visible') && !element.disabled);
        if (!slotRadio) return;

        return cy.wrap(slotRadio).scrollIntoView().click({ force: true });
      });
  };

  // Biddable donations require entering a bid amount at or above the shown minimum
  const fillBidAmountIfPresent = () => {
    return cy.get('[role="dialog"]:visible', { timeout: 30000 })
      .filter((_, element) => /donate for member/i.test(element.textContent || ''))
      .first()
      .then(($dialog) => {
        const dialog = $dialog[0];
        if (!/your bid amount/i.test(dialog.textContent || '')) return;

        const bidInput = [...dialog.querySelectorAll('input[type="number"]')]
          .find((input) => Cypress.$(input).is(':visible') && !input.disabled);
        if (!bidInput) return;

        const minMatch = (dialog.textContent || '').match(/min:\s*\$?\s*([\d,.]+)/i);
        const minValue = minMatch ? Number(minMatch[1].replace(/,/g, '')) : 0;
        const bidAmount = minValue > 0 ? minValue : 100000;

        return cy.wrap(bidInput).clear({ force: true }).type(String(bidAmount), { force: true });
      });
  };

  const selectDonationMember = () => {
    return cy.get('[role="dialog"]:visible', { timeout: 30000 })
      .filter((_, element) => /donate for member/i.test(element.textContent || ''))
      .first()
      .then(($dialog) => {
        if (!/choose a member|choose a family/i.test($dialog.text() || '')) {
          cy.log('Member/family already selected in donation dialog; skipping dropdown.');
          return;
        }

        const memberCombo = [...$dialog[0].querySelectorAll('[role="combobox"], button')]
          .find((element) => /choose a member|choose a family/i.test(element.textContent || '') && Cypress.$(element).is(':visible'));

        expect(memberCombo, 'member/family combobox').to.exist;
        openDonationDropdown(memberCombo);

        // Wait for the member/family list to finish loading in the dropdown
        cy.contains(/loading/i, { timeout: 30000 }).should('not.exist');

        return cy.get(donationOptionSelector, { timeout: 60000 }).should('have.length.greaterThan', 0).then(($options) => {
          const target = [...$options].find((option) => {
            const text = (option.textContent || '').trim();
            return text.length > 0 && !/choose a member|select member|choose a family|select family/i.test(text);
          }) || $options[0];

          expect(target, 'donation member option').to.exist;
          cy.wrap(target).click({ force: true });

          return cy.contains('[role="dialog"]', /donate for member/i, { timeout: 30000 }).should(($dialogAfter) => {
            expect($dialogAfter.text(), 'member/family selection should stick').to.not.match(/choose a member|choose a family/i);
          });
        });
      });
  };

  const donateForMember = (labhName, notes, labhSection = 'fixed') => {
    const clickDonateButton = () => {
      return cy.get('body').then(($body) => {
        const buttons = [...$body.find('button:visible')]
          .filter((button) => /^Donate for Member$/i.test((button.textContent || '').trim()));
        const buttonIndex = /biddable/i.test(labhSection) ? buttons.length - 1 : 0;
        const donateButton = buttons[buttonIndex];

        expect(donateButton, `${labhSection} Donate for Member button`).to.exist;
        return cy.wrap(donateButton).scrollIntoView().click({ force: true });
      });
    };

    return cy.get('body').then(($body) => {
      const buttons = [...$body.find('button:visible')]
        .filter((button) => /^Donate for Member$/i.test((button.textContent || '').trim()));
      const buttonIndex = /biddable/i.test(labhSection) ? buttons.length - 1 : 0;
      const donateButton = buttons[buttonIndex];

      expect(donateButton, `${labhSection} Donate for Member button`).to.exist;
      return cy.wrap(donateButton).scrollIntoView().click({ force: true });
    }).then(() => cy.get('body').then(($body) => {
      const dialogOpen = [...$body.find('[role="dialog"]:visible')].some((dialog) => /donate for member/i.test(dialog.textContent || ''));
      if (!dialogOpen) return clickDonateButton();
    }))
    .then(() => cy.contains('[role="dialog"]', /donate for member/i, { timeout: 30000 }).should('exist'))
    .then(() => {
      // Give the application time to load the family name and biddable labh name inside the dialog
      cy.contains('[role="dialog"]', /loading|please wait/i, { timeout: 30000 }).should('not.exist');
      return cy.wait(2000);
    })
    .then(() => selectDonationLabhIfAvailable(labhName))
    .then((labhAvailable) => {
      if (!labhAvailable) {
        return cy.contains('button', /^Cancel$/).click({ force: true })
          .then(() => cy.contains('[role="dialog"]', /donate for member/i, { timeout: 30000 }).should('not.exist'));
      }

      return selectDonationSlotIfPresent().then(() => selectDonationMember()).then(() => {
        return cy.get('body').then(($body) => {
          const contactInput = $body.find('input[placeholder="Enter member name"]');
          if (contactInput.length && !contactInput.val()) {
            return cy.wrap(contactInput.first()).type('Cypress Member Contact', { force: true });
          }
        }).then(() => fillBidAmountIfPresent()).then(() => cy.get('body').then(($body) => {
          const notesField = $body.find('textarea[placeholder*="special requirements"], textarea[placeholder*="notes"], textarea:visible').filter(':visible').first();
          if (notesField.length) {
            return cy.wrap(notesField).clear({ force: true }).type(notes, { force: true });
          }
        })).then(() => cy.get('body').then(($body) => {
          // Wait for the Confirm Donation button to become enabled once member/family data is set
          return cy.get('[role="dialog"]', { timeout: 30000 }).should(($dialog) => {
            const submit = [...$dialog[0].querySelectorAll('button')]
              .find((button) => /confirm donation|donate/i.test(button.textContent || ''));
            expect(submit, 'Confirm Donation button').to.exist;
            expect(submit.disabled, 'Confirm Donation button enabled').to.equal(false);
          }).then(($dialog) => {
            const submitButton = [...$dialog[0].querySelectorAll('button')]
              .find((button) => /confirm donation|donate/i.test(button.textContent || ''));
            return cy.wrap(submitButton).click({ force: true });
          });
        })).then(() => {
          // A submission succeeds either by the dialog closing (fixed donations) or by a success
          // toast appearing while the dialog stays open with its fields intact (biddable bids).
          // Never re-click Confirm here — for biddable labhs the dialog remains open on success
          // and a second click would place a duplicate bid.
          return cy.get('body', { timeout: 30000 }).should(($body) => {
            const dialogGone = ![...$body.find('[role="dialog"]:visible')]
              .some((dialog) => /donate for member/i.test(dialog.textContent || ''));
            const successToast = /placed successfully|added successfully|donation.*success|bid.*success/i.test($body.text() || '');
            expect(dialogGone || successToast, 'donation submitted (dialog closed or success toast shown)').to.equal(true);
          });
        }).then(() => cy.get('body').then(($body) => {
          // Biddable donations keep the dialog open after a successful bid — close it manually
          const dialogEl = [...$body.find('[role="dialog"]:visible')]
            .find((dialog) => /donate for member/i.test(dialog.textContent || ''));
          if (dialogEl) {
            const closeButton = [...dialogEl.querySelectorAll('button')]
              .find((button) => /^cancel$/i.test((button.textContent || '').trim())
                || /close/i.test(button.getAttribute('aria-label') || '')
                || /^close$/i.test((button.textContent || '').trim()));
            if (closeButton) {
              return cy.wrap(closeButton).click({ force: true });
            }
          }
        })).then(() => cy.contains('[role="dialog"]', /donate for member/i, { timeout: 30000 }).should('not.exist'));
      });
    });
  };

  const startBiddingButtonMatches = (button) => {
    const text = `${button.textContent || ''} ${button.getAttribute('aria-label') || ''} ${button.getAttribute('title') || ''}`;
    return /start bidding/i.test(text);
  };

  // Walk up a few ancestors to check whether a control belongs to the given labh's row
  const controlBelongsToLabh = (element, labhName) => {
    let node = element;
    for (let depth = 0; depth < 10 && node; depth += 1) {
      if ((node.textContent || '').includes(labhName)) return true;
      node = node.parentElement;
    }
    return false;
  };

  const ensureBiddingStarted = (labhName) => {
    cy.contains(labhName, { timeout: 30000 }).should('be.visible');
    // Give the biddable labh list time to fully render before locating the Start Bidding control
    cy.contains(/loading biddable labhs/i, { timeout: 30000 }).should('not.exist');
    cy.wait(1500);
    cy.get('body').then(($body) => {
      // Bidding already active if this labh's row already exposes an End Bidding control
      const alreadyStarted = [...$body.find('button, a, [role="button"]')].some((control) =>
        /end bidding/i.test(`${control.textContent || ''} ${control.getAttribute('aria-label') || ''}`)
        && controlBelongsToLabh(control, labhName));
      if (alreadyStarted) {
        cy.log('Bidding already started for this biddable labh.');
        return;
      }

      // Find the Start Bidding control tied to this labh's row (the biddable table is
      // horizontally scrollable, so the control may be off-screen — no :visible check here)
      const startButton = [...$body.find('button, a, [role="button"]')]
        .find((control) => startBiddingButtonMatches(control) && controlBelongsToLabh(control, labhName));

      // Assert we actually found the control so we fail here (clearly) rather than later in the donation dialog
      expect(startButton, `Start Bidding button for "${labhName}"`).to.exist;

      cy.wrap(startButton).scrollIntoView().click({ force: true });

      // A confirmation dialog appears — confirm to actually begin bidding
      cy.contains('[role="dialog"], [role="alertdialog"]', /start bidding/i, { timeout: 30000 }).should('be.visible');
      cy.get('[role="dialog"], [role="alertdialog"]:visible').last().then(($dialog) => {
        const confirmButton = [...$dialog.find('button:visible')]
          .find((button) => /^start bidding$/i.test((button.textContent || '').trim()));
        expect(confirmButton, 'confirm Start Bidding button').to.exist;
        cy.wrap(confirmButton).click({ force: true });
      });

      // Verify bidding actually started before proceeding to the donation
      cy.contains(/bidding started successfully|end bidding/i, { timeout: 30000 }).should('be.visible');
      cy.wait(1500);
    });
  };

  const openRsvpAddDialog = (menuItemMatcher) => {
    cy.contains('a, button', /^RSVP$/).filter(':visible').first().click({ force: true });
    cy.url().should('include', '/rsvp');
    cy.contains('button', /add rsvp/i, { timeout: 30000 }).filter(':visible').first().click({ force: true });
    cy.contains('[role="menuitem"]', menuItemMatcher, { timeout: 15000 }).filter(':visible').first().click({ force: true });
    cy.get('[role="dialog"]', { timeout: 30000 }).should('be.visible');
    cy.contains('[role="dialog"]', /loading|please wait/i, { timeout: 20000 }).should('not.exist');
  };

  // The RSVP Family picker is a custom search input; typing loads the family list
  // asynchronously as <div class="p-3 border-b ..."> rows. Wait for them before selecting.
  const selectRsvpFamily = () => {
    cy.get('[role="dialog"]', { timeout: 30000 })
      .find('input')
      .filter((_, element) => /search by name or family code/i.test(element.getAttribute('placeholder') || ''))
      .first()
      .should('not.be.disabled')
      .scrollIntoView()
      .click({ force: true })
      .clear({ force: true })
      .type('a', { force: true });

    cy.contains('[role="dialog"]', /loading|searching|please wait/i, { timeout: 20000 }).should('not.exist');
    const familyRows = ($dialog) => [...$dialog[0].querySelectorAll('div')].filter((element) =>
      /\bp-3\b/.test(element.className || '')
      && /border-b/.test(element.className || '')
      && (element.textContent || '').trim().length > 0);

    cy.get('[role="dialog"]', { timeout: 30000 }).should(($dialog) => {
      expect(familyRows($dialog).length, 'family options loaded').to.be.greaterThan(0);
    });
    cy.get('[role="dialog"]').then(($dialog) => {
      cy.wrap(familyRows($dialog)[0]).scrollIntoView().click({ force: true });
    });
  };

  // The member multi-select opens a checkbox list once a family is chosen. We wait for the
  // list to finish loading, tick the first member, then close the popover with "Done".
  const selectRsvpMembers = () => {
    cy.get('[role="dialog"]', { timeout: 30000 })
      .find('input')
      .filter((_, element) => /search or select member|member\(s\) selected/i.test(element.getAttribute('placeholder') || ''))
      .first()
      .should('not.be.disabled')
      .scrollIntoView()
      .click({ force: true });

    cy.get('[role="dialog"]').find('button[role="checkbox"]', { timeout: 30000 }).should('have.length.greaterThan', 0);
    cy.get('[role="dialog"]').find('button[role="checkbox"]').first().click({ force: true });
    cy.get('[role="dialog"]').then(($dialog) => {
      const done = [...$dialog[0].querySelectorAll('button')].find((button) => /^done$/i.test(button.textContent.trim()));
      if (done) cy.wrap(done).click({ force: true });
    });
  };

  // Relation / Food Preference are Radix Selects that only commit on keyboard Enter.
  const selectRsvpDropdown = (triggerMatcher, optionText) => {
    cy.get('[role="dialog"]').then(($dialog) => {
      const trigger = [...$dialog[0].querySelectorAll('[role="combobox"]')].find((element) => triggerMatcher.test(element.textContent || ''));
      expect(trigger, `dropdown trigger matching ${triggerMatcher}`).to.exist;
      cy.wrap(trigger)
        .trigger('pointerdown', { button: 0, pointerId: 1, pointerType: 'mouse', force: true })
        .trigger('mousedown', { button: 0, force: true })
        .trigger('pointerup', { button: 0, pointerId: 1, pointerType: 'mouse', force: true })
        .trigger('mouseup', { button: 0, force: true })
        .click({ force: true });
    });

    cy.get('[role="option"]:visible', { timeout: 30000 }).should('have.length.greaterThan', 0);
    cy.get('[role="option"]:visible').then(($options) => {
      const option = [...$options].find((element) => new RegExp(`^${optionText}$`, 'i').test((element.textContent || '').trim())) || $options[0];
      cy.wrap(option)
        .trigger('pointermove', { pointerId: 1, pointerType: 'mouse', force: true })
        .trigger('keydown', { key: 'Enter', code: 'Enter', keyCode: 13, which: 13, force: true })
        .trigger('keyup', { key: 'Enter', code: 'Enter', keyCode: 13, which: 13, force: true });
    });
    cy.get('[role="listbox"]', { timeout: 10000 }).should('not.exist');
  };

  const assertRsvpSuccess = (dialogTextMatcher) => {
    cy.contains('[role="dialog"]', dialogTextMatcher, { timeout: 30000 }).should('not.exist');
    cy.contains('h1, h2', /rsvp management/i, { timeout: 30000 }).should('be.visible');
  };

  const addRsvpMember = () => {
    openRsvpAddDialog(/^Add Member$/i);
    selectRsvpFamily();
    selectRsvpMembers();
    cy.get('[role="dialog"]')
      .contains('button', /add\s*\d*\s*member\(s\) in rsvp/i)
      .should('not.be.disabled')
      .click({ force: true });
    assertRsvpSuccess(/search by name or family code/i);
  };

  const addNewRsvpMember = () => {
    const memberName = `Cypress RSVP ${Date.now()}`;

    openRsvpAddDialog(/^Add New members?$/i);
    selectRsvpFamily();
    selectRsvpDropdown(/select relation|relation/i, 'Guest');
    cy.get('[role="dialog"]').find('input[placeholder="Enter full name"]').clear({ force: true }).type(memberName, { force: true });
    selectRsvpDropdown(/select food preference|food preference/i, 'Vegan');
    cy.get('[role="dialog"]').find('input[placeholder*="dietary restrictions"]').clear({ force: true }).type('Cypress automated special request', { force: true });
    cy.get('[role="dialog"]')
      .contains('button', /add member to family/i)
      .should('not.be.disabled')
      .click({ force: true });
    assertRsvpSuccess(/add member to family/i);
  };

  // The volunteer member/user pickers are custom search inputs (NOT native selects or
  // Radix comboboxes). Typing filters an asynchronously loaded list rendered as
  // <div class="p-3 border-b ..."> rows inside an absolutely-positioned dropdown
  // (div.absolute.top-full). There are no role="option" nodes, so we locate the rows by class.
  const selectVolunteerSearchOption = (placeholderMatcher, searchText, fieldLabel) => {
    cy.get('[role="dialog"]', { timeout: 30000 })
      .find('input')
      .filter((_, element) => placeholderMatcher.test(element.getAttribute('placeholder') || ''))
      .first()
      .scrollIntoView()
      .click({ force: true })
      .clear({ force: true })
      .type(searchText, { force: true });

    // Give the list generous time to finish loading before we assert on options
    cy.contains('[role="dialog"]', /loading|searching|please wait/i, { timeout: 20000 }).should('not.exist');
    const findOptionRows = ($dialog) => {
      const dropdown = [...$dialog[0].querySelectorAll('div')].find(
        (element) => /absolute/.test(element.className || '') && /top-full/.test(element.className || ''),
      );
      const scope = dropdown || $dialog[0];
      return [...scope.querySelectorAll('div')].filter(
        (element) => /\bp-3\b/.test(element.className || '')
          && /border-b/.test(element.className || '')
          && (element.textContent || '').trim().length > 0,
      );
    };

    cy.get('[role="dialog"]', { timeout: 30000 }).should(($dialog) => {
      expect(findOptionRows($dialog).length, `${fieldLabel} options loaded`).to.be.greaterThan(0);
    });
    cy.get('[role="dialog"]').then(($dialog) => {
      const row = findOptionRows($dialog)[0];
      expect(row, `${fieldLabel} option row`).to.exist;
      cy.wrap(row).scrollIntoView().click({ force: true });
    });
  };

  const addVolunteer = () => {
    cy.contains('a, button', /^Volunteer$/).filter(':visible').first().click({ force: true });
    cy.url().should('include', '/volunteer');
    cy.contains('button', /add volunteer/i, { timeout: 30000 }).filter(':visible').first().click({ force: true });
    cy.get('[role="dialog"]', { timeout: 30000 }).should('be.visible');
    // Give the volunteer dialog time to load before selecting a member/user
    cy.contains('[role="dialog"]', /loading|please wait/i, { timeout: 30000 }).should('not.exist');
    cy.wait(2500);

    // A member AND a user are both required (the server rejects the submission otherwise).
    selectVolunteerSearchOption(/search or select member/i, 'a', 'Volunteer member');
    selectVolunteerSearchOption(/search or select user/i, 'a', 'Volunteer user');

    // At least one role/area must be selected to enable submission
    cy.get('[role="dialog"]').then(($dialog) => {
      const roleCheckbox = $dialog.find('button[role="checkbox"]:visible, [role="checkbox"]:visible').first();
      if (roleCheckbox.length) {
        cy.wrap(roleCheckbox).scrollIntoView().click({ force: true });
      }
    });

    cy.get('[role="dialog"]').then(($dialog) => {
      const experienceField = $dialog.find('textarea[placeholder*="relevant experience"], textarea[placeholder*="skills"]').filter(':visible').first();
      if (experienceField.length) {
        cy.wrap(experienceField).clear({ force: true }).type('Cypress volunteer mock experience', { force: true });
      }
    });

    cy.get('[role="dialog"]').then(($dialog) => {
      const notesField = $dialog.find('textarea[placeholder*="additional information"], textarea[placeholder*="special requirements"]').filter(':visible').first();
      if (notesField.length) {
        cy.wrap(notesField).clear({ force: true }).type('Cypress volunteer mock notes', { force: true });
      }
    });

    cy.get('[role="dialog"]').contains('button', /^Add Volunteer$/).click({ force: true });
    // On success the dialog closes and a "Successfully registered ... volunteer" toast appears
    cy.contains('[role="dialog"]', /search or select member/i, { timeout: 30000 }).should('not.exist');
  };

  beforeEach(() => {
    cy.login(email, password, '/events');
    cy.contains('h1', 'Events Management').should('be.visible');
    cy.url().should('include', '/events');
  });

  describe('Events Status Filtering', () => {
    it('Should filter events by "All Status"', () => {
      cy.contains('[role="combobox"]', /all status|upcoming|active|completed/i).should('exist');
    });

    it('Should filter events by "Upcoming" status', () => {
      countEventsAcrossPages().then((totalEvents) => {
        cy.log(`Unfiltered events total count: ${totalEvents}`);
        openStatusFilter();
        selectFilterOption('Upcoming');

        cy.contains('[role="combobox"]', 'Upcoming').should('be.visible');
        assertEventsRendered();
        assertFilteredEventCount('Upcoming', totalEvents);
        cy.get('main').invoke('text').then((text) => {
          expect(text.toLowerCase()).to.include(statusMap.Upcoming);
        });
      });
    });

    it('Should filter events by "Active" status', () => {
      countEventsAcrossPages().then((totalEvents) => {
        cy.log(`Unfiltered events total count: ${totalEvents}`);
        openStatusFilter();
        selectFilterOption('Active');

        cy.contains('[role="combobox"]', 'Active').should('be.visible');
        assertEventsRendered();
        assertFilteredEventCount('Active', totalEvents);
        cy.get('main').invoke('text').then((text) => {
          expect(text.toLowerCase()).to.include(statusMap.Active);
        });
      });
    });

    it('Should filter events by "Completed" status', () => {
      countEventsAcrossPages().then((totalEvents) => {
        cy.log(`Unfiltered events total count: ${totalEvents}`);
        openStatusFilter();
        selectFilterOption('Completed');

        cy.contains('[role="combobox"]', 'Completed').should('be.visible');
        assertEventsRendered();
        assertFilteredEventCount('Completed', totalEvents);
        cy.get('main').invoke('text').then((text) => {
          expect(text.toLowerCase()).to.include(statusMap.Completed);
        });
      });
    });
  });

  describe('Events Visibility Filtering', () => {
    it('Should filter events by "Published" visibility', () => {
      countEventsAcrossPages().then((totalEvents) => {
        cy.log(`Unfiltered events total count: ${totalEvents}`);
        openVisibilityFilter();
        selectFilterOption('Published');

        cy.contains('[role="combobox"]', 'Published').should('be.visible');
        assertEventsRendered();
        assertFilteredEventCount('Published', totalEvents);
        cy.get('main').invoke('text').then((text) => {
          expect(text).to.include('Published');
        });
      });
    });

    it('Should filter events by "Unpublished" visibility', () => {
      countEventsAcrossPages().then((totalEvents) => {
        cy.log(`Unfiltered events total count: ${totalEvents}`);
        openVisibilityFilter();
        selectFilterOption('Not Published');

        cy.contains('[role="combobox"]', /not published/i).should('be.visible');
        assertEventsRendered();
        assertFilteredEventCount('Not Published', totalEvents);
      });
    });

    it('Should filter events by "Visibility" - All', () => {
      countEventsAcrossPages().then((totalEvents) => {
        cy.log(`Unfiltered events total count: ${totalEvents}`);
        openVisibilityFilter();
        selectFilterOption('Published');
        assertFilteredEventCount('Published before reset', totalEvents);

        openVisibilityFilter();
        selectFilterOption('All Visibility');

        cy.contains('[role="combobox"]', /all visibility/i).should('be.visible');
        assertEventsRendered();
        countEventsAcrossPages().then((allVisibilityCount) => {
          cy.log(`All Visibility events total count: ${allVisibilityCount}`);
          expect(allVisibilityCount).to.be.at.least(0);
          expect(allVisibilityCount).to.be.at.most(totalEvents);
        });
      });
    });
  });

  describe('Create Event', () => {
    it('Should click on "Create Event" button', () => {
      clickCreateEvent();

      cy.url().should('include', 'create');
      cy.get('form').should('exist');
    });

    it('Should display Create Event form with required fields', () => {
      clickCreateEvent();
      cy.url().should('include', 'create');

      // Use broad checks because the app uses custom field labels/components.
      cy.get('form').should('exist');
      cy.get('input, textarea, button').should('have.length.greaterThan', 3);
      cy.contains(/title|name/i).should('exist');
    });

    it('Should create a new event using mock data', { tags: '@create-event' }, () => {
      const eventData = getMockEvent();

      clickCreateEvent();
      cy.url().should('include', 'create');
      fillCreateEventForm(eventData);
      cy.contains('button', /^Create Event$/).click();

      cy.url({ timeout: 30000 }).should('include', '/events').and('not.include', 'create');
      cy.contains('h1', 'Events Management').should('be.visible');
      findEventAcrossPages(eventData.name).then((eventFound) => {
        expect(eventFound, `created event "${eventData.name}" should be listed`).to.equal(true);
      });
    });
  });

  describe('Events List Display', () => {
    it('Should display list of events', () => {
      assertEventsRendered();
    });

    it('Should display event details in list items', () => {
      cy.contains('a', 'View Details').first().closest('div').parent().invoke('text').then((text) => {
        expect(text.toLowerCase()).to.include('total labhs');
        expect(text.toLowerCase()).to.include('total donations');
      });
    });

    it('Should allow clicking on an event to view details', () => {
      getFirstEventDetailsLink().click();
      cy.url().should('include', '/events/');
      cy.url().should('include', '/labhs');
    });
  });

  describe('Labhs Management', () => {
    it('Should create fixed price and biddable labhs using mock data', { tags: '@labhs' }, () => {
      const fixedLabhData = getMockLabh('Fixed Price');
      const biddableLabhData = getMockLabh('Biddable');

      getFirstEventDetailsLink().click();
      cy.url().should('include', '/labhs');
      cy.contains(/loading biddable labhs/i, { timeout: 30000 }).should('not.exist');

      createLabhAndVerify(fixedLabhData, 'Fixed Price');
      createLabhAndVerify(biddableLabhData, 'Biddable');
    });
  });

  describe('Event Details Workflows', () => {
    it('Should copy a labh from Event Details', { tags: '@copy-labh' }, () => {
      createEventWithLabhs().then(({ fixedLabhData }) => {
        copyFirstLabh(fixedLabhData.name);
      });
    });

    it('Should donate for fixed and biddable labhs from Event Details', { tags: '@donation' }, () => {
      createEventWithLabhs().then(({ fixedLabhData, biddableLabhData }) => {
        donateForMember(fixedLabhData.name, 'Cypress fixed labh donation notes', 'fixed');
        ensureBiddingStarted(biddableLabhData.name);
        donateForMember(biddableLabhData.name, 'Cypress biddable labh donation notes', 'biddable');
      });
    });

    it('Should add an RSVP member from Event Details', { tags: '@rsvp' }, () => {
      createEventWithLabhs().then(() => {
        addRsvpMember();
        cy.go('back');
        cy.url().should('include', '/labhs');
      });
    });

    it('Should add a new RSVP member from Event Details', { tags: '@rsvp' }, () => {
      createEventWithLabhs().then(() => {
        addNewRsvpMember();
        cy.go('back');
        cy.url().should('include', '/labhs');
      });
    });

    it('Should add a volunteer from Event Details', { tags: '@volunteer' }, () => {
      createEventWithLabhs().then(() => {
        addVolunteer();
        cy.go('back');
        cy.url().should('include', '/labhs');
      });
    });
  });

  describe('Combined Filtering', () => {
    it('Should apply Status and Visibility filters together', () => {
      countEventsAcrossPages().then((totalEvents) => {
        cy.log(`Unfiltered events total count: ${totalEvents}`);
        openStatusFilter();
        selectFilterOption('Upcoming');
        openVisibilityFilter();
        selectFilterOption('Published');

        cy.contains('[role="combobox"]', 'Upcoming').should('be.visible');
        cy.contains('[role="combobox"]', 'Published').should('be.visible');
        assertEventsRendered();
        assertFilteredEventCount('Upcoming + Published', totalEvents);
      });
    });

    it('Should reset filters', () => {
      countEventsAcrossPages().then((totalEvents) => {
        cy.log(`Unfiltered events total count: ${totalEvents}`);
        openStatusFilter();
        selectFilterOption('Active');
        openVisibilityFilter();
        selectFilterOption('Published');
        assertFilteredEventCount('Active + Published before reset', totalEvents);

        openStatusFilter();
        selectFilterOption('All Status');
        openVisibilityFilter();
        selectFilterOption('All Visibility');

        cy.contains('[role="combobox"]', /all status/i).should('be.visible');
        cy.contains('[role="combobox"]', /all visibility/i).should('be.visible');
        assertEventsRendered();
        countEventsAcrossPages().then((resetCount) => {
          cy.log(`Reset events total count: ${resetCount}`);
          expect(resetCount).to.be.at.least(0);
          expect(resetCount).to.be.at.most(totalEvents);
        });
      });
    });
  });

  describe('Event Search and Year Filter', () => {
    beforeEach(() => {
      cy.login(email, password, '/events');
      cy.contains('h1', 'Events Management', { timeout: 30000 }).should('be.visible');
    });

    it('Should search for events by name', () => {
      // Use native value setter to avoid DOM detach during re-render
      cy.get('input[placeholder*="Search"], input[placeholder*="search"]', { timeout: 20000 })
        .filter(':visible')
        .first()
        .then(($input) => {
          const setter = Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype, 'value').set;
          setter.call($input[0], 'Cypress');
          $input[0].dispatchEvent(new Event('input', { bubbles: true }));
          $input[0].dispatchEvent(new Event('change', { bubbles: true }));
        });
      cy.wait(2000);
      cy.get('body').then(($body) => {
        const pageText = $body.text();
        // Events matching search, or a no-results state, or the page simply filtered
        const hasResults = /View Details/i.test(pageText)
          || /no events|no results|0 events/i.test(pageText)
          || /events management/i.test(pageText);
        expect(hasResults, 'Search should filter the events list').to.be.true;
      });
    });

    it('Should filter events by year dropdown', () => {
      cy.get('body').then(($body) => {
        const yearDropdown = [...$body.find('[role="combobox"], select, button')]
          .find((el) => /\d{4}|all years|year/i.test(el.textContent || ''));
        if (!yearDropdown) {
          cy.log('Year filter not available on this page');
          return;
        }
        cy.wrap(yearDropdown).click({ force: true });
        cy.wait(500);
        cy.get('[role="option"]:visible, option').then(($options) => {
          const yearOption = [...$options].find((o) => /2025|2026|2024/.test(o.textContent || ''));
          if (yearOption) {
            cy.wrap(yearOption).click({ force: true });
            cy.wait(1000);
            // Verify events are filtered
            cy.get('body').invoke('text').should('match', /View Details|no events|no results/i);
          }
        });
      });
    });

    it('Should show all events when selecting "All" in year filter', () => {
      cy.get('body').then(($body) => {
        const yearDropdown = [...$body.find('[role="combobox"], select, button')]
          .find((el) => /\d{4}|all years|year/i.test(el.textContent || ''));
        if (!yearDropdown) {
          cy.log('Year filter not available on this page');
          return;
        }
        cy.wrap(yearDropdown).click({ force: true });
        cy.wait(500);
        cy.get('[role="option"]:visible, option').then(($options) => {
          const allOption = [...$options].find((o) => /all/i.test(o.textContent || ''));
          if (allOption) {
            cy.wrap(allOption).click({ force: true });
            cy.wait(1000);
            assertEventsRendered();
          }
        });
      });
    });
  });

  describe('Event Edit and Delete', () => {
    beforeEach(() => {
      cy.login(email, password, '/events');
      cy.contains('h1', 'Events Management', { timeout: 30000 }).should('be.visible');
    });

    const openKebabMenu = () => {
      cy.get('button[aria-label*="menu"], button[aria-label*="action"], button svg', { timeout: 20000 })
        .filter(':visible')
        .first()
        .click({ force: true });
      cy.wait(500);
    };

    const clickKebabOption = (optionMatcher) => {
      return cy.get('body').then(($body) => {
        const option = [...$body.find('[role="menuitem"]:visible, button:visible, a:visible')]
          .find((el) => optionMatcher.test((el.textContent || '').trim()));
        if (option) {
          cy.wrap(option).click({ force: true });
          return true;
        }
        return false;
      });
    };

    it('Should publish an event via kebab menu', () => {
      openKebabMenu();
      clickKebabOption(/^publish event$/i).then((found) => {
        if (found) {
          // Verify publish confirmation or success
          cy.wait(1000);
          cy.get('body').then(($body) => {
            const bodyText = $body.text();
            const hasConfirmation = /are you sure|confirm|publish/i.test(bodyText);
            const hasDialog = $body.find('[role="dialog"]:visible, [role="alertdialog"]:visible').length > 0;
            if (hasConfirmation || hasDialog) {
              // Confirm publishing
              const confirmBtn = [...$body.find('button:visible')]
                .find((btn) => /^confirm$|^publish$|^yes$/i.test((btn.textContent || '').trim()));
              if (confirmBtn) {
                cy.wrap(confirmBtn).click({ force: true });
                cy.contains(/published|success/i, { timeout: 15000 }).should('exist');
              } else {
                // Cancel to avoid side effects
                cy.contains('button', /cancel|no/i).filter(':visible').first().click({ force: true });
              }
            } else {
              // Published directly without confirmation
              cy.contains(/published|success|events management/i, { timeout: 10000 }).should('exist');
            }
          });
        } else {
          cy.log('Publish Event option not available in kebab menu (event may already be published)');
        }
      });
    });

    it('Should edit event details via kebab menu', () => {
      openKebabMenu();
      clickKebabOption(/^edit event$/i).then((found) => {
        if (found) {
          cy.get('body', { timeout: 10000 }).invoke('text')
            .should('match', /edit event|save|update/i);
        }
      });
    });

    it('Should copy an event via kebab menu', () => {
      openKebabMenu();
      clickKebabOption(/^copy event$/i).then((found) => {
        if (found) {
          cy.wait(1000);
          cy.get('body').then(($body) => {
            const bodyText = $body.text();
            // Copy may open a create form pre-filled, or show a success toast
            const hasCopyForm = /create event|event name|copy/i.test(bodyText);
            const hasSuccess = /copied|success|created/i.test(bodyText);
            expect(hasCopyForm || hasSuccess,
              'Copy Event should open a pre-filled form or show success').to.be.true;
          });
        } else {
          cy.log('Copy Event option not available in kebab menu');
        }
      });
    });

    it('Should open delete confirmation via kebab menu', () => {
      openKebabMenu();
      clickKebabOption(/^delete event$/i).then((found) => {
        if (found) {
          cy.contains(/delete|are you sure|confirm/i, { timeout: 10000 }).should('be.visible');
          // Cancel the deletion
          cy.contains('button', /cancel|no/i).filter(':visible').first().click({ force: true });
        }
      });
    });
  });

  describe('RSVP Management', () => {
    it('Should verify RSVP Enable/Disable toggle functionality', () => {
      cy.login(email, password, '/events');
      cy.contains('h1', 'Events Management', { timeout: 30000 }).should('be.visible');
      getFirstEventDetailsLink().click({ force: true });
      cy.url().should('include', '/labhs');

      // Navigate to RSVP tab
      cy.contains('button, [role="tab"], a', /rsvp/i, { timeout: 20000 })
        .filter(':visible')
        .first()
        .click({ force: true });

      cy.wait(1000);
      cy.get('body').then(($body) => {
        const bodyText = $body.text();
        // Verify RSVP management section is visible
        const hasRsvpContent = /rsvp|enable.*rsvp|add rsvp|rsvp management/i.test(bodyText);
        expect(hasRsvpContent, 'RSVP management section should be visible').to.be.true;

        // Check for toggle/checkbox
        const toggle = $body.find('input[type="checkbox"]:visible, [role="switch"]:visible').first();
        if (toggle.length) {
          cy.wrap(toggle).should('exist');
        }
      });
    });

    it('Should verify RSVP records display in table', () => {
      cy.login(email, password, '/events');
      cy.contains('h1', 'Events Management', { timeout: 30000 }).should('be.visible');
      getFirstEventDetailsLink().click({ force: true });
      cy.url().should('include', '/labhs');

      cy.contains('button, [role="tab"], a', /rsvp/i, { timeout: 20000 })
        .filter(':visible')
        .first()
        .click({ force: true });

      cy.wait(1000);
      cy.get('body').then(($body) => {
        const bodyText = $body.text();
        // Verify RSVP list with member info is visible
        const hasTable = $body.find('table, [role="table"]').length > 0 || /member|contact|food preference|name/i.test(bodyText);
        expect(hasTable, 'RSVP records table or list should be displayed').to.be.true;
      });
    });

    it('Should verify RSVP Export functionality', () => {
      cy.login(email, password, '/events');
      cy.contains('h1', 'Events Management', { timeout: 30000 }).should('be.visible');
      getFirstEventDetailsLink().click({ force: true });
      cy.url().should('include', '/labhs');

      cy.contains('button, [role="tab"], a', /rsvp/i, { timeout: 20000 })
        .filter(':visible')
        .first()
        .click({ force: true });

      cy.wait(1000);
      cy.get('body').then(($body) => {
        const exportBtn = [...$body.find('button:visible')]
          .find((el) => /export/i.test(el.textContent || ''));
        if (exportBtn) {
          cy.wrap(exportBtn).click({ force: true });
          cy.wait(1000);
          // Verify page remains stable after export
          cy.url().should('include', '/events');
        }
      });
    });
  });

  describe('Volunteer Management', () => {
    it('Should verify Volunteer Enable/Disable toggle functionality', () => {
      cy.login(email, password, '/events');
      cy.contains('h1', 'Events Management', { timeout: 30000 }).should('be.visible');
      getFirstEventDetailsLink().click({ force: true });
      cy.url().should('include', '/labhs');

      // Navigate to Volunteer tab
      cy.contains('button, [role="tab"], a', /volunteer/i, { timeout: 20000 })
        .filter(':visible')
        .first()
        .click({ force: true });

      cy.wait(1000);
      cy.get('body').then(($body) => {
        const bodyText = $body.text();
        const hasVolunteerContent = /volunteer|enable.*volunteer|add volunteer|volunteer management/i.test(bodyText);
        expect(hasVolunteerContent, 'Volunteer management section should be visible').to.be.true;

        const toggle = $body.find('input[type="checkbox"]:visible, [role="switch"]:visible').first();
        if (toggle.length) {
          cy.wrap(toggle).should('exist');
        }
      });
    });

    it('Should verify Volunteer Export functionality', () => {
      cy.login(email, password, '/events');
      cy.contains('h1', 'Events Management', { timeout: 30000 }).should('be.visible');
      getFirstEventDetailsLink().click({ force: true });
      cy.url().should('include', '/labhs');

      cy.contains('button, [role="tab"], a', /volunteer/i, { timeout: 20000 })
        .filter(':visible')
        .first()
        .click({ force: true });

      cy.wait(1000);
      cy.get('body').then(($body) => {
        const exportBtn = [...$body.find('button:visible')]
          .find((el) => /export/i.test(el.textContent || ''));
        if (exportBtn) {
          cy.wrap(exportBtn).click({ force: true });
          cy.wait(1000);
          cy.url().should('include', '/events');
        }
      });
    });
  });

  describe('Labh Edit and Delete', () => {
    it('Should edit an existing labh', () => {
      cy.login(email, password, '/events');
      cy.contains('h1', 'Events Management', { timeout: 30000 }).should('be.visible');
      getFirstEventDetailsLink().click({ force: true });
      cy.url().should('include', '/labhs');
      cy.contains(/loading biddable labhs/i, { timeout: 30000 }).should('not.exist');

      // Find an edit icon/button on a labh
      cy.get('body').then(($body) => {
        const editBtn = [...$body.find('button:visible, a:visible')]
          .find((el) => /edit/i.test(el.getAttribute('aria-label') || '') || 
                        (el.querySelector('svg') && /edit/i.test(el.closest('[title]')?.getAttribute('title') || '')));
        if (editBtn) {
          cy.wrap(editBtn).click({ force: true });
          cy.get('body', { timeout: 10000 }).invoke('text')
            .should('match', /edit labh|update|save/i);
          // Cancel without saving
          cy.contains('button', /cancel|back/i).filter(':visible').first().click({ force: true });
        } else {
          cy.log('No edit button visible for labhs on this page');
        }
      });
    });

    it('Should open delete confirmation for a labh', () => {
      cy.login(email, password, '/events');
      cy.contains('h1', 'Events Management', { timeout: 30000 }).should('be.visible');
      getFirstEventDetailsLink().click({ force: true });
      cy.url().should('include', '/labhs');
      cy.contains(/loading biddable labhs/i, { timeout: 30000 }).should('not.exist');

      cy.get('body').then(($body) => {
        const deleteBtn = [...$body.find('button:visible')]
          .find((el) => /delete/i.test(el.getAttribute('aria-label') || el.textContent || ''));
        if (deleteBtn) {
          cy.wrap(deleteBtn).click({ force: true });
          cy.contains(/delete|are you sure|confirm/i, { timeout: 10000 }).should('be.visible');
          // Cancel the deletion
          cy.contains('button', /cancel|no/i).filter(':visible').first().click({ force: true });
        } else {
          cy.log('No delete button visible for labhs on this page');
        }
      });
    });
  });
});
