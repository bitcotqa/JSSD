import { Page, Locator } from '@playwright/test';

export class ProfilePage {
  readonly page: Page;
  readonly heading: Locator;
  readonly memberIdText: Locator;
  readonly totalDonationsText: Locator;
  readonly receiptsText: Locator;
  readonly eventsAttendedText: Locator;
  readonly timesVolunteeredText: Locator;
  readonly logoutButton: Locator;

  readonly donationsTab: Locator;
  readonly rsvpHistoryTab: Locator;
  readonly volunteerTab: Locator;
  readonly membershipTab: Locator;
  readonly memberInfoTab: Locator;

  // Donations tab
  readonly donationHistoryTable: Locator;
  readonly viewReceiptButtons: Locator;
  readonly downloadReceiptButtons: Locator;

  // Membership tab
  readonly membershipStatusSection: Locator;
  readonly membershipHistoryTable: Locator;

  // Member Info tab
  readonly memberDetailsSection: Locator;
  readonly editMembersLink: Locator;
  readonly memberInfoTable: Locator;

  constructor(page: Page) {
    this.page = page;
    this.heading = page.getByRole('heading', { name: 'Member Profile' });
    this.memberIdText = page.getByText('Member ID').locator('..').getByText(/^[A-Z]+-\d+$/);
    this.totalDonationsText = page.getByText('Total Donations').locator('..');
    this.receiptsText = page.getByText('Receipts', { exact: true }).locator('..').first();
    this.eventsAttendedText = page.getByText('Events Attended').locator('..');
    this.timesVolunteeredText = page.getByText('Times Volunteered').locator('..');
    this.logoutButton = page.getByRole('button', { name: 'Logout' });

    this.donationsTab = page.getByRole('tab', { name: 'Donations' });
    this.rsvpHistoryTab = page.getByRole('tab', { name: 'RSVP History' });
    this.volunteerTab = page.getByRole('tab', { name: 'Volunteer' });
    this.membershipTab = page.getByRole('tab', { name: 'Membership' });
    this.memberInfoTab = page.getByRole('tab', { name: 'Member Info' });

    this.donationHistoryTable = page.getByRole('table');
    this.viewReceiptButtons = page.getByRole('button', { name: 'View Receipt' });
    this.downloadReceiptButtons = page.getByRole('button', { name: 'Download Receipt' });

    this.membershipStatusSection = page.getByText('Membership Status').locator('..');
    this.membershipHistoryTable = page.getByRole('table');

    this.memberDetailsSection = page.getByText('Member Details').locator('..');
    this.editMembersLink = page.getByRole('link', { name: 'Edit Members' });
    this.memberInfoTable = page.getByRole('table');
  }

  async goto() {
    await this.page.goto('/profile');
  }

  async openTab(tab: Locator) {
    await tab.click();
  }

  memberRow(fullName: string): Locator {
    return this.page.getByRole('row', { name: new RegExp(fullName) });
  }
}
