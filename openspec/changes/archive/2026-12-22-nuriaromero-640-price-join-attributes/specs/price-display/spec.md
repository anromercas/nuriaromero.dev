## ADDED Requirements

### Requirement: Prices are read by the real limits of tags and code

The price pass, the blog price check and the price tests SHALL end a tag at its first `>` outside a quoted attribute value. They SHALL read a `<code>` or `<pre>` as code only when it closes before another of the same name opens; otherwise what follows is visible text. The pass SHALL keep every tag and word once and in order, and a second pass SHALL change nothing. A price in code or in an attribute SHALL NOT make a check or a test fail.

#### Scenario: An attribute with «>» before a price

- **WHEN** a page is built with an image whose alternative text is `x > 300 €`, or a link whose title holds that text, next to a visible `300 €`
- **THEN** the attribute is identical to what was written, with its ordinary spaces, and the visible price holds U+00A0 between `300` and `€`

#### Scenario: The blog check with a price or a code tag inside an attribute

- **WHEN** a page under `dist/blog/` holds an attribute such as `x > 300 €` or `<code> 300 €`
- **THEN** the check does not report that attribute, and it still exits with code 1 and names the price when a visible price of the same page has an ordinary space before `€`, also between that attribute and a real code element

#### Scenario: A post whose only price is in code

- **WHEN** a published post has its only price in inline code, in a code block, in a table cell with code or in an attribute with `>`, and the price checks and tests run on the built site
- **THEN** none of them fails because of that price

#### Scenario: Broken markup

- **WHEN** a body with uppercase, crossed or unclosed tags, an unclosed code block or an unclosed attribute quote goes through the pass
- **THEN** the result differs from the input only in white space next to a price's `€`, and a second pass returns the same text

#### Scenario: Prices after an unclosed code block

- **WHEN** a body holds a `<pre>` or `<code>` that is never closed, then `300 €`, and later another code element that is closed
- **THEN** the pass joins that `300 €`, the check reports it when it has an ordinary space, and the closed code element is not changed

#### Scenario: One fix is undone

- **WHEN** only one of these is undone: the attribute reading in the pass, the attribute reading in the blog check, the text reader of the NRD-579 test or that of the NRD-592 test
- **THEN** at least one test fails
