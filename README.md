# BeeSport · Sport Facility Booking (BINUS)

Local web app for booking the BINUS Multifunction Hall (badminton, basketball, gym).
PDM final project, Group 11. Runs fully on your laptop: no server and no database to install.

## Run it on Windows

1. Install **Node.js 20 or newer (LTS)** from https://nodejs.org (keep the default options).
2. Open this folder (`beesport-web`) in File Explorer, click the address bar, type `cmd` and press Enter.
3. In the window that opens, run:

   ```
   npm install
   npm run dev
   ```

4. The browser opens **http://localhost:5173**. If it does not, open that address yourself.
5. To stop, press `Ctrl + C` in the command window.

`npm install` is needed only the first time. Next time just run `npm run dev`.

## Demo accounts

All passwords are `beesport`. On the sign-in page you can also click a role to fill the form.

| Role | Email |
| --- | --- |
| Member (Student) | dhesaja@binus.ac.id |
| Sports Facility Administrator | admin.sport@binus.edu |
| Facility Manager | manager.sc@binus.edu |

Also try `kevin.f@binus.ac.id` (suspended) to see the account-status check.

Data is saved in your browser. **Profile > Reset demo data** brings back the sample data.

## What each role can do (the 21 functions)

| Function (IPO chart) | Where in the app |
| --- | --- |
| loginUser, validasiStatusUser, logout | Sign-in page, log-out button in the sidebar / profile |
| cekJamOperasional, cekKetersediaanFasilitas, displayJadwalHarian | Member: Check Availability (weekly timetable), dashboard "Today's availability" |
| buatPemesanan, validasiPemesanan | Member: pick slots, fill the booking form, Confirm booking (rules are checked) |
| detailPemesanan, displayBuktiPemesanan | Booking Proof page with QR code, Print and Download PDF |
| batalkanPemesanan | My Bookings > Cancel (closes 2 hours before the slot) |
| riwayatPemesanan | My Bookings: Upcoming, History, Cancelled tabs with filters |
| kirimNotifikasi | Notifications page for every role (booking, cancel, closure, validation) |
| perbaruiKetersediaan | Slots update right after any booking, cancellation or closure; past bookings complete automatically |
| kelolaDataUser | Admin: Manage Users (add, edit, suspend, export CSV) |
| kelolaFasilitas, kelolaJadwalOperasional | Admin: Facility & Schedule (open/close hall, opening hours, booking rules, closures) |
| kelolaDataPemesanan, kelolaCatatanPemesanan | Admin: Booking Records (confirm pending, mark completed, cancel, admin note, export) |
| hitungPemakaianFasilitas, ambilPemesananHarian, laporanHarian, laporanBulanan, eksporLaporan | Manager: Reports (Daily / Monthly, utilization, peak hour, export PDF and Excel) |

## Other commands

- `npm run build`: production build into `dist/` (also type-checks).
- `npm run preview`: serve the built version at http://localhost:4173.

## For Claude Code

`CLAUDE.md` explains the structure and design rules. The skills this project was built with
are not included in this repository (the app does not need them): taste-skill (`design-taste-frontend`), unslop, ui-ux-pro-max (+ design-system, ui-styling),
superpowers, a web subset of ECC, and i-have-adhd (turn on with `/i-have-adhd`). Each keeps its own licence.
