## ADDED Requirements

### Requirement: A saved measurement is checked for a one-month peak

`scripts/blog-topic-demand.mjs` SHALL take the volume of the calendar or idea, the date of the measurement and the measured months, and SHALL say that the demand does not hold when the mean of the measured months without the highest one is lower than half of that volume. It SHALL print one line in Spanish with the volume, the highest month, the mean of the rest and the date. It MUST NOT call any external service.

#### Scenario: Volume that comes from a peak

- **WHEN** it runs with volume 170, date 2026-12-12 and the months 1600, 50, 50 and 70
- **THEN** it reports that the demand does not hold, with 1600, the mean 57, 170 and 2026-12-12 in the line

#### Scenario: Volume that holds

- **WHEN** the mean of the months without the highest one is exactly half of the volume, or more
- **THEN** it reports that the demand holds

#### Scenario: No monthly data

- **WHEN** there is no volume, or there are fewer than two measured months
- **THEN** it reports that there are no monthly data to check, which is neither of the other two results
