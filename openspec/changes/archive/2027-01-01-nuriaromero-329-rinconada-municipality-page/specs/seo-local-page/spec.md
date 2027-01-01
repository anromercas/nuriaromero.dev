## MODIFIED Requirements

### Requirement: The La Rinconada NAP section opens with a direct answer

The NAP section "Consultora SEO en La Rinconada: dirección y teléfono" of `/seo-local-sevilla/` SHALL contain, right after its H2, one direct-answer sentence that contains "consultora SEO en La Rinconada" (or "consultor SEO en La Rinconada"). The municipality and the name in that sentence SHALL be read from the site data source, and the name, address and phone of the block SHALL keep coming from that source. The section SHALL hold a descriptive link to `/diseno-web-seo-la-rinconada/`, and the page title and H1 SHALL keep targeting Seville. Every other page that renders the NAP block, without an answer, SHALL hold no direct-answer paragraph.

#### Scenario: Direct answer names the consultora SEO en La Rinconada

- **WHEN** the section labelled `nap-title` of the built page is read
- **THEN** it holds one paragraph marked as a direct answer, placed before the address, whose text contains "consultora SEO en La Rinconada" or "consultor SEO en La Rinconada" and promises no position or result

#### Scenario: NAP comes from the site data source

- **WHEN** the address block of the section is read
- **THEN** it shows `SITE.name`, `SITE.address.full` and `SITE.phone` with the `tel:+${SITE.whatsapp}` link, and neither the page nor the component types the address, the phone or "La Rinconada" as a literal for the answer

#### Scenario: Other NAP blocks unchanged

- **WHEN** every page other than `/seo-local-sevilla/` that renders the NAP block is built (today `/`, `/contacto/`, `/automatizaciones/`, `/inteligencia-artificial/`, `/desarrollo-software-medida/`, `/diseno-web-sevilla/`, `/seo-para-ia/` and `/tienda-online-sevilla/`)
- **THEN** their NAP sections hold no direct-answer paragraph, and only `/diseno-web-sevilla/` differs from before, by its heading and link

#### Scenario: Approved heading and link to La Rinconada

- **WHEN** the section labelled `nap-title` of the built page, its title and its H1 are read
- **THEN** the H2 is "Consultora SEO en La Rinconada: dirección y teléfono", the section links `/diseno-web-seo-la-rinconada/` with descriptive text, and the title and H1 still name Sevilla
