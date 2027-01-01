## MODIFIED Requirements

### Requirement: The La Rinconada NAP section opens with a direct answer

The NAP section of `/seo-local-sevilla/`, headed "Consultora SEO en La Rinconada: dirección y teléfono", SHALL open with one direct-answer sentence naming the "consultora SEO en La Rinconada" (or "consultor"), SHALL show the name, address and phone from the site data source, and SHALL link `/diseno-web-seo-la-rinconada/`. The page title and H1 SHALL keep targeting Seville. Other NAP blocks SHALL hold no direct answer.

#### Scenario: Direct answer names the consultora SEO en La Rinconada

- **WHEN** the section labelled `nap-title` of the built page is read
- **THEN** it holds, right after its H2, one paragraph marked as a direct answer, one sentence placed before the address, whose text contains "consultora SEO en La Rinconada" or "consultor SEO en La Rinconada" and promises no position or result

#### Scenario: NAP comes from the site data source

- **WHEN** the address block of the section is read
- **THEN** it shows `SITE.name`, `SITE.address.full` and `SITE.phone` with the `tel:+${SITE.whatsapp}` link, and neither the page nor the component types the address, the phone or "La Rinconada" as a literal for the answer, whose municipality and name are read from the site data source

#### Scenario: Other NAP blocks unchanged

- **WHEN** every page other than `/seo-local-sevilla/` that renders the NAP block is built (today `/`, `/contacto/`, `/automatizaciones/`, `/inteligencia-artificial/`, `/desarrollo-software-medida/`, `/diseno-web-sevilla/`, `/seo-para-ia/` and `/tienda-online-sevilla/`)
- **THEN** their NAP sections hold no direct-answer paragraph, and only `/diseno-web-sevilla/` differs from before, by its heading and link

#### Scenario: Approved heading and link to La Rinconada

- **WHEN** the section labelled `nap-title` of the built page, its title and its H1 are read
- **THEN** the H2 is "Consultora SEO en La Rinconada: dirección y teléfono", the section links `/diseno-web-seo-la-rinconada/` with descriptive text, and the title and H1 still name Sevilla
