const { chromium } = require('playwright');

/**
 * Automates the Snapchat Support form for restoring lost streaks.
 * Dynamically parses label tags and placeholders in two phases to handle dynamic layout additions.
 * 
 * @param {Object} details User settings (username, email, phone)
 * @param {Object} friend Friend details (name, username)
 * @param {Function} onProgress Callback to stream progress logs back to the server
 */
async function runSnapchatRestore(details, friend, onProgress, onBrowserLaunch) {
  let browser = null;
  let page = null;

  try {
    onProgress('PREPARING', 'Launching headful automated browser...');
    
    // Launching headful Chromium browser
    browser = await chromium.launch({
      headless: false,
      args: ['--start-maximized']
    });

    if (onBrowserLaunch) onBrowserLaunch(browser);

    const context = await browser.newContext({
      viewport: null, // Full screen viewport
      userAgent: 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36'
    });

    page = await context.newPage();
    
    onProgress('PREPARING', 'Loading Snapchat support ticket form...');
    
    // Direct form link
    const targetUrl = 'https://help.snapchat.com/hc/en-us/requests/new?co=true&ticket_form_id=149423';
    await page.goto(targetUrl, { waitUntil: 'networkidle', timeout: 45000 });
    
    onProgress('FORM READY', 'Page loaded. Prefilling form in two phases...');
    await page.waitForTimeout(4000);

    // HELPER: Scans and fills visible elements on the page matching criteria
    async function scanAndFillFields() {
      const inputElements = await page.locator('input, textarea, select').all();
      console.log(`Evaluating ${inputElements.length} form inputs...`);

      let usernameFilled = false;
      let friendFilled = false;

      for (const input of inputElements) {
        try {
          if (!(await input.isVisible())) continue;

          const id = (await input.getAttribute('id')) || '';
          const name = (await input.getAttribute('name')) || '';
          const placeholder = (await input.getAttribute('placeholder')) || '';
          const type = (await input.getAttribute('type')) || '';

          // Find associated label text
          let labelText = '';
          if (id) {
            const labelLocator = page.locator(`label[for="${id}"]`).first();
            if (await labelLocator.isVisible()) {
              labelText = await labelLocator.innerText();
            }
          }

          // Parent element label fallback
          if (!labelText) {
            labelText = await input.evaluate(node => {
              const formGroup = node.closest('.form-field, div');
              if (formGroup) {
                const lbl = formGroup.querySelector('label');
                return lbl ? lbl.innerText : '';
              }
              return '';
            });
          }

          const matchText = `${id} ${name} ${placeholder} ${labelText}`.toLowerCase();
          const tagName = await input.evaluate(node => node.tagName.toLowerCase());

          // --- Field Match Rules ---

          // 1. Email Address
          if (matchText.includes('email') || matchText.includes('requester_email')) {
            if (tagName === 'input' && type !== 'radio' && type !== 'checkbox') {
              const currentVal = await input.inputValue();
              if (!currentVal) {
                await fillInput(page, input, details.email);
                console.log(`Filled email: ${details.email}`);
              }
            }
          } 
          
          // 2. Snapchat Username
          else if (matchText.includes('username') && !matchText.includes('friend') && !usernameFilled) {
            if (tagName === 'input') {
              const currentVal = await input.inputValue();
              if (!currentVal) {
                await fillInput(page, input, details.username);
                console.log(`Filled username: ${details.username}`);
              }
              usernameFilled = true;
            }
          }

          // 3. Friend's Username
          else if ((matchText.includes('friend') || matchText.includes('friend\'s username')) && !friendFilled) {
            if (tagName === 'input') {
              const currentVal = await input.inputValue();
              if (!currentVal) {
                await fillInput(page, input, friend.username);
                console.log(`Filled friend username: ${friend.username}`);
              }
              friendFilled = true;
            }
          }

          // 4. Phone Number
          else if (matchText.includes('phone') || matchText.includes('mobile') || matchText.includes('phone number')) {
            if (tagName === 'input') {
              const currentVal = await input.inputValue();
              if (!currentVal) {
                await fillInput(page, input, details.phone);
                console.log(`Filled phone: ${details.phone}`);
              }
            }
          }

          // 5. Device Model
          else if (matchText.includes('device') || matchText.includes('model') || matchText.includes('phone model')) {
            if (tagName === 'input') {
              const currentVal = await input.inputValue();
              if (!currentVal) {
                await fillInput(page, input, 'iPhone 15 Pro');
                console.log('Filled Device model.');
              }
            }
          }

          // 6. When did you lose it?
          else if (matchText.includes('date') || matchText.includes('when') || matchText.includes('lose')) {
            if (tagName === 'input') {
              const currentVal = await input.inputValue();
              if (!currentVal) {
                await fillInput(page, input, 'Today');
                console.log('Filled Date.');
              }
            }
          }

          // 7. Streak length number
          else if (matchText.includes('length') || matchText.includes('how long') || matchText.includes('streak value')) {
            if (tagName === 'input') {
              const currentVal = await input.inputValue();
              if (!currentVal) {
                await fillInput(page, input, '100');
                console.log('Filled Streak Length.');
              }
            }
          }

          // 8. Hourglass icon (Click Yes radio)
          else if (matchText.includes('hourglass') || matchText.includes('icon')) {
            if (type === 'radio') {
              const value = await input.getAttribute('value');
              if (value === 'yes' || value === '1' || matchText.includes('yes')) {
                const isChecked = await input.isChecked();
                if (!isChecked) {
                  await input.click();
                  console.log('Checked hourglass: Yes');
                }
              }
            }
          }

          // 9. Chat Type dropdown selection (often triggers dynamic sub-fields!)
          else if (matchText.includes('chat') || matchText.includes('type') || matchText.includes('issue')) {
            if (tagName === 'select') {
              const currentVal = await input.inputValue();
              if (!currentVal || currentVal === '-' || currentVal === '') {
                try {
                  await input.selectOption({ label: 'Chat with one friend' });
                } catch (e) {
                  await input.selectOption({ index: 1 });
                }
                console.log('Selected Chat Type (Chat with one friend).');
              }
            }
          }

        } catch (err) {
          console.log(`Skipped evaluating field: ${err.message}`);
        }
      }
    }

    // PHASE 1: Fill primary details (e.g. Chat Type selection which triggers dynamic field changes)
    onProgress('FORM READY', 'Phase 1: Prefilling visible fields...');
    await scanAndFillFields();
    
    // Wait for Zendesk layout state calculations to finish
    await page.waitForTimeout(2500);

    // PHASE 2: Refill to ensure any dynamic fields that just faded in are prefilled
    onProgress('FORM READY', 'Phase 2: Scanning for newly appeared fields...');
    await scanAndFillFields();
    await page.waitForTimeout(1000);

    onProgress('WAITING FOR USER', 'Details filled successfully. Complete the security check & click submit manually in the browser.');

    // Focus window for manual submit and CAPTCHA
    try {
      await page.bringToFront();
    } catch (e) {}

    // Monitor browser tab
    let isBrowserOpen = true;
    browser.on('disconnected', () => {
      isBrowserOpen = false;
    });

    while (isBrowserOpen) {
      try {
        const currentUrl = page.url();
        
        // Zendesk successful submission indicators:
        // 1. The form page URL changes away from the creation form ("requests/new")
        // 2. A success notification banner or alert is shown
        // 3. The page content explicitly contains success verification keywords
        const isNewFormUrl = currentUrl.includes('requests/new') || currentUrl.includes('ticket_form_id=');
        
        const successBanner = page.locator('.notification-text, .notification-notice, .alert-success, .notification-message').first();
        let isSuccessBannerVisible = false;
        try {
          isSuccessBannerVisible = await successBanner.isVisible();
        } catch (e) {}

        const bodyText = await page.innerText('body');
        const bodyTextLower = bodyText.toLowerCase();
        const hasSuccessText = bodyTextLower.includes('successfully submitted') || 
                               bodyTextLower.includes('request was submitted') ||
                               bodyTextLower.includes('thanks for contacting') ||
                               bodyTextLower.includes('request is submitted');

        if (!isNewFormUrl || isSuccessBannerVisible || hasSuccessText) {
          onProgress('SUBMITTED', 'Restore request submitted to Snapchat support!');
          break;
        }
      } catch (err) {
        // Handle page crashes or navigation interruptions safely
      }
      await new Promise(resolve => setTimeout(resolve, 1000));
    }

    await new Promise(resolve => setTimeout(resolve, 3000));
    
  } catch (error) {
    onProgress('FAILED', `Automation error: ${error.message}`);
    console.error('Playwright Snapchat restoration error:', error);
  } finally {
    if (browser) {
      try {
        await browser.close();
      } catch (e) {}
    }
  }
}

/**
 * Click & fill text field helper
 */
async function fillInput(page, locator, value) {
  if (!value) return;
  await locator.click();
  // Clear field
  await page.keyboard.press('Meta+A');
  await page.keyboard.press('Backspace');
  await locator.fill(value);
}

module.exports = {
  runSnapchatRestore
};
