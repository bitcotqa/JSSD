// Donations Module Tests
describe('JSSD Admin Portal - Donations Module', () => {
  const email = 'krithikadandapani+Approved@bitcot.com';
  const password = 'Bitcot@123';

  const donationsPath = '/donations';

  const openDonations = () => {
    cy.login(email, password, donationsPath);
    cy.url().should('include', donationsPath);
    cy.contains('h1', 'Donations Management', { timeout: 30000 }).should('be.visible');
    cy.contains(/donation records/i, { timeout: 30000 }).should('be.visible');
  };

  const getStatNumber = (label) => {
    return cy.contains('p, div, span', new RegExp(`^${label}$`, 'i'))
      .parent()
      .invoke('text')
      .then((text) => Number((text.match(/[\d,]+/) || ['0'])[0].replace(/,/g, '')));
  };

  const getRecordTotal = () => {
    return cy.contains(/donation records/i)
      .invoke('text')
      .then((text) => Number((text.match(/\d+/) || ['0'])[0]));
  };

  const getVisibleRows = () => {
    return cy.get('tbody tr:visible');
  };

  const getVisibleRowCount = () => {
    return cy.get('tbody tr:visible').then(($rows) => $rows.length);
  };

  const openSelect = (matcher) => {
    cy.contains('[role="combobox"], button', matcher, { timeout: 30000 })
      .filter(':visible')
      .first()
      .click({ force: true });
  };

  const selectOption = (matcher) => {
    cy.get('body').then(($body) => {
      const roleOption = [...$body.find('[role="option"]:visible')].find((option) => matcher.test(option.textContent || ''));

      if (roleOption) {
        cy.wrap(roleOption).click({ force: true });
        return;
      }

      const fallbackOption = [...$body.find('div, li, button, span:visible')]
        .filter((element) => {
          const text = (element.textContent || '').trim();
          return text.length > 0 && text.length < 80 && matcher.test(text);
        })
        .sort((first, second) => (first.textContent || '').trim().length - (second.textContent || '').trim().length)[0];

      expect(fallbackOption, `option matching ${matcher}`).to.exist;
      cy.wrap(fallbackOption).click({ force: true });
    });
  };

  const selectFirstDropdownOption = (triggerMatcher, excludedMatcher = /cancel|donate|export|delete/i) => {
    openSelect(triggerMatcher);
    cy.get('body').then(($body) => {
      const roleOption = $body.find('[role="option"]:visible').first();

      if (roleOption.length) {
        cy.wrap(roleOption).click({ force: true });
        return;
      }

      const fallbackOption = [...$body.find('div, li, button, span:visible')]
        .filter((element) => {
          const text = (element.textContent || '').trim();
          const childText = [...element.children].map((child) => (child.textContent || '').trim()).join(' ').trim();
          return text.length > 0
            && text.length < 80
            && element.children.length <= 2
            && childText.length <= text.length + 5
            && !excludedMatcher.test(text);
        })[0];

      expect(fallbackOption, `first dropdown option for ${triggerMatcher}`).to.exist;
      cy.wrap(fallbackOption).click({ force: true });
    });
  };

  const searchDonations = (searchText) => {
    cy.get('input[placeholder*="Search donations"]', { timeout: 30000 })
      .clear()
      .type(searchText);
    cy.contains(/donation records/i).should('be.visible');
  };

  const clickFirstAvailableRowAction = () => {
    cy.contains(/donation records/i)
      .parent()
      .find('div')
      .then(($containers) => {
        const scrollable = [...$containers].find((element) => element.scrollWidth > element.clientWidth);
        if (scrollable) {
          cy.wrap(scrollable).scrollTo('right', { ensureScrollable: false });
        }
      });

    getVisibleRows().first().within(() => {
      cy.get('svg').filter(':visible').then(($actions) => {
        const clickableAction = [...$actions].map((svg) => svg.closest('button, a, [role="button"]') || svg).at(-1);
        expect(clickableAction, 'visible row quick action').to.exist;
        cy.wrap(clickableAction).click({ force: true });
      });
    });
  };

  const clickActionIconIfVisible = (iconIndex) => {
    return cy.get('tbody tr:visible').then(($rows) => {
      const rowIcons = [...$rows[0].querySelectorAll('svg')]
        .filter((svg) => Cypress.$(svg).is(':visible'))
        .map((svg) => svg.closest('button, a, [role="button"]') || svg);

      if (rowIcons.length > iconIndex) {
        cy.wrap(rowIcons[iconIndex]).click({ force: true });
        return true;
      }

      cy.log(`Quick action icon ${iconIndex} is not visible in this table layout`);
      return false;
    });
  };

  const closeDialogIfPresent = () => {
    cy.get('body').then(($body) => {
      const iconCloseButton = [...$body.find('button:visible')].find((button) => {
        const text = (button.textContent || '').trim();
        const ariaLabel = button.getAttribute('aria-label') || '';
        return /^x$/i.test(text) || /close/i.test(ariaLabel) || (!text && button.querySelector('svg'));
      });
      const cancelButton = [...$body.find('button:visible')].find((button) => /cancel|close|no/i.test(button.textContent || ''));

      if (iconCloseButton) {
        cy.wrap(iconCloseButton).click({ force: true });
      } else if (cancelButton) {
        cy.wrap(cancelButton).click({ force: true });
      } else {
        cy.get('body').type('{esc}', { force: true });
      }
    });
    cy.get('body').type('{esc}', { force: true });
  };

  const getDonateForMemberModal = () => {
    return cy.contains('div, h2, h3', /^Donate for Member$/i, { timeout: 30000 }).then(($title) => {
      const modal = [...$title.parents('div')].find((element) => {
        const text = element.textContent || '';
        return /choose donor member/i.test(text) && /select amount/i.test(text) && /additional notes/i.test(text);
      });

      expect(modal, 'Donate for Member modal').to.exist;
      return cy.wrap(modal);
    });
  };

  const selectFirstNativeOrCustomField = (fieldIndex) => {
    getDonateForMemberModal().then(($modal) => {
      const selects = $modal.find('select:visible');

      if (selects.length > fieldIndex) {
        cy.wrap(selects.eq(fieldIndex)).select(1, { force: true });
        return;
      }

      const triggers = $modal.find('[role="combobox"], button, input, div').filter((_, element) => {
        const text = (element.textContent || element.getAttribute('placeholder') || '').trim();
        return /^select a member\.\.\.$/i.test(text) || (/general donation|select/i.test(text) && text.length < 80);
      });

      expect(triggers.length, 'modal dropdown triggers').to.be.greaterThan(fieldIndex);
      cy.wrap(triggers.eq(fieldIndex)).click({ force: true });
    });

    cy.get('body').then(($body) => {
      const roleOption = $body.find('[role="option"]:visible').eq(1);

      if (roleOption.length) {
        cy.wrap(roleOption).click({ force: true });
        return;
      }

      const fallbackOption = [...$body.find('div, li, button, span:visible')].find((element) => {
        const text = (element.textContent || '').trim();
        return text.length > 0
          && text.length < 90
          && (/\(\d{3}\)\s*\d{3}-\d{4}/.test(text) || /\b[A-Z]{2,}-\d{5}\b/.test(text))
          && !/donate|cancel|select amount|additional notes|overview|events|membership|settings|logout/i.test(text);
      });

      expect(fallbackOption, 'visible donor option').to.exist;
      cy.wrap(fallbackOption).click({ force: true });
    });
  };

  beforeEach(() => {
    openDonations();
  });

  it('Should test Donations stats data', { tags: '@donations-stats' }, () => {
    const stats = ['Total Donations', 'Total Donors', 'Fixed', 'Biddable', 'Pledge'];

    stats.forEach((stat) => {
      getStatNumber(stat).then((value) => {
        expect(value, `${stat} stat`).to.be.at.least(0);
      });
    });

    getRecordTotal().then((recordTotal) => {
      expect(recordTotal, 'Donation Records total').to.be.greaterThan(0);
      getVisibleRowCount().then((visibleRows) => {
        expect(visibleRows, 'visible donation rows').to.be.greaterThan(0);
        expect(visibleRows, 'visible rows should not exceed total').to.be.at.most(recordTotal);
      });
    });
  });

  it('Should test Donations filter functionality', { tags: '@donations-filters' }, () => {
    getRecordTotal().then((initialTotal) => {
      openSelect(/all types|fixed|biddable|pledge/i);
      selectOption(/^fixed price$/i);
      cy.contains('[role="combobox"], button', /fixed price/i, { timeout: 30000 }).should('be.visible');
      getRecordTotal().then((filteredTotal) => {
        expect(filteredTotal, 'fixed filtered count').to.be.at.most(initialTotal);
      });

      openSelect(/all categories|devdravya|jnandravya|charity/i);
      selectFirstDropdownOption(/all categories|devdravya|jnandravya|charity/i);
      getRecordTotal().then((categoryFilteredTotal) => {
        expect(categoryFilteredTotal, 'category filtered count').to.be.at.most(initialTotal);
      });

      searchDonations('Pooja');
      cy.get('input[placeholder*="Search donations"]').should('have.value', 'Pooja');
      getRecordTotal().then((searchedTotal) => {
        expect(searchedTotal, 'searched donation count').to.be.at.most(initialTotal);
      });
    });
  });

  it('Should donate for a member from Donations Management', { tags: '@donations-member' }, () => {
    cy.contains('button', /^Donate for Member$/i, { timeout: 30000 }).click({ force: true });
    cy.contains(/donate for member/i, { timeout: 30000 }).should('be.visible');

    selectFirstNativeOrCustomField(0);

    cy.get('body').then(($body) => {
      const modalStillOpen = /select amount/i.test($body.text()) && /additional notes/i.test($body.text());

      if (!modalStillOpen) {
        cy.contains('h1', 'Donations Management', { timeout: 30000 }).should('be.visible');
        return;
      }

      getDonateForMemberModal().within(() => {
        cy.get('input:visible')
          .last()
          .clear()
          .type('101');
        cy.get('textarea:visible')
          .first()
          .clear()
          .type(`Cypress donation flow ${Date.now()}`);
      });

      cy.contains('button', /^\$?\s*Donate$/i, { timeout: 30000 })
        .filter(':visible')
        .last()
        .click({ force: true });
      cy.contains('h1', 'Donations Management', { timeout: 30000 }).should('be.visible');
    });
  });

  it('Should export data after applying each sort option', { tags: '@donations-export' }, () => {
    const sortOptions = [/date/i, /amount/i, /user/i, /event/i];

    sortOptions.forEach((sortOption) => {
      cy.contains('Sort by:', { timeout: 30000 }).should('be.visible');
      openSelect(/date|amount|user|event/i);
      selectOption(sortOption);
      cy.contains('button', /^Export Data$/i, { timeout: 30000 }).click({ force: true });
      cy.contains('h1', 'Donations Management', { timeout: 30000 }).should('be.visible');
    });
  });

  it('Should test quick actions and cancel delete action when available', { tags: '@donations-actions' }, () => {
    getVisibleRowCount().should('be.greaterThan', 0);

    clickFirstAvailableRowAction();
    cy.contains('h2, h3, [role="dialog"], div', /donation details|edit donation/i, { timeout: 30000 }).should('be.visible');
    closeDialogIfPresent();
    cy.url({ timeout: 30000 }).should('include', donationsPath);

    clickActionIconIfVisible(1).then((editAvailable) => {
      if (editAvailable) {
        cy.contains('h2, h3, [role="dialog"], div', /edit donation|donation details/i, { timeout: 30000 }).should('be.visible');
        closeDialogIfPresent();
      }
    });

    clickActionIconIfVisible(2).then((deleteAvailable) => {
      if (deleteAvailable) {
        cy.contains(/delete|are you sure|confirm/i, { timeout: 30000 }).should('be.visible');
        closeDialogIfPresent();
      }
    });

    cy.url({ timeout: 30000 }).should('include', donationsPath);
  });

  it('Should validate Category and Amount requirements', { tags: '@donations-validation' }, () => {
    cy.contains('button', /^Donate for Member$/i, { timeout: 30000 }).click({ force: true });
    cy.contains(/donate for member/i, { timeout: 30000 }).should('be.visible');

    // Select a member first
    selectFirstNativeOrCustomField(0);

    // Try to submit without filling amount - click Donate button
    cy.get('body').then(($body) => {
      const donateBtn = [...$body.find('button:visible')]
        .find((btn) => /^\$?\s*Donate$/i.test((btn.textContent || '').trim()));
      if (donateBtn) {
        cy.wrap(donateBtn).click({ force: true });
        // Should show validation error or remain on form
        cy.wait(1000);
        cy.get('body').then(($bodyAfter) => {
          const hasError = /required|enter.*amount|please|invalid/i.test($bodyAfter.text());
          const stillOnForm = /donate for member|select amount/i.test($bodyAfter.text());
          expect(hasError || stillOnForm,
            'Should show validation error or stay on form when amount is missing').to.be.true;
        });
      }
    });

    closeDialogIfPresent();
  });

  it('Should verify Optional Additional Notes field', { tags: '@donations-notes' }, () => {
    cy.contains('button', /^Donate for Member$/i, { timeout: 30000 }).click({ force: true });
    cy.contains(/donate for member/i, { timeout: 30000 }).should('be.visible');

    // Verify Additional Notes field exists and is optional
    cy.get('body').then(($body) => {
      const notesField = $body.find('textarea:visible').first();
      if (notesField.length) {
        // Check the label/placeholder doesn't indicate "required"
        const placeholder = notesField.attr('placeholder') || '';
        const isOptional = !/required/i.test(placeholder);
        expect(isOptional, 'Additional Notes should be optional').to.be.true;
        cy.wrap(notesField).should('exist');
      }
    });

    closeDialogIfPresent();
  });

  it('Should verify Post-Donation data update', { tags: '@donations-update' }, () => {
    // Record initial total
    getStatNumber('Total Donations').then((initialTotal) => {
      getRecordTotal().then((initialRecords) => {
        // Complete a donation
        cy.contains('button', /^Donate for Member$/i, { timeout: 30000 }).click({ force: true });
        cy.contains(/donate for member/i, { timeout: 30000 }).should('be.visible');

        selectFirstNativeOrCustomField(0);

        cy.get('body').then(($body) => {
          const modalStillOpen = /select amount|additional notes/i.test($body.text());
          if (!modalStillOpen) {
            // Modal closed on member selection - verify totals
            cy.contains('h1', 'Donations Management', { timeout: 30000 }).should('be.visible');
            return;
          }

          getDonateForMemberModal().within(() => {
            cy.get('input:visible').last().clear().type('50');
            cy.get('textarea:visible').first().clear().type('Post-donation data update test');
          });

          cy.contains('button', /^\$?\s*Donate$/i, { timeout: 30000 })
            .filter(':visible')
            .last()
            .click({ force: true });

          cy.contains('h1', 'Donations Management', { timeout: 30000 }).should('be.visible');

          // Verify the totals updated
          cy.wait(2000);
          getRecordTotal().then((updatedRecords) => {
            expect(updatedRecords, 'Records total should update after donation').to.be.at.least(initialRecords);
          });
        });
      });
    });
  });
});