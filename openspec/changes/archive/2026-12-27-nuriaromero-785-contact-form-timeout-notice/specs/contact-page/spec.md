## MODIFIED Requirements

### Requirement: The contact form behaviour does not change

The contact form SHALL keep its markup, fields, names, ids, required flags, consent text, privacy link, honeypot and Formspree submission; only its styling, the notice of a failed send and the notice of a send with no answer in time MAY change.

#### Scenario: Markup identical except classes

- **WHEN** the form component source is compared with its baseline ignoring class attributes
- **THEN** no difference is reported
- **AND** the baseline differs from the one before this change only in the text of the notice of a send with no answer in time

#### Scenario: Submission states still work

- **WHEN** a visitor submits the form with valid data and with invalid data
- **THEN** the success state (with the review invite) and the validation errors appear exactly as before

## ADDED Requirements

### Requirement: A send with no answer in 20 seconds says so

When 20 seconds pass from the press of send with no answer, counting the automatic second request, the form SHALL stop showing «Enviando…» and show «No he podido confirmar que tu mensaje haya llegado. Puedes enviarlo otra vez o escribirme por WhatsApp o por correo.», linking WhatsApp and the email address from site data, until the visitor presses send again. It SHALL announce it to screen readers every time and keep what the visitor wrote.

#### Scenario: The service does not answer

- **WHEN** a visitor sends valid data and 20 seconds pass with no answer
- **THEN** the button shows its usual text and the notice is visible with a WhatsApp link and an email link that match the site data
- **AND** the text of the failed-send notice is not visible

#### Scenario: One deadline for both requests

- **WHEN** the first request fails to connect after 12 seconds and the automatic second request gets no answer
- **THEN** the notice appears 20 seconds after the press, not 20 seconds after the second request

#### Scenario: What was written stays after the deadline

- **WHEN** the deadline has passed
- **THEN** every field and the consent box keep their values and the send button is enabled
- **AND** pressing it again sends the same data, with a new deadline of 20 seconds

#### Scenario: Repeated deadlines are announced each time

- **WHEN** the deadline passes in two sends in a row
- **THEN** each time the notice enters, as new content, an alert region that was already on the page, with this text and not the one of a failed send
- **AND** the notice is out of that region for at least one painted frame between the two

#### Scenario: An answer in time shows the usual result

- **WHEN** the service answers just before 20 seconds, with a success or with an error status
- **THEN** the usual confirmation or the failed-send notice appears
- **AND** the text of this notice is not visible then nor after the 20 seconds pass

#### Scenario: The notice stays while the visitor edits or opens WhatsApp

- **WHEN** the deadline has passed and the visitor changes any field or opens the WhatsApp link
- **THEN** the notice and its two links stay visible, WhatsApp opens in a new tab and the form keeps what was written
- **AND** the notice goes away when the visitor presses send again

### Requirement: An answer after the deadline changes nothing

Once the notice of a send with no answer in time is due, any later result of that send SHALL be ignored: it MUST NOT change the notice, the form or a newer send, MUST NOT start another request and MUST NOT count as a correct send in analytics.

#### Scenario: A late success

- **WHEN** the deadline has passed and the service then answers with a success
- **THEN** the notice stays, the form keeps what was written, no confirmation or review invite appears and no correct send is reported to analytics

#### Scenario: A late connection failure

- **WHEN** the deadline has passed while the first request was pending and that request then fails to connect
- **THEN** no automatic second request is made and the notice stays

#### Scenario: A late answer during a new send

- **WHEN** the visitor has sent again after the notice and the answer of the earlier send arrives while the new one is pending
- **THEN** the form keeps showing «Enviando…» and only the result of the new send is shown and counted
