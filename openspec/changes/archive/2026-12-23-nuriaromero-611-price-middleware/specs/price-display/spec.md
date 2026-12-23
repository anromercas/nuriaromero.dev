## ADDED Requirements

### Requirement: The price pass keeps every response valid

The price pass SHALL change only responses that have content and declare the HTML type. Any other response SHALL be returned as it came, with the same status, headers and content. A changed page SHALL keep its status and headers, except its declared size, which MUST equal the size in bytes of the content sent. The pass SHALL NOT add a declared size to a page that had none.

#### Scenario: A response with no content

- **WHEN** a response with no content and status 200, 204, 301 or 304 goes through the pass, whether or not it declares the HTML type
- **THEN** it comes out as it went in, with no error, no content and no new header

#### Scenario: A page that declares its size

- **WHEN** an HTML page that holds `399 €` and declares its size goes through the pass
- **THEN** the declared size equals the number of bytes of the page with the joined price

#### Scenario: A page that does not declare its size

- **WHEN** an HTML page that holds `399 €` and declares no size goes through the pass
- **THEN** the price is joined and the response still declares no size

#### Scenario: HTML pages inside and outside the blog

- **WHEN** a service page and a blog post that hold `399 €` go through the pass
- **THEN** both come out with `399\u00a0€`, and keep their status and every header except the declared size

#### Scenario: Content that is not HTML or does not declare its type

- **WHEN** a JSON response, or a response with content and no declared type, holds `399 €` and goes through the pass
- **THEN** it comes out unchanged, with an ordinary space and the same status and headers
