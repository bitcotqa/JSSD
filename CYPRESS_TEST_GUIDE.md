# JSSD Admin Portal - Cypress Test Guide

## Quick Start

```bash
# Install dependencies
npm install

# Open Cypress UI
npm run cy:open

# Run all tests
npm test

# Run specific test file
npm run test:overview
```

## Portal Access

- **URL:** https://jssd-admin.bitcotapps.com
- **Email:** krithikadandapani+Approved@bitcot.com
- **Password:** Bitcot@123

---

## Test Scenarios

### 1. SMOKE TESTS (smoke.cy.js)

#### Test 1.1: Login with Valid Credentials
**Purpose:** Verify user can login with correct credentials

**Steps:**
1. Navigate to /overview
2. Enter email: krithikadandapani+Approved@bitcot.com
3. Enter password: Bitcot@123
4. Click Submit

**Expected Result:**
- Successfully redirected to /overview
- Page loads without errors

---

### 2. OVERVIEW MODULE TESTS (overview.cy.js)

#### Test 2.1: Total Events Count Display
**Purpose:** Verify Total Events count is displayed on Overview page

**Steps:**
1. Login successfully
2. Navigate to Overview module
3. Locate stat cards section
4. Find "Total Events" card

**Expected Result:**
- Total Events count is visible
- Count is a numeric value
- Card is properly formatted

**Selectors Used:**
```javascript
[data-testid="total-events"]
[class*="events-count"]
h2:contains("Events")
```

---

#### Test 2.2: Total Events Count Matches Events Module
**Purpose:** Verify Overview Total Events matches actual count in Events module

**Steps:**
1. Login successfully
2. Note the Total Events count from Overview (e.g., 15)
3. Navigate to Events module
4. Count total events displayed in Events list
5. Compare counts

**Expected Result:**
- Total Events count from Overview = Events in Events module
- Example: If Overview shows "15 Events", Events module displays 15 events

**Validation Points:**
- Both counts should be equal
- Accounts for pagination if applicable

---

#### Test 2.3: Total Donations Stats Display
**Purpose:** Verify Total Donations stats are displayed

**Steps:**
1. Login successfully
2. Navigate to Overview module
3. Locate stat cards section
4. Find "Total Donations" card

**Expected Result:**
- Total Donations value is visible
- Displays numeric count or currency value
- Stat card is formatted correctly

**Selectors Used:**
```javascript
[data-testid="total-donations"]
[class*="donation"]
h2:contains("Donation")
```

---

#### Test 2.4: Total Labs Stats Display
**Purpose:** Verify Total Labs/Labhs counts are displayed for each event

**Steps:**
1. Login successfully
2. Navigate to Overview module
3. Locate Events section
4. View each event with their Labs count

**Expected Result:**
- Each event shows a Labs count
- Labs count is numeric
- All events have Labs information

**Selectors Used:**
```javascript
[data-testid*="labs"]
[class*="labs-count"]
[class*="labhs"]
```

---

### 3. EVENTS MODULE TESTS (events.cy.js)

#### Test 3.1: Filter Events by Status - Upcoming
**Purpose:** Verify events can be filtered by "Upcoming" status

**Steps:**
1. Login successfully
2. Navigate to Events module
3. Locate Status filter dropdown
4. Select "Upcoming" option
5. View filtered results

**Expected Result:**
- Only Upcoming events are displayed
- Event status shows "Upcoming"
- Filters applied successfully
- Result count updates

**Selectors Used:**
```javascript
[data-testid*="status"]
[class*="filter"]
select, button, [role="button"]
[class*="option"], li, [role="option"]
```

---

#### Test 3.2: Filter Events by Status - Active
**Purpose:** Verify events can be filtered by "Active" status

**Steps:**
1. Login successfully
2. Navigate to Events module
3. Locate Status filter dropdown
4. Select "Active" option
5. View filtered results

**Expected Result:**
- Only Active events are displayed
- Event status shows "Active"
- Filters applied successfully

---

#### Test 3.3: Filter Events by Status - Completed
**Purpose:** Verify events can be filtered by "Completed" status

**Steps:**
1. Login successfully
2. Navigate to Events module
3. Locate Status filter dropdown
4. Select "Completed" option
5. View filtered results

**Expected Result:**
- Only Completed events are displayed
- Event status shows "Completed"
- Filters applied successfully

---

#### Test 3.4: Filter Events by Visibility - Published
**Purpose:** Verify events can be filtered by "Published" visibility

**Steps:**
1. Login successfully
2. Navigate to Events module
3. Locate Visibility filter dropdown
4. Select "Published" option
5. View filtered results

**Expected Result:**
- Only Published events are displayed
- All events have Published status
- Published indicator is visible

**Selectors Used:**
```javascript
[data-testid*="visibility"]
[class*="visibility-filter"]
```

---

#### Test 3.5: Filter Events by Visibility - Unpublished
**Purpose:** Verify events can be filtered by "Unpublished" visibility

**Steps:**
1. Login successfully
2. Navigate to Events module
3. Locate Visibility filter dropdown
4. Select "Unpublished" option
5. View filtered results

**Expected Result:**
- Only Unpublished events are displayed
- All events are in draft/unpublished state

