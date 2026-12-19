# Handing over and going live

Do the parts in any order. Nothing here costs money.

## Part 1. Give this project to the mandir's GitHub account

1. The mandir makes a free account at https://github.com/signup.
2. In this project open **Settings**, scroll to **Danger Zone**, and choose **Transfer ownership**.
3. Type the mandir's GitHub username and confirm.
4. The mandir opens the email from GitHub and accepts **within one day**. After that the request expires and you send it again.
5. In the project they now own, they open **Settings > Pages** and check it says **Deploy from a branch**, **main**, **/docs**.

### Keep printed QR codes working

The web address starts with the owner's username, so it changes when the owner changes. GitHub does not forward the old address by itself. To keep every printed QR code working:

1. In the **old** account, make a new public project with the same name, `arya-samaj-app`.
2. Add one file called `index.html` with this inside, using the mandir's username:

   ```html
   <!DOCTYPE html><meta charset="utf-8"><title>Arya Samaj Mississauga</title>
   <meta http-equiv="refresh" content="0;url=https://NEW-USERNAME.github.io/arya-samaj-app/">
   <a href="https://NEW-USERNAME.github.io/arya-samaj-app/">Open the app</a>
   ```
3. Open **Settings > Pages**, choose **Deploy from a branch**, **main**, **/ (root)**, and save.

The old code now opens the new address. For new posters, make a new code:

```
pip install qrcode pillow
python3 src/make_qr.py https://NEW-USERNAME.github.io/arya-samaj-app/
```

Then put `https://NEW-USERNAME.github.io/arya-samaj-app/img/` in **Picture address** in the sheet's Settings tab, so emails find their pictures at the new address.

People who already put the app on their home screen should add it again from the new address, and enter their code once more.

## Part 2. Switch the app from sample to real bookings

1. Open the Google Sheet, then **Extensions > Apps Script**.
2. Choose **Deploy > Manage deployments**, press the pencil, and set **Who has access** to **Anyone**. Press **Deploy**. This lets people book without a Google account. It does not open the sheet itself to anyone.
3. Copy the web app address. It ends in `/exec`.
4. In this project open `docs/config.js`, press the pencil, and put the address between the quotes:

   ```js
   window.SAMAJ = { api: 'https://script.google.com/macros/s/.../exec' };
   ```
5. Press **Commit changes**. The app switches within a few minutes. To go back to the sample, empty the quotes.

Anyone can then see which times are taken, as they can on a notice board. Names, phone numbers and donations are only sent to someone with the admin code.

## Part 3. Before real members use it

In the **Settings** tab of the sheet:

- [ ] **Interac email**: where donations go. The app will not approve bookings without it.
- [ ] **Approval email**: the person who approves bookings.
- [ ] **Contact phone** and **Contact email**: what members see.
- [ ] **Member code** and **Admin code**: change them to your own. The admin code needs at least 8 letters or numbers.
- [ ] Events and Closed times tabs are up to date.
- [ ] Delete the test rows in the Bookings tab.
- [ ] Last of all, set **Test mode** to `OFF`. From then on, bookings are real.

**Test mode** has three settings. `ON` sends every email to the test email only. `TESTERS` lets friends and family try it: they get their own emails, each marked as a test that needs no money. `OFF` is for real bookings.

## Part 4. The codes

- Both codes are in the **Settings** tab of the sheet. Change one there at any time. Everyone who used the old code is asked again.
- Give the admin code only to people who should see donations and phone numbers.
- Leave **Member code** empty if anyone should be able to book without a code.
- The app asks for the code each time it is opened, and again after 10 minutes away from it.
- After 30 wrong codes the app stops accepting codes for 15 minutes.
- Never write a code, password or the sheet's link in this project.

## Part 5. Move the sheet to the mandir's Google account

1. Sign in to the mandir's Google account. Open the sheet with the old account's share link and choose **File > Make a copy**. The code is copied with it.
2. In the copy open **Extensions > Apps Script**, choose `setup`, press **Run**, and allow it. This adds what is missing and changes nothing already filled in.
3. Choose **Deploy > New deployment > Web app**. Set **Execute as** to **Me**, and access as in Part 2.
4. Put the new address in `docs/config.js`.
5. If the project has changed owner too, put `https://NEW-USERNAME.github.io/arya-samaj-app/img/` in **Picture address** in the Settings tab, so the pictures in the emails come from the new address.

## Starting from nothing

Make an empty Google Sheet, open **Extensions > Apps Script**, and create the files in `google/` with the same names (`Code`, `Admin`, `Index`, `Gutka`). Run `setup` once. It makes every tab and two new codes.
