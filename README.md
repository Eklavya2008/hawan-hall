# Arya Samaj Mississauga app

Book a hawan or the hall, join an event, and read the mantras, from any phone. Free to run.

**Open the app:** https://eklavya2008.github.io/arya-samaj-app/
**QR code to print:** https://eklavya2008.github.io/arya-samaj-app/qr.html

The app at that address is a **sample** for now. Its bookings are made up and nothing is saved or sent. `HANDOVER.md` explains how to switch it to real bookings and how to give this project to someone else.

## Two codes, one app

| Code | What it opens |
| --- | --- |
| Member code | Booking, calendar, own bookings, mantras |
| Admin code | Everything members have, plus donation totals, every booking with contact details, and the buttons to approve, record payments, cancel and refund |

The app asks for a code each time it is opened, and again after 10 minutes away from it. The sample shows its own codes on the first screen. The real codes are only in the **Settings** tab of the mandir's Google Sheet. They are never in this project, because anyone can read this project.

## How it works

1. A member books in the app. The booking becomes a row in a Google Sheet.
2. The approver gets one email and approves it there or in the app.
3. The member is emailed how to pay, and presses **Payment done** after sending the e-Transfer.
4. The approver checks the bank and presses **Payment received**. The member gets the confirmation and a calendar invite.

Until an **Interac email** is in the Settings tab, step 3 shows only the **Payment done** button, with no payment details.

### Event tickets

The admin adds an event in the app and members register at once, with no payment. Each registration gets one QR ticket by email and in the app, good for everyone in that group. At the door the admin opens the event, presses **Scan tickets**, and sees how many registered, came, and are still to come. Names can be tapped instead of scanned.

Nobody types bookings into the sheet. Donation totals add themselves up in its Money tab.

## What is in each folder

| Folder | Contents |
| --- | --- |
| `docs/` | The app as people see it. GitHub publishes this folder. `config.js` is the switch between sample and real bookings. |
| `google/` | The part that runs inside the Google Sheet: bookings, emails, payments, codes. |
| `src/` | The app's source. Change `app.html`, then run `python3 src/build.py`. |
| `.github/` | A job that applies packed changes to the app. Only people who can edit this project can start it. |
| `tests/` | Automatic checks. They use a pretend Google, so they never send email or touch the real sheet. |

## Running the checks

```
cd tests
npm install
npm test            # rules, random use, codes and admin (needs Google Chrome)
npm run test:all    # everything, about 15 minutes
```

## Credits

The ticket scanner uses [jsQR](https://github.com/cozmo/jsQR) by Cosmo Wolfe, Apache 2.0 licence. The mantras come from the Arya Satsang Gutka, https://hubnyou.github.io/AryaSamaj/. Facts about the mandir come from https://www.mississaugaaryasamaj.org/.
