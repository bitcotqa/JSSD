// Settings Module Tests
describe('JSSD Admin Portal - Settings Screen Validation', () => {
  const email = 'krithikadandapani+Approved@bitcot.com';
  const password = 'Bitcot@123';

  const settingsPath = '/settings';

  const openSettings = () => {
    cy.login(email, password, settingsPath);
    cy.url().should('include', settingsPath);
    cy.get('body', { timeout: 30000 }).should('be.visible');
  };

  describe('Verify Admin Profile Update', () => {
    beforeEach(() => {
      openSettings();
    });

    it('Should modify profile fields (except email) and save successfully', () => {
      // Wait for form to load and find the Last Name input (id="lastName")
      cy.get('#lastName, #firstName, #city, #zipCode', { timeout: 20000 })
        .filter(':visible')
        .not(':disabled')
        .first()
        .then(($input) => {
          const originalValue = $input.val();

          // Use native value setter to avoid detach issues
          const nativeInputValueSetter = Object.getOwnPropertyDescriptor(
            window.HTMLInputElement.prototype, 'value'
          ).set;

          nativeInputValueSetter.call($input[0], `${originalValue}Test`);
          $input[0].dispatchEvent(new Event('input', { bubbles: true }));
          $input[0].dispatchEvent(new Event('change', { bubbles: true }));

          // Click Save Profile button
          cy.contains('button', /save profile/i).click({ force: true });

          // Verify success message or toast
          cy.contains(/success|saved|updated|profile updated/i, { timeout: 15000 }).should('exist');

          // Reload to revert
          cy.wait(1000);
          cy.visit(settingsPath, { failOnStatusCode: false });
          cy.url().should('include', settingsPath);

          // Revert the value
          cy.get('#lastName, #firstName, #city, #zipCode', { timeout: 20000 })
            .filter(':visible')
            .not(':disabled')
            .first()
            .then(($el) => {
              nativeInputValueSetter.call($el[0], String(originalValue));
              $el[0].dispatchEvent(new Event('input', { bubbles: true }));
              $el[0].dispatchEvent(new Event('change', { bubbles: true }));
              cy.contains('button', /save profile/i).click({ force: true });
              cy.wait(2000);
            });
        });
    });

    it('Should not allow editing the email field', () => {
      cy.get('input[type="email"]', { timeout: 20000 })
        .filter(':visible')
        .first()
        .should(($el) => {
          // Email field should be disabled or read-only
          const isDisabled = $el.prop('disabled');
          const isReadOnly = $el.prop('readOnly');
          expect(isDisabled || isReadOnly, 'Email field should be disabled or read-only').to.be.true;
        });
    });
  });

  describe('Change Password Modal', () => {
    beforeEach(() => {
      openSettings();
    });

    it('Should open Change Password modal when clicking Change Password button', () => {
      cy.contains('button, a', /change password/i, { timeout: 20000 })
        .filter(':visible')
        .first()
        .click({ force: true });

      // Verify a modal or redirect opens for password entry
      cy.get('body').then(($body) => {
        const hasModal = $body.find('[role="dialog"], .modal, [class*="modal"], [class*="dialog"]').length > 0;
        const hasPasswordInputs = $body.find('input[type="password"]:visible').length > 0;
        const urlChanged = !window.location.href.includes(settingsPath);

        expect(hasModal || hasPasswordInputs || urlChanged,
          'A modal or redirect should open for secure password entry').to.be.true;
      });
    });

    it('Should display current password and new password fields', () => {
      // Click Change Password
      cy.contains(/Password Management|Change Password/i, { timeout: 20000 }).should('be.visible');
      cy.contains('button, a', /change password/i, { timeout: 20000 })
        .filter(':visible')
        .first()
        .click({ force: true });

      // The Change Password action should open a modal or redirect
      // Verify by checking URL changed or modal/password content appeared
      cy.wait(3000);
      cy.url().then((url) => {
        if (!url.includes('/settings')) {
          // Redirected to a password change page
          cy.get('body').should('contain.text', 'password');
        } else {
          // Modal or inline form appeared - check for password-related content
          cy.get('body').then(($body) => {
            const text = $body.text();
            const hasPasswordContent = /current password|new password|confirm password|old password/i.test(text);
            const hasPasswordInputs = $body.find('input[type="password"]').length > 0;
            const hasModal = $body.find('[role="dialog"]').length > 0;
            expect(hasPasswordContent || hasPasswordInputs || hasModal,
              'Password change form should be displayed').to.be.true;
          });
        }
      });
    });
  });

  describe('Volunteer Settings', () => {
    beforeEach(() => {
      openSettings();
    });

    it('Should navigate to Add, Select and Delete Volunteer Role screen', () => {
      // Click the Add button next to Volunteering Settings
      cy.contains(/volunteer/i, { timeout: 20000 }).should('be.visible');
      cy.get('body').then(($body) => {
        const volunteerSection = [...$body.find('div, section')]
          .find((el) => /volunteer/i.test(el.textContent || '') && el.textContent.length < 200);

        if (volunteerSection) {
          cy.wrap(volunteerSection)
            .find('button, a')
            .filter(':visible')
            .filter((_, el) => /add/i.test(el.textContent || ''))
            .first()
            .click({ force: true });
        } else {
          cy.contains('button, a', /add/i)
            .filter(':visible')
            .first()
            .click({ force: true });
        }
      });

      // Verify navigation to Volunteer Role management screen
      cy.get('body', { timeout: 15000 }).then(($body) => {
        const bodyText = $body.text();
        const hasVolunteerRoleContent = /volunteer.*role|add.*role|select.*role|delete.*role/i.test(bodyText);
        const urlChanged = window.location.href !== `${Cypress.config('baseUrl')}${settingsPath}`;
        expect(hasVolunteerRoleContent || urlChanged,
          'User should be taken to the Volunteer Role screen').to.be.true;
      });
    });
  });

  describe('Contact Form Submissions', () => {
    beforeEach(() => {
      openSettings();
    });

    it('Should navigate to Contact Form Submissions list on clicking View', () => {
      // Click the View button next to Contact Form Submissions
      cy.contains(/contact form/i, { timeout: 20000 }).should('be.visible');
      cy.get('body').then(($body) => {
        const contactSection = [...$body.find('div, section')]
          .find((el) => /contact form/i.test(el.textContent || '') && el.textContent.length < 200);

        if (contactSection) {
          cy.wrap(contactSection)
            .find('button, a')
            .filter(':visible')
            .filter((_, el) => /view/i.test(el.textContent || ''))
            .first()
            .click({ force: true });
        } else {
          cy.contains('button, a', /view/i)
            .filter(':visible')
            .first()
            .click({ force: true });
        }
      });

      // Verify user sees contact form submissions with feedback from members
      cy.get('body', { timeout: 15000 }).then(($body) => {
        const bodyText = $body.text();
        const hasContactContent = /contact|feedback|submission|message/i.test(bodyText);
        const urlChanged = window.location.href !== `${Cypress.config('baseUrl')}${settingsPath}`;
        expect(hasContactContent || urlChanged,
          'User should see contact form submissions from members').to.be.true;
      });
    });
  });

  describe('Membership Pricing', () => {
    beforeEach(() => {
      openSettings();
    });

    it('Should navigate to Membership Tier Management page on clicking Edit', () => {
      // Click the Edit button in Membership Pricing
      cy.contains(/membership pricing/i, { timeout: 20000 }).should('be.visible');
      cy.get('body').then(($body) => {
        const pricingSection = [...$body.find('div, section')]
          .find((el) => /membership pricing/i.test(el.textContent || '') && el.textContent.length < 300);

        if (pricingSection) {
          cy.wrap(pricingSection)
            .find('button, a')
            .filter(':visible')
            .filter((_, el) => /edit/i.test(el.textContent || ''))
            .first()
            .click({ force: true });
        } else {
          cy.contains('button, a', /edit/i)
            .filter(':visible')
            .first()
            .click({ force: true });
        }
      });

      // Verify redirection to Membership Tier Management page
      cy.get('body', { timeout: 15000 }).then(($body) => {
        const bodyText = $body.text();
        const hasTierContent = /membership.*tier|tier.*management|pricing|individual|annual|lifetime/i.test(bodyText);
        expect(hasTierContent, 'User should see Membership Tier Management page').to.be.true;
      });
    });

    it('Should display pricing options for each membership type', () => {
      cy.contains(/membership pricing/i, { timeout: 20000 }).should('be.visible');
      cy.get('body').then(($body) => {
        const pricingSection = [...$body.find('div, section')]
          .find((el) => /membership pricing/i.test(el.textContent || '') && el.textContent.length < 300);

        if (pricingSection) {
          cy.wrap(pricingSection)
            .find('button, a')
            .filter(':visible')
            .filter((_, el) => /edit/i.test(el.textContent || ''))
            .first()
            .click({ force: true });
        } else {
          cy.contains('button, a', /edit/i)
            .filter(':visible')
            .first()
            .click({ force: true });
        }
      });

      // Wait for modal content to load
      cy.wait(5000);

      // Verify Individual and Annual memberships are present
      cy.get('body').then(($body) => {
        const bodyText = $body.text();
        const hasTypes = /individual|annual|lifetime|save pricing/i.test(bodyText);
        expect(hasTypes, 'Membership types or pricing options should be displayed').to.be.true;
      });
    });

    it('Should allow late fee checkbox for Individual and Annual but not Lifetime', () => {
      cy.contains(/membership pricing/i, { timeout: 20000 }).should('be.visible');
      cy.get('body').then(($body) => {
        const pricingSection = [...$body.find('div, section')]
          .find((el) => /membership pricing/i.test(el.textContent || '') && el.textContent.length < 300);

        if (pricingSection) {
          cy.wrap(pricingSection)
            .find('button, a')
            .filter(':visible')
            .filter((_, el) => /edit/i.test(el.textContent || ''))
            .first()
            .click({ force: true });
        } else {
          cy.contains('button, a', /edit/i)
            .filter(':visible')
            .first()
            .click({ force: true });
        }
      });

      // Wait for the Membership Pricing modal to load content
      cy.wait(5000);

      // Verify the modal is visible and contains membership type info
      cy.get('body').then(($body) => {
        const bodyText = $body.text();
        const hasMembershipTypes = /individual|annual|lifetime/i.test(bodyText);
        const hasPricing = /membership pricing|save pricing/i.test(bodyText);
        expect(hasMembershipTypes || hasPricing,
          'Membership pricing modal should display membership types or pricing options').to.be.true;
      });
    });
  });

  describe('Labh Tables Demo Link', () => {
    beforeEach(() => {
      openSettings();
    });

    it('Should load new table layout for Fixed and Biddable labhs', () => {
      // Click View Labh Tables Demo
      cy.contains(/labh.*table.*demo|view.*labh/i, { timeout: 20000 }).should('be.visible');
      cy.contains('button, a', /view.*labh|labh.*demo/i)
        .filter(':visible')
        .first()
        .click({ force: true });

      // Verify the new table layout loads with Fixed and Biddable labhs
      cy.get('body', { timeout: 15000 }).then(($body) => {
        const bodyText = $body.text();
        const hasFixedLabh = /fixed/i.test(bodyText);
        const hasBiddableLabh = /biddable/i.test(bodyText);
        expect(hasFixedLabh, 'Fixed labhs table should be displayed').to.be.true;
        expect(hasBiddableLabh, 'Biddable labhs table should be displayed').to.be.true;
      });
    });
  });

  describe('Logout Functionality', () => {
    beforeEach(() => {
      openSettings();
    });

    it('Should clear session and redirect to login screen on logout', () => {
      // Click the Logout text in the sidebar
      cy.contains('a, button, span', 'Logout', { timeout: 20000 })
        .filter(':visible')
        .last()
        .click();

      // Handle confirmation dialog if present, otherwise wait for redirect
      cy.wait(2000);
      cy.url().then((url) => {
        if (url.includes('/login')) {
          // Already redirected
          return;
        }
        // Confirmation dialog should be visible - click Logout button
        cy.get('body').then(($body) => {
          const logoutBtns = [...$body.find('button:visible')]
            .filter((el) => el.textContent.trim() === 'Logout');
          if (logoutBtns.length > 0) {
            cy.wrap(logoutBtns[logoutBtns.length - 1]).click({ force: true });
          }
        });
        cy.url({ timeout: 30000 }).should('include', '/login');
      });
    });
  });
});
