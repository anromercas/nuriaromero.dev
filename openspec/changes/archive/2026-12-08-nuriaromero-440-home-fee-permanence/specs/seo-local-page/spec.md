## ADDED Requirements

### Requirement: The permanence answer is shared with the home

`seoLocal.faqs` SHALL contain "¿Hay una puesta en marcha separada o una permanencia?" answered "No se cobra una puesta en marcha independiente. Los planes se facturan mes a mes y las condiciones publicadas no establecen una permanencia contractual.", defined once in the site data and reused by the home FAQ, and the answer SHALL NOT refer to "esta página".

#### Scenario: Reworded permanence answer

- **WHEN** the answer of "¿Hay una puesta en marcha separada o una permanencia?" in `seoLocal.faqs` is read
- **THEN** it equals the text above, does not contain "esta página", and the question keeps its position among the 11 questions

#### Scenario: One source for both pages

- **WHEN** the permanence entries of `seoLocal.faqs` and of the home FAQ are compared
- **THEN** they are the same object read from one exported constant, and the FAQPage JSON-LD and `/ai/faq.json` of both pages carry the reworded answer
