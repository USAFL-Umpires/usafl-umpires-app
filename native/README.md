# USAFL Umpires, the phone app

The same screens as usaflumpires.com, wrapped for the App Store and Google Play with Capacitor. There is no separate app code: change the site, run `sync`, and both apps have it.

    cd native
    npm install
    npm run ios       # copies the site in, opens Xcode (needs the full Xcode app)
    npm run android   # copies the site in, opens Android Studio

- `scripts/www.mjs` copies the site into `www/`.
- `scripts/art.py` draws the icons and launch screens from the logo.
- App ID: `com.usaflumpires.hub`. It can't be changed after the first release.

## Before the first release

1. Apple Developer account ($99 a year) and Google Play account ($25 once), in USAFL's name.
2. In Supabase, Authentication, Sign In / Providers, Email: turn off "Confirm email", so a new account works straight away. A password reset link opens the website; people choose a new password there, then sign in to the app with it.
3. In-app account deletion. Apple requires it and it isn't built yet.
4. Replace the sample data. Apple rejects apps that show placeholder content.
5. Put the store links in `APP_LINKS` in `hub.js` once approved. "Get the app" then shows on Profile.
