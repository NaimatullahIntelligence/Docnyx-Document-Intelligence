# better-auth-ui internals strings audit (Stage 9H)

Library localization defaults: 142 strings. Exact
dictionary matches: 26, now wired as a localization
override in Providers (auth callback/account/password
labels, settings account/cancel/delete/save labels),
following the interface language.

Remaining 116 library strings have no exact dictionary
key (error descriptions, callback bodies, settings
internals) and stay library English — documented, no
copy/Arabic invented, no force-fit. They wire when Ashu
copy for them is released.