---

#### Test 3.6: Create Event Button
**Purpose:** Verify Create Event button works and form displays

**Steps:**
1. Login successfully
2. Navigate to Events module
3. Locate "Create Event" button
4. Click the button
5. Verify form loads

**Expected Result:**
- Page navigates to create event form
- URL includes "/create"
- Form fields are displayed
- Form is ready for input

**Selectors Used:**
```javascript
button:contains("Create Event")
[data-testid="create-event"]
a[href*="create"]
```

---

#### Test 3.7: Combined Filtering (Status + Visibility)
**Purpose:** Verify multiple filters work together

**Steps:**
1. Login successfully
2. Navigate to Events module
3. Apply Status filter (e.g., "Upcoming")
4. Apply Visibility filter (e.g., "Published")
5. View combined filtered results

**Expected Result:**
- Both filters are applied
- Results match both criteria
- Events are Upcoming AND Published

---

#### Test 3.8: Reset Filters
**Purpose:** Verify filters can be reset to show all events

**Steps:**
1. Login successfully
2. Navigate to Events module
3. Apply one or more filters
4. Click "Reset" button
5. Verify all events are shown again

**Expected Result:**
- All filters are cleared
- All events are displayed
- Event count returns to original total

---

## Selector Identification Guide

To identify and update selectors for your specific portal:

### 1. Open Browser DevTools
```
Right-click on element → Inspect (or Press F12)
```

### 2. Find Element Identifiers
Look for these attributes in order of preference:
- `data-testid="..."` (Most reliable)
- `id="..."` (Good)
- `name="..."` (For form inputs)
- `class="..."` (Use specific classes)
- Text content (`:contains()` selector)

### 3. Examples

**Total Events Card:**
```html
<!-- If element looks like: -->
<div class="stat-card" data-testid="total-events">
  <span>Total Events</span>
  <h2>15</h2>
</div>

<!-- Use selector: -->
cy.get('[data-testid="total-events"]')
```

**Status Filter:**
```html
<!-- If element looks like: -->
<div class="filter-group">
  <label>Status</label>
  <select id="statusFilter">
    <option>All Status</option>
    <option>Upcoming</option>
  </select>
</div>

<!-- Use selector: -->
cy.get('#statusFilter')
cy.get('select:has(option:contains("Upcoming"))')
```

**Event Item:**
```html
<!-- If element looks like: -->
<div class="event-item" data-event-id="123">
  <h3>Event Name</h3>
  <span class="status">Upcoming</span>
</div>

<!-- Use selector: -->
cy.get('[class*="event-item"]')
cy.get('[data-event-id]')
```

---

## Debugging Tests

### View Test Execution
```bash
npm run cy:open
```
Click on test file to watch execution in real-time.

### Pause Execution
```javascript
cy.debug() // Pauses at this line
cy.pause() // Pauses execution for inspection
```

### Take Screenshots
```javascript
cy.screenshot('test-name') // Saves to cypress/screenshots/
```

### Check Element Existence
```javascript
cy.get('[selector]').should('exist')
cy.get('[selector]').should('be.visible')
cy.get('[selector]').should('contain', 'text')
```

### Log Information
```javascript
cy.log('My message')
cy.get('[selector]').invoke('text').then(text => cy.log(text))
```

---

## Common Issues & Solutions

### Issue 1: Elements Not Found
**Cause:** Selectors don't match actual DOM

**Solution:**
1. Run `npm run cy:open`
2. Inspect element in browser
3. Update selector in test file
4. Re-run test

### Issue 2: Timeout Errors
**Cause:** Page loads slowly or element appears late

**Solution:**
```javascript
cy.get('[selector]', { timeout: 15000 }) // Increase timeout
cy.wait(3000) // Add explicit wait
```

### Issue 3: Filter Not Working
**Cause:** Filter implementation differs from expected

**Solution:**
1. Manually test filter in portal
2. Inspect filter HTML structure
3. Update filter selectors in test
4. Verify filter options match

### Issue 4: Login Fails
**Cause:** Credentials issues or page structure changed

**Solution:**
1. Test login manually in portal
2. Verify credentials are correct
3. Inspect login form elements
4. Update login command selectors

---

## Test Data Requirements

### Minimum Event Data Needed:
- At least 1 Upcoming event (for Upcoming filter test)
- At least 1 Active event (for Active filter test)
- At least 1 Completed event (for Completed filter test)
- At least 1 Published event (for Published filter test)
- At least 1 Unpublished event (for Unpublished filter test)
- Events with associated Labs data

---

## Next Steps

1. **Run Smoke Test First:**
   ```bash
   npm run test:smoke
   ```

2. **Fix Any Login Issues:**
   - Update selectors based on actual form

3. **Run Overview Tests:**
   ```bash
   npm run test:overview
   ```

4. **Fix Selector Issues:**
   - Inspect elements
   - Update selectors in test files

5. **Run Events Tests:**
   ```bash
   npm run test:events
   ```

6. **Run Full Suite:**
   ```bash
   npm test
   ```

---

## Support

For issues or questions:
1. Check test output for specific error messages
2. Use Cypress UI for interactive debugging
3. Review selectors in test files
4. Update selectors based on actual portal structure
