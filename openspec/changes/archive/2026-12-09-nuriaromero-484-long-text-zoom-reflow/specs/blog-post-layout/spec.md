## ADDED Requirements

### Requirement: The post title breaks a word wider than the column

The post layout SHALL style the post title (`.post-title`) with `overflow-wrap: break-word` and without hyphenation, so that at 320 and 375 px with text at 200 % the title of any post, including one published later with a word wider than the viewport, is no wider than the viewport and reads in full without editing that post. At 100 % text a title that fits SHALL render as before.

#### Scenario: Current posts at 320 and 375 px

- **WHEN** QA opens every post at 320 and 375 px with text at 200 % and runs the reflow sweep
- **THEN** no post title is wider than the viewport and every word of it is visible, on several lines if needed

#### Scenario: The rule lives in the post layout, not in the posts

- **WHEN** the long-text reflow test reads the `.post-title` rule of `src/layouts/BlogPostLayout.astro`
- **THEN** it contains `overflow-wrap: break-word` and no `hyphens` declaration, and no post Markdown file is read or changed by the test
- **AND** the test fails on the layout before this change

#### Scenario: A future post with a very long word

- **WHEN** a post is published whose title has a word wider than 320 px with text at 200 %, and QA opens it at that size
- **THEN** the title is no wider than the viewport and reads in full, with no change to that post

#### Scenario: Post titles at 100 % unchanged

- **WHEN** QA compares posts before and after the change at 1280 and 375 px with text at 100 %
- **THEN** content, order and layout are the same
