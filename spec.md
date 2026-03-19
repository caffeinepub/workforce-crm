# WorkForce CRM

## Current State
The app has a single login page with one "Sign in with Internet Identity" button. After login, the role is determined automatically (first login = admin, subsequent logins = employee or pending). There is no visual separation between admin and employee entry points.

## Requested Changes (Diff)

### Add
- A landing page with two distinct login buttons: "Admin Login" and "Employee Login"
- Each button triggers Internet Identity login but stores the user's intended role (admin vs employee) in session/local storage
- After login, the app routes to the correct dashboard based on actual role (not just intent) -- intent is only used for UX messaging

### Modify
- Login page replaced with a new landing page that has two entry point cards
- The landing page clearly explains what each role can do

### Remove
- Single generic login button replaced by two role-specific buttons

## Implementation Plan
1. Update `LoginPage` to show two cards: "Admin Panel" and "Employee Portal", each with their own login button
2. Store login intent (admin/employee) in localStorage before triggering Internet Identity login
3. After login, the existing role detection logic in App.tsx remains unchanged -- actual role still determined by backend
4. Show appropriate messaging based on intent vs actual role if there is a mismatch
