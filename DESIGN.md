# Grammar handbook design decisions

Scope: `/grammar?view=handbook` and `/grammar/handbook/[slug]`. Other screens retain their existing design.

The user selected Evon UX/UI option A on 2026-11-12: illustrated library cards and a dedicated reading page with a contents sidebar. Their additional requirement is to reduce overload and help learners recall the material.

- Reuse the app's Inter font, emerald brand, light/dark tokens in `src/styles/tokens.css`, Tailwind v4 and existing Button, Card, Badge, Input, Select and Pagination components.
- Keep the existing app navigation and header. Reading containers cap at 1280px; detail contents use a 210px sidebar at desktop width and an inline contents grid on smaller screens.
- All three Grammar tabs share the same “Ngữ pháp tiếng Anh” header, description, tab labels, button styles and page padding, as requested in the user's reference screenshot. The handbook starts with filters and cards, without a separate large introductory banner or a different container width. The 1280px reading cap applies to structure detail pages only.
- Put the real definition next to the article title. Present the diagram and the key rule together; avoid repeating the definition in the next section.
- Formula forms use native, keyboard-accessible disclosure controls. Initially show the first form and one example; retain all other forms and examples behind clearly labeled controls.
- Provide English examples with Vietnamese translations. Highlight only phrases supplied by the content, including discontinuous highlights such as `Does ... cover`.
- Use accurate timeline diagrams for the three explicitly supported tenses; other articles visualize their actual formula. Do not apply the present-simple timeline to unrelated grammar. Existing photographs are supplementary; grammar meaning comes from the diagram and text.
- The handbook is for lookup only. Replace recall questions with a link to the existing Grammar Practice workspace. Store explicit reviewed topic codes in `grammar_points.practice_links`; resolve them on the server, never by similar titles or matching CEFR levels.
- One matching topic opens directly; multiple matching forms show their exact scopes for the learner to choose. Missing mappings remain unavailable. Keep practice unlocking rules, graded results and history in the existing practice flow.
- Preserve a return link from a practice session to the originating theory only after checking that the session topic belongs to its current stored mapping. Keep the handbook filters when returning.
- Preserve search/category/CEFR/page when returning from an article. Search accepts Vietnamese without accents. Show all categories present in the API, including `PASSIVE`, rather than hard-coding a partial filter list.
- Hide the floating actions dock below desktop width while reading the handbook so it cannot cover the text. Other routes retain their existing dock behavior.
- Reuse the public grammar catalog for theory content. The authenticated gateway resolves reviewed links against current practice topics and starts a normal topic-specific session, with an idempotency key shared between both CTA positions.

See `docs/grammar-handbook-review.md` for validation, comparisons and remaining content limitations.
