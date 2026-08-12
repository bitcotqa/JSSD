import { Page, Locator, expect } from '@playwright/test';
import { waitForLoadingGone } from '../utils/navigation';

/**
 * /bhakti/library - a Stavan (devotional song) library with Library / Search /
 * Playlists / Favourites tabs. Verified live structure:
 *  - Every visit shows a language-selection gate first ("Welcome to Bhakti" -
 *    English/Hindi/Gujarati cards) with NO persisted choice found in
 *    localStorage/sessionStorage - it must be dismissed on every fresh
 *    navigation, unlike a one-time onboarding step. `goto()` below handles
 *    this so callers don't need to think about it.
 *  - This is a song library (browse/search/filter/like/playlist/favourite) -
 *    the source test-case sheet also describes a "Bhakthi Sessions" feature
 *    (host-created live sessions, song locking while singing, sharing a
 *    session link, multi-participant join). No such feature exists anywhere
 *    in the live app (confirmed: no "session"/"sing"/"host" text or controls
 *    found on this page or its nav). Session/Locking/Sharing/Multi-Participant
 *    test cases are intentionally NOT automated here - see README.
 *  - The four bottom tabs (Library/Search/Playlists/Favourites) and the
 *    category filter chips (All/Adinath/Mahavir/Neminath) are plain
 *    `<button>`s with their visible text as the accessible name.
 *  - Song "Like" buttons have no visible text (icon-only) but do expose an
 *    accessible name of "Like" - confirmed live via the accessibility tree.
 */
export class BhaktiPage {
  readonly page: Page;

  readonly continueInEnglishButton: Locator;
  readonly searchInput: Locator;
  readonly allFilterButton: Locator;
  readonly adinathFilterButton: Locator;
  readonly mahavirFilterButton: Locator;
  readonly neminathFilterButton: Locator;
  readonly stavanCountText: Locator;
  readonly likeButtons: Locator;

  readonly libraryTab: Locator;
  readonly searchTab: Locator;
  readonly playlistsTab: Locator;
  readonly favouritesTab: Locator;

  readonly suggestedHeading: Locator;
  readonly newPlaylistButton: Locator;
  readonly noPlaylistMessage: Locator;
  readonly favouritesHeading: Locator;

  constructor(page: Page) {
    this.page = page;

    this.continueInEnglishButton = page.getByRole('button', { name: /Continue in English/ });
    this.searchInput = page.getByPlaceholder('Search stavans…');
    this.allFilterButton = page.getByRole('button', { name: 'All', exact: true });
    this.adinathFilterButton = page.getByRole('button', { name: /Adinath/ });
    this.mahavirFilterButton = page.getByRole('button', { name: /Mahavir/ });
    this.neminathFilterButton = page.getByRole('button', { name: /Neminath/ });
    // Rendered in visual caps via CSS text-transform, but the actual DOM
    // text is lowercase ("51 stavans · sorted by likes") - verified live.
    this.stavanCountText = page.getByText(/stavans · sorted by/i);
    // Accessible name toggles to "Unlike" once a song is liked - match both.
    this.likeButtons = page.getByRole('button', { name: /^(Like|Unlike)$/ });

    this.libraryTab = page.getByRole('button', { name: 'Library', exact: true });
    this.searchTab = page.getByRole('button', { name: 'Search', exact: true });
    this.playlistsTab = page.getByRole('button', { name: 'Playlists', exact: true });
    this.favouritesTab = page.getByRole('button', { name: 'Favourites', exact: true });

    this.suggestedHeading = page.getByText('SUGGESTED');
    this.newPlaylistButton = page.getByRole('button', { name: 'New', exact: true });
    this.noPlaylistMessage = page.getByText('No playlist found.');
    this.favouritesHeading = page.getByRole('heading', { name: 'Favourites' });
  }

  /**
   * Navigates to the library and dismisses the every-visit language gate.
   * The gate deterministically appears on every fresh load (verified live,
   * repeatedly) after the backend's cold-start delay, so this always waits
   * for and clicks it rather than conditionally checking first - an earlier
   * version used `isVisible({ timeout })`, which (per this project's own
   * README lesson) does NOT poll and returns immediately, missing the gate
   * entirely if the cold start hadn't finished rendering it yet.
   */
  async goto() {
    await this.page.goto('/bhakti/library');
    await expect(this.continueInEnglishButton).toBeVisible({ timeout: 30_000 });
    await this.continueInEnglishButton.click();
    await waitForLoadingGone(this.page, 'Loading Bhakthi...');
    // The "Loading Bhakthi..." text disappears before the song count/rows
    // actually populate (briefly shows "0 stavans..." in between) - wait for
    // a real Like button as the definitive "data has loaded" signal. Uses
    // the same generous cold-start allowance as the rest of this project.
    await expect(this.likeButtons.first()).toBeVisible({ timeout: 30_000 });
  }

  songRow(title: string): Locator {
    return this.page.getByText(title, { exact: true }).locator('../..');
  }

  likeButtonFor(title: string): Locator {
    return this.songRow(title).getByRole('button', { name: /^(Like|Unlike)$/ });
  }

  async totalStavanCount(): Promise<number> {
    const text = await this.stavanCountText.textContent();
    return Number(text?.match(/\d+/)?.[0] ?? 0);
  }
}
