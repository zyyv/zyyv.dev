---
name: zyyv-interaction-sounds
description: Review Cuelume feedback when editing interactive UI in the main site, Photos, or the shared UI layer. Keep interactions silent by default and add sound only when it confirms an important action or result.
---

# zyyv.dev interaction sounds

## Keep routine interactions silent

- Leave hover, focus, ordinary links, page arrivals, dialog open and close, media playback controls, and repeated controls silent. A visible hover style does not call for a sound.
- Keep movement silent from start to finish, including scrolling, swiping, dragging and releasing, panning, pinching, and zooming. This applies to wheel, pointer, touch, keyboard, and control-button paths. Projects canvas movement and photo browsing are examples.
- Leave passive work and no-ops silent. Initial render, background fetches, automatic pagination, and focus changes do not need audio feedback.

## Use sound for a clear purpose

1. Review the action and what sound would help the user notice. Existing opt-in examples are the theme switch, the Photos view switch, and the Projects layout switch. Use `data-cuelume-toggle="toggle"` on the actual native button for a deliberate mode change.
2. For an explicit action with a meaningful outcome, play `success` or `error` after the outcome is known. Examples include copying a link or value, submitting a comment, and explicitly retrying a failed request. Use a single cue per action and keep the corresponding visual feedback.
3. For an action with an opted-in cue, verify that pointer and keyboard activation play it once. Native buttons already turn keyboard activation into a click. If a separate shortcut performs the same action, share the action handler when practical and keep key repeats silent.

## Nuxt implementation

- Each app binds Cuelume in its existing `app/plugins/interaction-sounds.client.ts` and sets volume to `0.42`. Use the existing Web Audio integration. Avoid restoring global route hooks or adding another audio engine or sound assets for UI feedback.
- Keep `play()` inside intentional user-action handlers or client-only code. For async actions that can outlive their view, use the existing lifecycle guard where applicable.
- Keep components silent by default. Put any opt-in cue at the control or action that owns it. Avoid adding both a declarative cue and an imperative result cue to the same action.
- Keep hover styling device-gated with the fine-pointer media query or UnoCSS `@hover` variants. Preserve the browser's keyboard focus indicator.

Run the repository lint and type checks after changing UI code. Recheck the edited surfaces for residual hover, gesture, and route cues, including sound calls in shared handlers.
