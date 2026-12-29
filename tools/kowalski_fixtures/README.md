# Two programs in the older syntax, kept for the tests

`underground.lps` and `fox_crow.lps` were the first versions, in the older,
Prolog-like syntax, of two examples of `examples/collections/kowalski-book/`.
The examples are now written in Logical English for LPS, and differ from these.
Four gates use these files: `tools/story_test.pl`, `tools/scene_test.pl`,
`tools/sandbox_test.pl` and `tools/lps_to_le_test.pl`. The last one also reads
the `.wording` files, which give the converter its words.
