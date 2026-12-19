# Hawan & Hall

Book a hawan or a hall, join an event with a QR ticket, and read the mantras, from any phone. Free to run.

**Open the app:** https://eklavya2008.github.io/hawan-hall/
**QR code to print:** https://eklavya2008.github.io/hawan-hall/qr.html

## Two codes, one app

| Code | What it opens |
| --- | --- |
| Member code | Booking, calendar, own bookings and tickets, mantras |
| Admin code | Everything members have, plus donation totals, every booking with contact details, events, the ticket scanner, and the buttons to approve, record payments, cancel and refund |

The real codes are only in the **Settings** tab of the owner's Google Sheet. They are never in this project, because anyone can read this project. The app asks for a code each time it is opened, and again after 10 minutes away from it.

## How a booking works

1. A member books in the app. The booking becomes a row in a Google Sheet.
2. The owner gets one email and approves it there or in the app.
3. The member gets an email with a **Payment done** button. Once an **Interac email** is in the Settings tab, it also shows the amount and where to send it.
4. The owner presses **Payment received**. The member gets the confirmation and a calendar invite.

## Event tickets

The admin adds an event in the app and members register at once, with no payment. Each registration gets one QR ticket by email and in the app, good for everyone in that group. At the door the admin opens the event, presses **Scan tickets**, and sees how many registered, came, and are still to come. Names can be tapped instead of scanned.

## Settings the owner can change, in the sheet

- **App name** and **Address**: shown in the app, the emails and calendar invites.
- **Contact phone**, **Contact email**, **Approval email**, booking times, donation amount and codes.
- **Test mode**: `ON` sends every email to the test email only. `TESTERS` sends people their own emails, marked as a test. `OFF` is for real bookings.

Changing a code signs out everyone who used the old one. After 30 wrong codes the app stops accepting codes for 15 minutes.

## What is in each folder

| Folder | Contents |
| --- | --- |
| `docs/` | The app as people see it. GitHub publishes this folder. `config.js` connects it to the Google Sheet. |
| `google/` | The part that runs inside the Google Sheet: bookings, emails, tickets, codes. |
| `src/` | The app's source. Change `app.html`, then run `python3 src/build.py`. |
| `tests/` | Automatic checks. They use a pretend Google, so they never send email or touch the real sheet. |
| `.github/` | A job that applies packed changes to the app. Only people who can edit this project can start it. |

## Credits

Mantra texts follow the Arya Satsang Gutka, https://hubnyou.github.io/AryaSamaj/. The ticket scanner uses [jsQR](https://github.com/cozmo/jsQR) by Cosmo Wolfe, Apache 2.0 licence.
