## MODIFIED Requirements

### Requirement: The contact form behaviour does not change

The contact form SHALL keep its markup, fields, names, ids, required flags, consent text, privacy link, honeypot and Formspree submission; only its styling and the notice of a failed send MAY change.

#### Scenario: Markup identical except classes

- **WHEN** the form component source is compared with its baseline ignoring class attributes
- **THEN** no difference is reported
- **AND** the baseline differs from the one before this change only in the failed-send notice and the imports it needs

#### Scenario: Submission states still work

- **WHEN** a visitor submits the form with valid data and with invalid data
- **THEN** the success state (with the review invite) and the validation errors appear exactly as before

## ADDED Requirements

### Requirement: A failed send says so and offers another way to write

When a send fails, the form SHALL show «Tu mensaje no se ha enviado. Inténtalo de nuevo o escríbeme por WhatsApp o por correo.», linking WhatsApp and the email address from site data, until the visitor presses send again. It SHALL announce the notice to screen readers on every failure and keep what the visitor wrote. The notice MUST NOT show codes or texts of the service, and the console MUST NOT receive personal data.

#### Scenario: The service answers with an error

- **WHEN** a visitor sends valid data and the service answers with an error status and an error text
- **THEN** the notice is visible with a WhatsApp link and an email link that match the site data
- **AND** neither the status code nor the text of the service is visible on the page

#### Scenario: There is no connection

- **WHEN** a visitor sends valid data and both the first and the automatic second request fail to connect
- **THEN** the same notice with the same two links is visible

#### Scenario: What was written stays and can be sent again

- **WHEN** a send has failed
- **THEN** every field and the consent box keep their values and the send button is enabled with its usual text
- **AND** pressing it again sends the same data

#### Scenario: Repeated failures are announced each time

- **WHEN** a send fails twice in a row
- **THEN** each time the notice enters, as new content, an alert region that was already on the page
- **AND** the notice is out of that region for at least one painted frame between the two failures

#### Scenario: A send after a failure succeeds

- **WHEN** a send fails and the next one succeeds
- **THEN** the notice is gone and the confirmation «✅ ¡Mensaje enviado correctamente! Te responderé en breve.» and the review invite appear, with the form emptied

#### Scenario: The notice stays while the visitor edits

- **WHEN** a send has failed and the visitor changes any field
- **THEN** the notice and its two links stay visible
- **AND** they go away when the visitor presses send again

#### Scenario: The WhatsApp link keeps the form

- **WHEN** a send has failed and the visitor opens the WhatsApp link of the notice
- **THEN** it opens in a new tab, its accessible name ends with «(se abre en una pestaña nueva)» and the form keeps what was written

#### Scenario: The console holds no personal data

- **WHEN** the service answers with an error whose text repeats the email of the visitor
- **THEN** the console shows the status code and not that text
