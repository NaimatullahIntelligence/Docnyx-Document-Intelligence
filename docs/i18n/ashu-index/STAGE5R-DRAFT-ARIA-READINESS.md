# Stage 5R draft aria-labels — release-readiness check (draft) — DOCNYX — Documents Intelligence (Documents OS)

Check of the 15 draft `aria_labels.*` keys (command palette 6, photo editor 9) against the aria audit principles: label-in-name, landmark vs control, EN/AR parity. Proposals only; no draft key made final — feature confirmation stays with Chaandni/Lead. Nothing published. Film paused. Exact name lock without full stop; approved copy locks preserved; no new claim.

## Command palette (6 draft keys)

| Key | EN | AR | Finding |
| --- | --- | --- | --- |
| `aria_labels.command_palette_open` | Open command palette | فتح لوحة الأوامر | Ready. Icon/shortcut-triggered control name; if a visible "Commands" label exists, confirm label-in-name at integration |
| `aria_labels.command_palette_close` | Close command palette | إغلاق لوحة الأوامر | Ready. Pair with open; same verb pattern as merged menu labels |
| `aria_labels.command_palette_search` | Search commands | بحث في الأوامر | Ready as field label. Note merged `search.aria_label` lesson: keep on the input, not a button, or AR بحث/البحث mismatch returns |
| `aria_labels.command_palette_results` | Command results | نتائج الأوامر | Ready as listbox/group label (landmark-like), not a control name; do not put on a button |
| `aria_labels.command_palette_no_results` | No commands found | لم يتم العثور على أوامر | Status announcement, not a label: wire as live region text, not `aria-label`, or screen readers may never announce it |
| `aria_labels.command_palette_selected` | {command}, selected | {command}، محدد | Two proposals below |

Proposals for `command_palette_selected`:
1. Bidi: `{command}` is user/command text inserted into Arabic; isolate the inserted value at runtime (BIDI-AUDIT rule) so the Arabic comma stays after the command name.
2. Gender: محدد assumes a masculine command name. Proposal: `{command}، تم تحديده` still assumes masculine; safer neutral announcement: `تم تحديد {command}` ("{command} selected" as a clause, no agreeing adjective). EN unchanged. Draft proposal only.

## Photo editor (9 draft keys)

| Key | EN | AR | Finding |
| --- | --- | --- | --- |
| `aria_labels.photo_editor_controls` | Photo editor controls | عناصر التحكم في محرر الصور | Ready as group/toolbar label (landmark-like), not a control name |
| `aria_labels.photo_editor_crop` | Crop photo | اقتصاص الصورة | Ready if icon-only; if visible text exists it must start with the visible word (label-in-name), confirm at integration |
| `aria_labels.photo_editor_rotate_left` | Rotate left | التدوير إلى اليسار | Ready; see verb-form note |
| `aria_labels.photo_editor_rotate_right` | Rotate right | التدوير إلى اليمين | Ready; see verb-form note |
| `aria_labels.photo_editor_zoom_in` | Zoom in | التكبير | Ready; see verb-form note |
| `aria_labels.photo_editor_zoom_out` | Zoom out | التصغير | Ready; see verb-form note |
| `aria_labels.photo_editor_reset` | Reset photo edits | إعادة تعيين تعديلات الصورة | Ready. Distinct from merged `appearance.reset_button` — keep separate (canonical Group B aria rule) |
| `aria_labels.photo_editor_apply` | Apply photo edits | تطبيق تعديلات الصورة | Ready. Object named, so it cannot be confused with a general Apply |
| `aria_labels.photo_editor_cancel` | Cancel photo edits | إلغاء تعديلات الصورة | Ready. Object named, distinct from `common.cancel` — keep separate |

Verb-form note (proposal, low priority): Arabic control names here use verbal nouns (اقتصاص، التدوير، التكبير، التصغير، تطبيق، إلغاء), while merged-set button labels use direct forms. For icon-only controls verbal nouns are clear and consistent within this group; proposal is to keep them as a group rather than mix forms, and only revisit if visible text labels appear, at which point label-in-name decides.

## EN/AR parity

- All 15 keys present in both languages; placeholder sets identical (only `{command}`, in both).
- No pricing, privacy or launch claim in any label; product name not used, so name lock untouched.
- No label duplicates a merged-set string, so releasing them later creates no new canonical alias.

## Release conditions (unchanged)

1. Chaandni/Lead confirm command palette and photo editor surfaces exist as labelled.
2. Visible-text check at integration for label-in-name on crop/rotate/zoom and palette open.
3. `command_palette_no_results` wired as live-region status; `command_palette_results` and `photo_editor_controls` as group labels.
4. `{command}` bidi-isolated; selected-announcement proposal decided.
5. On release: keys move draft → final, counts updated, QA-CHECKLIST sections A, B, J re-run.
