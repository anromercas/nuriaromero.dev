## ADDED Requirements

### Requirement: Project buttons say in Spanish which site they open

In both card designs, the button that opens the site of a project SHALL read «Visitar <site>», and the button that opens its code, when the project has one, SHALL read «Ver el código de <site>». `<site>` is the host of the project's own site without `www.`. The accessible name of each button SHALL be its visible text followed by «(se abre en una pestaña nueva)», so two projects never share a name.

#### Scenario: The button names the site it opens

- **WHEN** a visitor looks at the project cards of `/`, `/seo-local-sevilla/`, `/diseno-web-sevilla/`, `/tienda-online-sevilla/`, `/desarrollo-software-medida/`, `/portfolio/` or `/sobre-mi/`
- **THEN** the buttons read «Visitar arkadycelebraciones.es» and «Visitar adfsevilla.com», and each one opens the site it names
- **AND** no project button reads «Preview» or «Code»

#### Scenario: Each project has its own accessible name

- **WHEN** Chrome computes the names of the project buttons on those pages
- **THEN** they are «Visitar arkadycelebraciones.es (se abre en una pestaña nueva)» and «Visitar adfsevilla.com (se abre en una pestaña nueva)»

#### Scenario: A project that shows its code

- **WHEN** the site is built with a code link in both projects and Chrome reads the legacy cards of `/` and the ink cards of `/portfolio/`
- **THEN** the code buttons are named «Ver el código de arkadycelebraciones.es (se abre en una pestaña nueva)» and «Ver el código de adfsevilla.com (se abre en una pestaña nueva)»

### Requirement: Project buttons read whole with text at 200 %

In both card designs, the text of a project button that does not fit its line SHALL break into several lines, inside the address if needed, and the page MUST NOT scroll sideways because of it.

#### Scenario: Long addresses with text at 200 %

- **WHEN** those pages open at 320 and 375 px with text at 200 %, with and without code links
- **THEN** the whole visible text of every project button is inside the button, the button is inside the viewport, and the page does not scroll sideways

## MODIFIED Requirements

### Requirement: Project cards can render in the ink world

The real proof section SHALL accept an opt-in ink variant for its project cards that shows the same published projects (title, description, technologies, real screenshot and link) in the ink world: screenshots with 0.9rem corners, no shadows, hairline borders and an asymmetric layout. Without the option, the project cards SHALL keep the legacy look: screenshots with shadow and hover motion, tags with their icon, and links drawn as buttons with an icon.

#### Scenario: Ink cards on request

- **WHEN** a page renders the real proof section with the ink variant
- **THEN** the project cards use the ink surfaces and hairlines, the screenshots have 0.9rem corners and no shadow, and the cards do not form a grid of identical tiles

#### Scenario: Default unchanged

- **WHEN** a page renders the real proof section without the option
- **THEN** its project cards keep the shadowed screenshot, the tags with icon and the links drawn as buttons with an icon, and use none of the ink surfaces

#### Scenario: Same content in both variants

- **WHEN** the same projects render in both variants
- **THEN** both show the same project titles as h3, descriptions, screenshot alternative texts and links
