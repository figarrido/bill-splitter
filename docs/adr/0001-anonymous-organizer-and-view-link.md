# Organizers sign in anonymously; participants get a read-only view link

Bills must be usable with no sign-up, yet today anyone can read, change or delete any bill: every row-level policy is open and the app never checks who is asking. We decided that whoever creates a bill is signed in with Supabase anonymous sign-in and becomes its Organizer; row-level policies let only that user change the bill. Participants open a separate view link that needs no session and can change nothing. When an Organizer later signs up, the anonymous user becomes permanent with the same id, so their bills carry over and keeping a history needs no migration.

## Considered Options

- **Secret edit link plus view link, no auth**: simplest, but the database cannot tell an Organizer from a stranger, so the protection would live only in app code, and claiming bills on sign-up would need extra work.
- **Accounts required from the start**: rejected; having to sign up before splitting a bill at the table is exactly the friction the product avoids.

## Consequences

- A bill can be edited only from the browser that created it until the Organizer signs up; clearing browser data loses edit access, while the view link keeps working.
- Anonymous sign-ins can be abused to create users in bulk, so sign-in is protected by a CAPTCHA.
