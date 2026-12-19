# Setting up from nothing

1. Make an empty Google Sheet, open **Extensions > Apps Script**, and create the files in `google/` with the same names (`Code`, `Admin`, `Index`, `Gutka`).
2. Run `setup` once. It makes every tab and two new codes.
3. Fill in the **Settings** tab.
4. Choose **Deploy > New deployment > Web app**, **Execute as: Me**, **Who has access: Anyone**. This lets people book without a Google account. It does not open the sheet itself to anyone.
5. Put the web app address, which ends in `/exec`, between the quotes in `docs/config.js`.

The app's own address is in `src/build.py` and `google/Code.gs`. If the project is renamed or moves to another account, change both and run `python3 src/build.py`, then `python3 src/make_qr.py` with the new address for a new QR code.
