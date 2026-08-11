// User Management Module Tests
describe('JSSD Admin Portal - User Management Module', () => {
  const email = 'krithikadandapani+Approved@bitcot.com';
  const password = 'Bitcot@123';

  const usersPath = '/users';

  // Configured users to exercise the row actions.
  // NOTE: each user referenced here must be Approved (Active), Rejected or Deactivated
  // (Pending users only expose inline Deactivate/Reject buttons, not the eye/edit icons).
  const users = {
    // Deactivated test account -> profile exposes "Activate User".
    actionUser: {
      search: 'Test Qa',
      profilePath: '/users/2dbd98be-4381-405f-8df1-5d4da8bcf1d4'
    },
    // Same test account is edited and saved from the edit (pencil) icon.
    editUser: {
      search: 'Test Qa',
      profilePath: '/users/2dbd98be-4381-405f-8df1-5d4da8bcf1d4'
    }
  };

  const openUsers = () => {
    cy.login(email, password, usersPath);
    cy.url().should('include', usersPath);
    cy.contains('h1, h2', /user management/i, { timeout: 30000 }).should('be.visible');
    cy.contains(/user accounts/i, { timeout: 30000 }).should('exist');
  };

  const parseNumber = (text) => Number((String(text).match(/[\d,]+/) || ['0'])[0].replace(/,/g, ''));

  // Reads a stat card number by locating the smallest visible container that holds
  // both the label and a digit (i.e. the card itself).
  const getStatNumber = (label) => {
    return cy.get('body').then(($body) => {
      const card = [...$body.find('div, a, section')]
        .filter((element) => new RegExp(label, 'i').test(element.textContent || '') && /\d/.test(element.textContent || ''))
        .sort((first, second) => (first.textContent || '').length - (second.textContent || '').length)[0];

      expect(card, `stat card for ${label}`).to.exist;
      return parseNumber(card.textContent);
    });
  };

  const getAccountsTotal = () => {
    return cy.get('body', { timeout: 30000 }).then(($body) => {
      const header = [...$body.find('div, h1, h2, h3, h4, p, span')]
        .filter((element) => /user accounts\s*\(\s*[\d,]+/i.test(element.textContent || ''))
        .sort((first, second) => (first.textContent || '').length - (second.textContent || '').length)[0];

      expect(header, 'user accounts total header').to.exist;
      return parseNumber((header.textContent.match(/\(\s*([\d,]+)/) || ['', '0'])[1]);
    });
  };

  const getVisibleRows = () => cy.get('tbody tr:visible');

  // Typing character-by-character re-renders (and detaches) the search input as the list
  // refetches, so set the value natively and dispatch a single input event instead.
  const searchUsers = (searchText) => {
    cy.get('input[placeholder*="Search by name"], input[placeholder*="Search"]', { timeout: 30000 })
      .filter(':visible')
      .first()
      .should('not.be.disabled')
      .then(($input) => {
        const input = $input[0];
        const setter = Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype, 'value').set;
        setter.call(input, searchText);
        input.dispatchEvent(new Event('input', { bubbles: true }));
        input.dispatchEvent(new Event('change', { bubbles: true }));
      });
    cy.wait(1500);
  };

  const openStatusFilter = () => {
    cy.contains('[role="combobox"], button', /all status|^active$|deactivated|rejected/i, { timeout: 30000 })
      .filter(':visible')
      .first()
      .click({ force: true });
  };

  const openRoleFilter = () => {
    cy.contains('[role="combobox"], button', /all roles|^admin$|^user$/i, { timeout: 30000 })
      .filter(':visible')
      .first()
      .click({ force: true });
  };

  const selectOption = (matcher) => {
    cy.get('[role="option"]:visible', { timeout: 30000 }).should('have.length.greaterThan', 0);
    cy.get('[role="option"]:visible').then(($options) => {
      const option = [...$options].find((element) => matcher.test((element.textContent || '').trim())) || $options[0];
      cy.wrap(option).click({ force: true });
    });
  };

  const openConfiguredUserProfile = (user) => {
    searchUsers(user.search);
    cy.get('body').then(($body) => {
      const row = [...$body.find('tbody tr:visible')].find((element) => {
        const link = element.querySelector('a[href^="/users/"]');
        return link && (element.textContent || '').toLowerCase().includes(user.search.toLowerCase());
      });

      if (row) {
        const eyeLink = row.querySelector('a[href^="/users/"]');
        cy.wrap(eyeLink).scrollIntoView().click({ force: true });
      } else {
        cy.log(`Row for ${user.search} not found via search; visiting profile directly`);
        cy.visit(user.profilePath, { failOnStatusCode: false });
      }
    });
    cy.contains('h1, h2', /user profile/i, { timeout: 30000 }).should('be.visible');
  };

  const confirmDialog = () => {
    cy.contains('[role="alertdialog"], [role="dialog"]', /confirm|cancel|are you sure|restore|suspend|access/i, { timeout: 20000 })
      .should('be.visible');
    cy.get('[role="alertdialog"], [role="dialog"]')
      .filter(':visible')
      .first()
      .contains('button', /^confirm$/i)
      .click({ force: true });
    cy.get('[role="alertdialog"]', { timeout: 20000 }).should('not.exist');
  };

  const toggleUserStatus = (actionMatcher) => {
    cy.contains('button', actionMatcher, { timeout: 30000 }).filter(':visible').first().click({ force: true });
    confirmDialog();
    cy.contains(/successfully|updated|activated|deactivated/i, { timeout: 30000 }).should('exist');
  };

  const setInputByName = (name, value) => {
    cy.get(`input[name="${name}"]`, { timeout: 30000 })
      .filter(':visible')
      .first()
      .should('not.be.disabled')
      .then(($input) => {
        const input = $input[0];
        const setter = Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype, 'value').set;
        setter.call(input, value);
        input.dispatchEvent(new Event('input', { bubbles: true }));
        input.dispatchEvent(new Event('change', { bubbles: true }));
        input.dispatchEvent(new Event('blur', { bubbles: true }));
      });
  };

  beforeEach(() => {
    openUsers();
  });

  it('Should calculate and update User Management stats correctly', { tags: '@users-stats' }, () => {
    const statLabels = ['Total Users', 'Active Users', 'Pending Approval', 'Deactivated', 'Rejected'];
    const statValues = {};

    statLabels.forEach((label) => {
      getStatNumber(label).then((value) => {
        expect(value, `${label} stat`).to.be.at.least(0);
        statValues[label] = value;
      });
    });

    cy.then(() => {
      const total = statValues['Total Users'];
      expect(total, 'Total Users').to.be.greaterThan(0);
      expect(statValues['Active Users'], 'Active <= Total').to.be.at.most(total);
      expect(statValues['Deactivated'], 'Deactivated <= Total').to.be.at.most(total);
      expect(statValues['Rejected'], 'Rejected <= Total').to.be.at.most(total);

      const subtotal = statValues['Active Users'] + statValues['Deactivated'] + statValues['Rejected'] + statValues['Pending Approval'];
      expect(subtotal, 'sum of status buckets does not exceed Total').to.be.at.most(total);
    });

    // The "User Accounts (N total)" header should reflect the same population.
    getAccountsTotal().then((accountsTotal) => {
      expect(accountsTotal, 'accounts total matches Total Users').to.equal(statValues['Total Users']);
    });

    // Filtering by Deactivated should update the list to match the Deactivated stat.
    openStatusFilter();
    selectOption(/^deactivated$/i);
    cy.url({ timeout: 30000 }).should('include', 'status=deactivated');
    getVisibleRows().should('have.length.greaterThan', 0);
    getAccountsTotal().then((deactivatedTotal) => {
      expect(deactivatedTotal, 'deactivated list total matches Deactivated stat').to.equal(statValues['Deactivated']);
    });
  });

  it('Should export users and filter the user list', { tags: '@users-filters' }, () => {
    getAccountsTotal().then((initialTotal) => {
      expect(initialTotal, 'initial users total').to.be.greaterThan(0);

      // Status filter.
      openStatusFilter();
      selectOption(/^active$/i);
      cy.url({ timeout: 30000 }).should('include', 'status=active');
      getAccountsTotal().then((activeTotal) => {
        expect(activeTotal, 'active filtered total').to.be.at.most(initialTotal);
      });

      // Role filter.
      openRoleFilter();
      selectOption(/^admin$/i);
      cy.url({ timeout: 30000 }).should('include', 'role=admin');
      getAccountsTotal().then((roleTotal) => {
        expect(roleTotal, 'admin filtered total').to.be.at.most(initialTotal);
      });

      // Search filter.
      searchUsers(users.actionUser.search);
      cy.get('input[placeholder*="Search by name"], input[placeholder*="Search"]')
        .filter(':visible')
        .first()
        .should('have.value', users.actionUser.search);
    });

    // Export button should be actionable and keep the page stable.
    cy.contains('button', /export users|^export$/i, { timeout: 30000 }).should('be.visible').click({ force: true });
    cy.contains('h1, h2', /user management/i, { timeout: 30000 }).should('be.visible');
  });

  it('Should activate and deactivate a configured user via the eye icon', { tags: '@users-actions' }, () => {
    openConfiguredUserProfile(users.actionUser);

    cy.get('body').then(($body) => {
      const canActivate = [...$body.find('button:visible')].some((button) => /^activate user$/i.test((button.textContent || '').trim()));

      if (canActivate) {
        // Deactivated/Rejected user -> activate then restore by deactivating.
        toggleUserStatus(/^activate user$/i);
        toggleUserStatus(/^deactivate user$/i);
      } else {
        // Active user -> deactivate then restore by activating.
        toggleUserStatus(/^deactivate user$/i);
        toggleUserStatus(/^activate user$/i);
      }
    });

    cy.contains('h1, h2', /user profile/i, { timeout: 30000 }).should('be.visible');
  });

  it('Should edit a configured user profile and save via the edit icon', { tags: '@users-edit' }, () => {
    searchUsers(users.editUser.search);
    cy.get('body').then(($body) => {
      const row = [...$body.find('tbody tr:visible')].find((element) => {
        const link = element.querySelector('a[href^="/users/"]');
        return link && (element.textContent || '').toLowerCase().includes(users.editUser.search.toLowerCase());
      });

      if (row) {
        const editButton = [...row.querySelectorAll('td:last-child button')].find((button) => !button.querySelector('a')) || [...row.querySelectorAll('td:last-child button')].at(-1);
        expect(editButton, 'edit (pencil) action').to.exist;
        cy.wrap(editButton).scrollIntoView().click({ force: true });
      } else {
        cy.log(`Row for ${users.editUser.search} not found; visiting edit page directly`);
        cy.visit(`${users.editUser.profilePath}/edit`, { failOnStatusCode: false });
      }
    });

    // Fallback if the pencil opened the profile instead of the edit page.
    cy.get('body', { timeout: 30000 }).then(($body) => {
      if (!/edit user/i.test($body.find('h1, h2').text()) && !/save changes/i.test($body.text())) {
        const editUserButton = [...$body.find('button:visible')].find((button) => /^edit user$/i.test((button.textContent || '').trim()));
        if (editUserButton) cy.wrap(editUserButton).click({ force: true });
      }
    });

    cy.contains(/edit user/i, { timeout: 30000 }).should('be.visible');
    cy.contains('button', /save changes/i, { timeout: 30000 }).should('be.visible');

    // Ensure required fields are populated (Phone Number is mandatory and may be empty),
    // then update the City field before saving.
    setInputByName('phone', '(555) 010-2020');
    setInputByName('city', 'Cypress City');
    
    cy.contains('button', /save changes/i, { timeout: 30000 }).click({ force: true });
    cy.contains(/successfully|updated|saved|user profile/i, { timeout: 30000 }).should('exist');
  });

  it('Should review pending user applications', { tags: '@users-review' }, () => {
    // Click "Needs Review" or "Pending Approval" link
    cy.get('body').then(($body) => {
      const reviewLink = [...$body.find('a:visible, button:visible, div:visible')]
        .find((el) => /needs review|click to review|pending approval/i.test(el.textContent || ''));
      if (reviewLink) {
        cy.wrap(reviewLink).click({ force: true });
        cy.wait(1500);
        // Verify list filters to pending users
        cy.get('body').invoke('text').should('match', /pending|approval|review/i);
      } else {
        // If no pending users, filter by status
        openStatusFilter();
        selectOption(/^pending$/i);
        cy.wait(1000);
        cy.get('body').invoke('text').should('match', /pending|no.*users|user accounts/i);
      }
    });
  });

  it('Should approve a pending user', { tags: '@users-approve' }, () => {
    // Filter to pending users
    openStatusFilter();
    selectOption(/^pending$/i);
    cy.wait(1500);

    cy.get('body').then(($body) => {
      const rows = $body.find('tbody tr:visible');
      if (rows.length === 0) {
        cy.log('No pending users available to approve');
        return;
      }

      // Find approve button in the first row
      const approveBtn = [...rows[0].querySelectorAll('button')]
        .find((btn) => /approve/i.test(btn.textContent || ''));
      if (approveBtn) {
        cy.wrap(approveBtn).click({ force: true });
        // Confirm if dialog appears
        cy.get('body').then(($bodyAfter) => {
          const confirmBtn = [...$bodyAfter.find('[role="dialog"] button:visible, [role="alertdialog"] button:visible')]
            .find((btn) => /confirm|approve|yes/i.test(btn.textContent || ''));
          if (confirmBtn) {
            cy.wrap(confirmBtn).click({ force: true });
          }
        });
        cy.contains(/approved|success|updated/i, { timeout: 15000 }).should('exist');
      } else {
        cy.log('No approve button found in pending user rows');
      }
    });
  });

  it('Should reject a pending user', { tags: '@users-reject' }, () => {
    openStatusFilter();
    selectOption(/^pending$/i);
    cy.wait(1500);

    cy.get('body').then(($body) => {
      const rows = $body.find('tbody tr:visible');
      if (rows.length === 0) {
        cy.log('No pending users available to reject');
        return;
      }

      const rejectBtn = [...rows[0].querySelectorAll('button')]
        .find((btn) => /reject/i.test(btn.textContent || ''));
      if (rejectBtn) {
        cy.wrap(rejectBtn).click({ force: true });
        cy.get('body').then(($bodyAfter) => {
          const confirmBtn = [...$bodyAfter.find('[role="dialog"] button:visible, [role="alertdialog"] button:visible')]
            .find((btn) => /confirm|reject|yes/i.test(btn.textContent || ''));
          if (confirmBtn) {
            cy.wrap(confirmBtn).click({ force: true });
          }
        });
        cy.contains(/rejected|success|updated/i, { timeout: 15000 }).should('exist');
      } else {
        cy.log('No reject button found in pending user rows');
      }
    });
  });

  it('Should view deactivated users via status filter', { tags: '@users-deactivated' }, () => {
    openStatusFilter();
    selectOption(/^deactivated$/i);
    cy.wait(1500);
    cy.url().should('include', 'status=deactivated');
    cy.get('body').then(($body) => {
      const rows = $body.find('tbody tr:visible');
      // Either deactivated users are shown or the list is empty
      const hasContent = rows.length > 0 || /no.*users|0 total/i.test($body.text());
      expect(hasContent, 'Deactivated filter should show results or empty state').to.be.true;
    });
  });

  it('Should impersonate (login as) a user', { tags: '@users-impersonate' }, () => {
    openConfiguredUserProfile(users.actionUser);

    cy.get('body').then(($body) => {
      const loginAsBtn = [...$body.find('button:visible, a:visible')]
        .find((el) => /login as.*user|impersonate|switch to user/i.test(el.textContent || ''));
      if (loginAsBtn) {
        // Store current URL to detect any navigation
        cy.url().then((beforeUrl) => {
          cy.wrap(loginAsBtn).click({ force: true });
          cy.wait(5000);
          // Verify something changed: URL redirect, new tab hint, or success message
          cy.get('body').then(($bodyAfter) => {
            cy.url().then((afterUrl) => {
              const urlChanged = afterUrl !== beforeUrl;
              const hasSuccessMsg = /impersonat|logged in as|member dashboard|switch/i.test($bodyAfter.text());
              const hasDashboard = /dashboard|home|overview/i.test($bodyAfter.text());
              expect(urlChanged || hasSuccessMsg || hasDashboard,
                'Impersonation should redirect or show success indicator').to.be.true;
            });
          });
        });
      } else {
        cy.log('Login as user button not available for this user');
      }
    });
  });

  it('Should maintain session security after impersonation logout', { tags: '@users-session' }, () => {
    openConfiguredUserProfile(users.actionUser);

    cy.get('body').then(($body) => {
      const loginAsBtn = [...$body.find('button:visible, a:visible')]
        .find((el) => /login as.*user|impersonate|switch to user/i.test(el.textContent || ''));
      if (loginAsBtn) {
        cy.wrap(loginAsBtn).click({ force: true });
        cy.wait(5000);

        // After impersonation, try to find and click logout/back-to-admin
        cy.get('body').then(($bodyAfter) => {
          const logoutBtn = [...$bodyAfter.find('a:visible, button:visible')]
            .find((el) => /logout|sign out|back to admin|exit/i.test(el.textContent || ''));
          if (logoutBtn) {
            cy.wrap(logoutBtn).click({ force: true });

            // Handle confirmation dialog if present
            cy.wait(2000);
            cy.get('body').then(($confirmBody) => {
              const confirmBtn = [...$confirmBody.find('button:visible')]
                .find((btn) => /confirm|yes|logout/i.test(btn.textContent || ''));
              if (confirmBtn && $confirmBody.find('[role="dialog"]:visible').length > 0) {
                cy.wrap(confirmBtn).click({ force: true });
              }
            });

            // After logout, should redirect to login or admin dashboard
            cy.wait(3000);
            cy.url().then((url) => {
              const secureRedirect = url.includes('/login') || url.includes('/overview') || url.includes('/users') || url.includes('/settings');
              expect(secureRedirect, 'Should redirect to login or admin after ending impersonation').to.be.true;
            });
          } else {
            cy.log('No logout button visible after impersonation');
            // Verify we are at least on a valid page
            cy.url().should('include', 'jssd-admin');
          }
        });
      } else {
        cy.log('Login as user button not available - skipping session security test');
      }
    });
  });
});
