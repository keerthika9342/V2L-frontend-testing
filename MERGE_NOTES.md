# Merge notes: main + keerthi (user frontend)

Base: main (cookie + CSRF login, E-Sevai guide, secure previews, back buttons, Leaflet map, i18n, Docker).
Added from keerthi: Games pages and routes (old /app/events links redirect), geography API,
challenge Accept/Reject in notifications, referrer name and area on registration.

## Not carried over
- Token/localStorage login.
- Google Translate switcher (nginx.conf's Content-Security-Policy blocks the external script).
- Landing map showing leader/member names and phone numbers (backend no longer sends them).

## Other fixes
- Type errors already present in keerthi's Games pages.
- Landing "Create Team" button now opens /app/games/create.
- Games pages do not yet have main's PageBackButton.
