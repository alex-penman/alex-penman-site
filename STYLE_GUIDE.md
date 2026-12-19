# Teacher Alex Online style guide

The public site and teacher dashboard share the design tokens in [assets/profile.css](assets/profile.css). The booking reset and base form styles live in [assets/booking.css](assets/booking.css).

## Colour

| Role | Token or colour | Use |
| --- | --- | --- |
| Page | `--paper` · `#f8f7f1` | Warm page background and neutral controls |
| Card | `--card` · `#fffefa` | Content cards and dialogs |
| Sage panel | `#f1f4eb` | Pricing and Availability |
| Highlight | `--rail` · `#e9eee4` | Current navigation and selected options |
| Text | `--ink` · `#172820` | Primary text |
| Secondary text | `--muted` · `#58675d` | Descriptions, labels and metadata |
| Actions | `--accent` · `#255746` and `--accent-dark` · `#15382d` | Links, primary actions and focus |
| Border | `--line` · `#dedfd4` | Subtle dividers and outlines |

Use muted blue for individual lessons and coral for group lessons. Pair the colours with text labels.

## Typography and controls

- Use upright Fraunces for the **Teacher Alex Online** wordmark and headings. Keep DM Sans for body text, buttons and form labels. Retain the existing language-specific font fallbacks.
- Use warm surfaces, thin borders and 12–16 px rounded corners for cards and dialogs. Use sage and an accent border to show a selected option.
- Keep controls keyboard accessible, retain a visible focus ring and use a minimum 44 px height for buttons and selectable rows.
- Use the shared modal surface and native dialog behaviour. Render visible option lists as styled rows when browser-native menus would override the site’s appearance.

## Time zones

Show a familiar city name with its date-specific GMT offset, such as **Sydney / Melbourne · GMT+11:00**. Keep the time zone identifier internally for daylight-saving calculations. Group cities that follow the same modern rules. Keep the device setting easy to restore and offer search for cities outside the short list.
