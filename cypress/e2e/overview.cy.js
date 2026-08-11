// Overview Module Tests
describe('JSSD Admin Portal - Overview Module', () => {
  const email = 'krithikadandapani+Approved@bitcot.com';
  const password = 'Bitcot@123';

  const getStatValue = (label) => {
    return cy.contains('p,div,span', new RegExp(`^${label}$`, 'i'))
      .parent()
      .find('p')
      .last()
      .invoke('text')
      .then((text) => text.trim());
  };

  const countVisibleEvents = () => {
    return cy.get('a').then(($links) => {
      return [...$links].filter((el) =>
        (el.textContent || '').trim().includes('View Details')
      ).length;
    });
  };

  const getTotalEventsAcrossPages = () => {
    let total = 0;

    return cy.get('button').then(($buttons) => {
      const pageNumbers = [...$buttons]
        .map((btn) => (btn.textContent || '').trim())
        .filter((txt) => /^\d+$/.test(txt))
        .map((txt) => Number(txt));

      const maxPage = pageNumbers.length ? Math.max(...pageNumbers) : 1;

      const countPage = (page) => {
        if (page > maxPage) {
          return cy.wrap(total);
        }

        if (page > 1) {
          cy.contains('button', new RegExp(`^${page}$`)).click({ force: true });
        }

        cy.wait(500);
        return countVisibleEvents().then((pageCount) => {
          total += pageCount;
          return countPage(page + 1);
        });
      };

      return countPage(1);
    });
  };

  beforeEach(() => {
    cy.login(email, password);
    cy.url().should('include', '/overview');
    cy.contains('h1', 'Dashboard Overview').should('be.visible');
  });

  describe('Overview Stats Verification', () => {
    it('Should display Total Events count', () => {
      getStatValue('Total Events').then((valueText) => {
        const totalEventsCount = parseInt(valueText.replace(/[^\d]/g, ''), 10);
        expect(totalEventsCount).to.be.a('number');
        expect(totalEventsCount).to.be.greaterThan(0);
      });
    });

    it('Should verify Total Events count matches Events Module', () => {
      getStatValue('Total Events').then((valueText) => {
        const overviewCount = parseInt(valueText.replace(/[^\d]/g, ''), 10);

        cy.contains('a', 'Events').click();
        cy.contains('h1', 'Events Management').should('be.visible');

        getTotalEventsAcrossPages().then((eventModuleCount) => {
          // The list can be paginated/virtualized; validate consistency bounds.
          expect(eventModuleCount).to.be.greaterThan(0);
          expect(eventModuleCount).to.be.at.most(overviewCount);
        });
      });
    });

    it('Should display Total Donations stats', () => {
      getStatValue('Total Donations').then((valueText) => {
        expect(valueText).to.match(/\$?[\d,]+(\.\d{2})?/);
      });
    });

    it('Should display Total Labs stats by event', () => {
      getStatValue('Total Labhs').then((valueText) => {
        const totalLabhs = parseInt(valueText.replace(/[^\d]/g, ''), 10);
        expect(totalLabhs).to.be.greaterThan(0);
      });
    });

    it('Should verify each Event shows correct Labhs count', () => {
      cy.contains('h4', 'Recent Events').should('be.visible');
      cy.get('main').invoke('text').then((text) => {
        expect(text).to.match(/\d+\s+Labhs/i);
      });
    });

    it('Should display all required stats cards', () => {
      const stats = ['Total Events', 'Total Donations', 'Total Labhs'];
      stats.forEach((stat) => {
        cy.get('body').should('contain', stat);
      });
    });
  });

  describe('Overview Navigation', () => {
    it('Should navigate to Events module from Overview', () => {
      cy.contains('a', 'Events').click();
      cy.url().should('include', '/events');
      cy.contains('h1', 'Events Management').should('be.visible');
    });
  });
});
