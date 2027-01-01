## ADDED Requirements

### Requirement: The address section leads to the La Rinconada page

The address section of `/diseno-web-sevilla/` SHALL be headed "Dónde trabajo: dirección y teléfono" and SHALL hold a descriptive link to `/diseno-web-seo-la-rinconada/`. The page title and H1 SHALL keep targeting Seville.

#### Scenario: Approved heading and link

- **WHEN** the section labelled `nap-title` of the built page, its title and its H1 are read
- **THEN** the H2 is "Dónde trabajo: dirección y teléfono", the section links `/diseno-web-seo-la-rinconada/` with descriptive text, and the title and H1 still name Sevilla
