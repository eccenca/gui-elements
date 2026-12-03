# Changelog

All notable changes to this project will be documented in this file.

The format is based on [Keep a Changelog](http://keepachangelog.com/) and this project adheres to [Semantic Versioning](http://semver.org/).

## [Unreleased]

### Added

- `<SilkActivityControl />`, `<ActivityExecutionErrorReportModal />`
    - support `aria-label` and `aria-labelledby` for naming activity error report dialogs without a visible title
    - support `fullScreenTogglerTexts` to set localized texts for the full screen toggler of the error report dialog
- `<SimpleDialog />`
    - `fullScreenTogglerTexts` property: sets the texts of the full screen toggler for the `maximize` and `minimize` state, used as `title` and accessible name of the button
- `<SuggestField />` accepts `searchContextKey` to refresh suggestions when the search context changes.
- `<ContextMenu />`
    - `menuProps` property: forwards properties to the included `<Menu />`, e.g. additional `aria-*` attributes, the role is set via the `role` property of `<ContextMenu />`
- `<MultiSuggestField />`
    - `texts` property: sets localized texts for the no results option, the option to create a new item, the clear and options buttons, the remove buttons of the tags, and the screen reader announcements of selection changes

### Changed

- `<SimpleDialog />`
    - the full screen toggler has an accessible name and a `title` now, the default texts are "Show in full screen" and "Exit full screen", use `fullScreenTogglerTexts` to localize them
- `<SilkActivityControl />`, `<ActivityExecutionErrorReportModal />`
    - error report dialogs without title, `aria-label` and `aria-labelledby` get a fallback accessible name, `translate("showErrorReport")` in `<SilkActivityControl />` and "Activity execution error report" in `<ActivityExecutionErrorReportModal />`
    - the error report dialog uses the full screen toggler of `<SimpleDialog />` instead of an own implementation
- `<Modal />`
    - the elements referenced by `aria-labelledby` are checked for existence when the modal is opened, invalid references are reported as console warning and removed from `aria-labelledby`
    - if none of the elements referenced by `aria-labelledby` exists then a given `aria-label` is used as fallback, without `aria-label` the `role` and `aria-modal` attributes are removed
- `<SimpleDialog />`, `<AlertDialog />`
    - the intent state is also used as `aria-label` fallback if none of the elements referenced by `aria-labelledby` exists
- `<Menu />`
    - `role` property: `menu` (default), `navigation`, `list`, `listbox`, `none` or `presentation` get special support, other ARIA roles are set as they are
        - `navigation` is rendered as `list`, the `nav` wrapper must be added by yourself
    - sets `roleStructure` of `<MenuItem />` children automatically according to the `role` if it is not given, otherwise a console warning is emitted if it does not fit
    - emits a console warning if an explicitly set `role` of a `<MenuItem />` child does not fit to its (explicitly or automatically set) `roleStructure`
    - sets `role="listitem"` (lists) or `role="none"` (listboxes) on `<MenuDivider />` children, and `aria-hidden` if the divider has no `title`; explicitly set values are kept, except `role="separator"`
- `<MenuDivider />`
    - accepts all attributes of the `li` element, e.g. `role` and `aria-hidden`
- `<MenuItem />`
    - forwards its `ref` to the `li` element
    - `roleStructure` property is documented and recommended, it is checked against the `role` of the parent `<Menu />` and may become mandatory in a future version
- `<ContextMenu />`
    - `role` property: `menu` (default) or `listbox`, forwarded to the included `<Menu />` and used for `aria-haspopup` of the toggler
        - it always defines `aria-haspopup`, a `popupKind` given via `contextOverlayProps` is ignored
- `<ContextOverlay />`
    - `popupKind` property: sets `aria-haspopup` of the target element, it should match the role of the overlay content, e.g. `PopupKind.MENU` or `PopupKind.LISTBOX`
    - the target element gets `aria-haspopup="false"` by default, before it was always `aria-haspopup="menu"` (Blueprint default), set `popupKind` explicitly if the overlay displays a menu
    - an `aria-haspopup` set directly on the target element is kept and takes precedence over `popupKind`
- `<MultiSuggestField />`
    - keyboard interaction follows the [WAI-ARIA combobox pattern](https://www.w3.org/WAI/ARIA/apg/patterns/combobox/#keyboardinteraction): `Tab` and `Shift+Tab` only move the focus, they do not select the active option or create a new item from the query anymore, use `Enter` for it
    - the input element is a `combobox` with `aria-haspopup="listbox"`, `aria-autocomplete="list"` and `aria-controls` referring to the options list, tests that look for a `textbox` need to be adjusted
    - the options list is a `listbox`, the active option is referenced via `aria-activedescendant`, selected options are marked via `aria-selected`
    - the clear button, the options toggler and the remove buttons of the tags have accessible names now, and selection changes are announced via a `status` live region, all texts can be set via `texts`
    - if a custom `itemRenderer` returns a `<MenuItem />` directly then `roleStructure="listoption"`, the option ID and the keyboard handling are added automatically
- `<Select />`
    - The clear action shows `onClearanceText` as native `title` instead of a `Tooltip`.
    - If not filterable, the focusable combobox renders its default target without a button, and hides focusable elements of custom `children` from the Tab order and screen readers.
    - The options list is a `listbox` and the combobox refers to the active option via `aria-activedescendant`, using the `id` that is passed to `itemRenderer`. A custom `itemRenderer` must render valid options, otherwise the reference points to nothing or to an element without the `option` role:
        - Use `roleStructure="none"` and set `role="option"`, `id`, `aria-selected` (from `modifiers.active`) and `tabIndex={-1}` on the `<MenuItem />`, see the `Default` story. With `roleStructure="listoption"` Blueprint puts the `id` on the inner element instead of the option.
        - Options must not contain interactive elements, e.g. buttons or links. If this cannot be avoided, remove the listbox role via `menuProps={{ role: undefined }}`.
- `<SuggestField />`, `<CodeAutocompleteField />`
    - The suggestions are displayed as `listbox` with `option` elements instead of a `menu`. A custom `itemRenderer` of `<SuggestField />` should return a `<MenuItem />` with `roleStructure="listoption"`, without interactive content.
    - The suggestions list of `<CodeAutocompleteField />` gets the accessible name "Suggestions", it is not translatable yet.
- `<SuggestField />` passes `isCurrent` to `onSearch` and `loadMoreResults`. After awaiting a response, update caller-owned state only if `isCurrent()` returns `true`.
    - This is technically a breaking change, but it is released as a minor version because only edge cases are affected: callbacks that use a second parameter of their own (it now receives `isCurrent`), and code that calls `onSearch` or `loadMoreResults` of `SuggestFieldProps` directly (it must now pass `isCurrent`). Callbacks that only use the search value need no change.

### Deprecated

- `<MultiSuggestField />`
    - `noResultText` property: use `texts.noResults` instead
    - `newItemCreationText` property: use `texts.createNewItem` instead, it gets the query and returns the whole option text

### Fixed

- Misused `menu` roles in selection popups and overlays
    - `<CodeAutocompleteField />` and `<SuggestField />` expose their suggestions as `listbox` with `option` elements, see "Changed"
    - `<ContextOverlay />` targets do not announce a menu anymore if the overlay displays no menu, see "Changed"
    - the appearance configuration menu of `<CodeEditor />` uses the `menu` role instead of `listbox`
    - the tools popups of React Flow nodes and handles (`<NodeTools />`, `<HandleTools />`) keep announcing their menu via `popupKind`
- `<CodeAutocompleteField />`
    - keeps the surrounding dialog open when Escape dismisses suggestions.
    - keeps validation errors in sync during editing and autocomplete, and avoids spurious `onChange` calls for equivalent line endings during multiline reinitialization
- `<MultiSuggestField />`
    - `Escape` closes the options list and returns the focus to the input element
    - `Enter` and `Space` on a focused option toggle its selection, `Enter` on a focused tag removes it
    - remove buttons of the tags have individual accessible names instead of the same name for all tags
    - the query is preserved and the options list stays open when existing options are selected or deselected, unless `clearQueryOnSelection` is set
    - creating a new item with `Enter` clears the query and keeps the options list open
    - created options are merged with remote results and with selected items fed back as `items` without duplicates
    - the loading state ends when the query is cleared, late results of outdated queries are ignored
    - `Enter` does not create a new item from the query anymore if `isValidNewOption` returns `false` for it
- `<FieldItem />`
    - Clicking a label focuses its control when a native label association is not available, e.g. for CodeEditor.
    - An explicit `labelProps.htmlFor` that refers to an input element of the field item selects the connected input element.
        - Helper text and message are connected to this input element via `aria-describedby`, not always to the first one.
    - A label ID added to `aria-labelledby` by the field item is removed again if the label or the connected input element changes, also if the label ID is set by the application.
    - If the input element already has an `aria-labelledby` of the application, the label ID is put in front of it, because that `aria-labelledby` would overrule the native connection via `for`.
- `<Select />`
    - Restore keyboard navigation for non-filterable Select.
        - Restore predictable Enter, arrow key, Escape, and Tab behavior, with a visible focus indicator.
    - Keep focus on the combobox and expose the active option to screen readers.
    - Keep the clear action reachable with Tab and Shift+Tab and support clearing with Enter or Space without opening the options.
    - Expose the clear action as a button named by `onClearanceText`, and as disabled if the Select is disabled.
    - Prevent any interaction with the clear action of a disabled Select.
    - Without `fill`, the wrapper element used for `wrapperProps` and test IDs is displayed inline, like the Select itself.
- `<NodeContent />`
    - restore the saved height of vertically resized nodes, including sticky notes, while honoring configured resize limits
- `<SuggestField />`
    - ignores stale search and pagination results and prevents overlapping page requests.
- `<CodeEditor />`
    - keeps dialogs open when Escape releases Tab for keyboard navigation, the navigation hint is shown only when the editor captures Tab
    - preserve the editor height when disabled
    - apply callback, extension, and appearance changes in place, including `multiline` changes in `<ExtendedCodeEditor />`
    - preserve intent and disabled styling across focus and theme changes
- `<Depiction />`
    - inline SVG images with `resizing="contain"` get `preserveAspectRatio="xMidYMid meet"` instead of an empty attribute
- `<Markdown />`
    - rehype plugins are no longer accumulated in a module-level list on every render

## [26.2.1] - 2026-11-02

### Fixed

- resolution for package `@ungap/structured-clone` was set to `v1.3.1` because it was the source why Wiz and Trivy scanners detected vulnerability issues for the gui elements package

## [26.2.0] - 2026-10-05

### Added

- `<CodeEditor />`
    - documents the built-in Escape then Tab sequence for moving focus out of the editor when Tab is configured to indent
    - shows a compact keyboard navigation hint in a bottom CodeMirror panel when Tab is configured to indent
    - `keyboardHint` accepts a custom string or element for localized instructions, the default instruction is marked as English
- `<Switch />`
    - `noDrag` property: adds the `nodrag` class to the Switch element. Default: `true`
- `<Markdown />`
    - `cutOff` property: sets the maximum number of raw Markdown characters to render
- `<Label />`
    - `hidden` property: label is not displayed but stays accessible for screen readers and keyboard navigation
- `<FieldItem />`
    - label, input element, helper text and message are connected to each other automatically now
        - each part without an own `id` gets one based on a unique ID of the field item
        - the label refers to the input element via `for`, or via `aria-labelledby` on the input element if the label is not displayed as `label` element
            - an already set `for` is only kept if it refers to the ID of an input element of the field item, e.g. to a second input element
        - helper text and message are referred by the input element via `aria-describedby`
        - `input`, `textarea`, `select`, the toggle button of `<Select />` and the editable area of `<CodeEditor />` are supported as input element
            - input elements that cannot be referenced by `for`, e.g. the editable area of the code editor, are connected via `aria-labelledby`
            - parts that are created after the field item was mounted, e.g. by the code editor, are connected as soon as they exist
        - already set `id` values and connections are never overwritten
        - ID references created by the field item are removed again if their part is removed from the field item
        - `preventAriaAttribution` property: prevents this automatic connection of the field item parts
- `<Modal />`
    - `role`, `aria-label`, `aria-labelledby` and `aria-describedby` properties: they are set on the dialog element inside the modal overlay
        - `role` is `dialog` by default, but it is removed again if neither `aria-label` nor `aria-labelledby` is available; a console warning points this out when the modal is opened
    - `aria-modal` is set together with the `role`, so it is left out as well if the `role` was removed
        - it is `true` for the modal that was opened last according to the `ModalContext`, otherwise it is `false`
        - if no `ModalContext` is provided, then the modals cannot know about each other, so each of them claims modality
- `<SimpleDialog />`
    - `role` and the aria attributes are set automatically now if they are not given
    - `role` is `alertdialog` if an `intent` state is set that describes an alert (`success`, `warning`, `danger` or `info`), otherwise it is `dialog`
        - for those alert intent states the content area gets an `id` and is referred by the dialog via `aria-describedby`
    - explicitly given values are never overwritten
    - if neither `title`, `aria-label` nor `aria-labelledby` is given for an alert, then the `intent` level is used as fallback for `aria-label`, so the alert dialog always has an accessible name
- new `utils` methods:
    - `truncateMarkdownDisplay`: helper function to iterate over `Markdown` renderings to find a `cutOff` value that matches the visible text length
- `ClassNames`
    - `ReactFlow`: helper classes for react-flow, e.g. `preventAllActions` to prevent drag, pan and wheel actions
- new icons:
    - `toggler-treenode-closed`
    - `toggler-treenode-expanded`

### Changed

- Upgrading base libraries
    - Carbon, Codemirror, React-Flow
- minimum node version (`engines.node`) is `18.19.0` now
    - the build of the ESM distribution needs a synchronous `import.meta.resolve`, which is only available since this version
- `<Switch />`
    - the `nodrag` class is added by default now, use `noDrag={false}` to prevent this
- `<FieldItem />`
    - the used `Label` element gets the `eccgui-fielditem__label` class now
- `<AlertDialog />`
    - always uses `role="alertdialog"` now
    - the `role` property is not accepted anymore
- `ModalContext`
    - a change of the stack of open modals re-renders the consumers of the context now, this way modals can react on modals that are opened on top of them, e.g. to hand over `aria-modal`
        - before only an internal reference was updated, which never triggered any re-render
        - the component that provides the context via `useModalContext` is re-rendered on every change of the stack, but not if a change does not affect it, e.g. when a modal is closed that was never registered as open
        - `openModalStack()` still returns the current stack synchronously, also directly after `setModalOpen()` was called
    - closing a modal only removes this modal from the stack, modals that were opened after it stay in the stack as long as they are open
        - before they were considered as closed, too, so the still visible top most modal was not known as the top most one anymore
- `<CodeEditor />`
    - `enableTab` overrides the Tab behaviour derived from `mode` and `tabIntentStyle` now, if it is set
        - `enableTab={false}` lets Tab always move the focus, even for modes with tab indentation
        - if it is not set, Tab is still handled as indentation for modes with `tabIntentStyle="tab"`
- `<AutoSuggestion />`
    - Tab is only handled in the editor if `useTabForCompletions` is enabled, as side effect it currently also enables tab indentation
- `<StringPreviewContentBlobToggler />`
    - `allowedHtmlElementsInPreview` option is set to inline elements by default
    - now uses the `Markdown.cutOff` property
        - this enables Markdown rendering even if the preview needs to be shortened
        - this may lead to slightly different preview lengths

### Deprecated

- `preventReactFlowActionsClasses`: use `ClassNames.ReactFlow.preventAllActions`, it will be removed in v27

### Fixed

- `<PropertyValuePair />`
    - fix description and story to point out that `PropertyValueList` always needs to be used as wrapper
- `<ApplicationViewability />`
    - `show={"print"}` and `hide={"screen"}` content is still accessible by screen readers
- `<Label />`
    - `tooltip` content is accessible via keyboard navigation
- `<Card />`
    - fix color of first action button in info card
- BOM issue on compressed stylesheet
    - first rule `selector` becomes `BOM:selector` that is valid but will never apply
    - fixed by adding a dummy rule as first rule
- ESM distribution
    - the imports of the `@codemirror/legacy-modes` modes were written with an additional `.js` suffix, but the `exports` map of this package only provides the extension-less sub paths, so they were expanded to unresolvable paths like `mode/jinja2.js.js`
- Storybook
    - the `<Tab />` story imported the package root directory, this way the `exports` field of our own `package.json` pulled the built `dist/esm/` output into the preview bundle instead of the sources, and the Storybook build failed as soon as `dist/` existed
    - the webpack configuration excludes `dist/` from module resolution now, so the sources are always used even if a story references the package root
- Explicitly added `assert` and `util` dependencies
    - the linter of `<CodeEditor />` uses `jshint`, which imports `console-browserify`, and this package requires the node core modules `assert` and `util` without declaring them; bundlers based on webpack 5 do not provide shims for node core modules anymore, so both polyfills are part of the delivery now

## [26.1.0] - 2026-08-20

### Added

- `utils`
    - `useComputedStyleFallback` option for `CssCustomProperties`: if the CSSOM does not provide any property name for the used selector, e.g. because the declarations are part of a constructed and adopted stylesheet, then the names are read from the computed style of the matching element; disabled by default because the computed style also contains all inherited custom properties

### Changed

- `<CodeEditor />`
    - `shouldHaveMinimalSetup`: even if set to `false`, the edit history feature is still enabled explicitly
- `<PropertyValuePair />`
    - the two-column display is only used if the container is wide enough, this way property name columns do not get too small
    - in narrower containers, property name and value are displayed as stacked rows
    - make the breakpoint configurable via SCSS (`$eccgui-propertyvalue-size-column-breakpoint-small`)
- `utils`
    - values of CSS custom properties are resolved via the computed style of a matching element now, so they always represent what the browser really applies, e.g. references to other custom properties are already replaced

### Fixed

- `<Tooltip />`
    - inline `code` markup was hardly readable because of low contrast
- `<PropertyName />`
    - fix width if it contains a `<Label />` with `<OverflowText />` children
    - the label tooltip is displayed correctly inside the container
- `<HandleDefault />`
    - default handle class names were removed as soon as an `intent` was given
    - fix runtime error if the element holding the handle tools is not available
- `utils`
    - CSS custom properties are also found if their rule is nested inside a cascade layer (`@layer`) or another grouping rule like `@media`, `@supports` or `@container`; this affects `textToColorHash()`, `getEnabledColorsFromPalette()`, `getEnabledColorPropertiesFromPalette()` and `getColorConfiguration()`
    - CSS custom properties are also found if the given selector is only one part of the selector list of a rule, e.g. `:root, :host`
    - stylesheets that are loaded from another origin do not break the collection of CSS custom properties anymore
    - collecting CSS custom properties does not throw an error anymore in test environments where the style declaration of a CSS rule is not an iterable object, e.g. in jsdom
    - empty results are not cached anymore, this way they are read again if the stylesheets are loaded later on
    - `minimalColorDistance` is part of the cache key of `getEnabledColorsFromPalette()` and `getEnabledColorPropertiesFromPalette()` now

## [26.0.0] - 2026-07-08

This is a major release, and it might not be compatible with your current usage of our library. Please read about the necessary changes in the migration section below.

### Migration from v25 to v26

- remove deprecated components, properties and imports from your project; if the info cannot be found here, it was already mentioned in the **Deprecated** sections of past changelogs
- apply changes mentioned in the **Changed** subsection

### Added

- `<NotAvailable />`
    - simple placeholder element that can be used to display info about missing data
- `<ContentBlobToggler />`
    - `forceInline` property: force inline rendering
- `<ContextMenu />`
    - `togglerSize`: replaces the deprecated `togglerLarge` property
- `<MultiSelect />`
    - `searchListPredicate` property: allows filtering of the complete list of search options at once
    - the following optional BlueprintJS properties are now forwarded to override default behaviour: `noResults`, `createNewItemRenderer` and `itemRenderer`
    - `isValidNewOption` property: checks if an input string is or can be turned into a valid new option
- `ActivityControlWidget`
    - Support `badge` on activity control menu button.
- new icons:
    - `module-marketplace`
    - `artefact-ruleblock`

### Fixed

- `<MultiSelect />`
    - borders of the BlueprintJS `Tag` elements were fixed
- `extendedTooltip` of a handle in the ReactFlow (v12) component does not show the tooltip.
- `<CodeEditor />`
    - `readOnly` appearance uses same borders like read-only text fields and it does not display a blinking cursor
- `<Button />`, `<IconButton />`
    - outlines for focus by keyboard navigation are more recognizable on buttons with colored backgrounds (intent states)
- `<Tooltip />`
    - given `popoverClassName` is added

### Changed

- **React and its types were updated to v18, so you may hit incompatibilities if you run it with React 16 or 17.**
- `color` library was upgraded from v4 to v5, so the types changed
    - if you forward properties, they can no longer have `Color` as their type; use `ColorLike` instead
- `@blueprintjs/core` library was updated to v6
    - if you use an explicit BlueprintJS import in your project, you need to set `"@blueprintjs/core": "6.8.1"` and `"@blueprintjs/select": "6.1.1"`
    - you may need to update class names in your tests (the new prefix is `bp6-`)
    - `Toaster.create` is now an async function
- `<MultiSelect />`
    - by default, if no `searchPredicate` or `searchListPredicate` is defined, the filtering is done via case-insensitive multi-word matching
- `<ProgressBar />`, `<MenuItem />`, `<FieldSet />`, `<FieldItem />`, `<Tooltip />`, `<MultiSuggestField />`
    - color for `intent="primary"` was changed to our brand color
    - new option `accent` for `intent` uses the accent color
- `<TextField />`, `<TextArea />`
    - switch primary and accent colors

### Deprecated

- support for React Flow v9 is retained for now, but will be removed in v27
- `<ContextMenu />`
    - `togglerLarge`: replaced by the more versatile `togglerSize` property
- `<MultiSelect />`
    - `searchPredicate`: replaced by `searchListPredicate`, which is more efficient in some cases
- `DefinitionsBlueprint`: use `IntentBlueprint`, this is now usable as type and enum var

### Removed

- renamed React Flow types and components; use the new names directly:
    - `NodeContentHandleProps`: use `HandleDefaultProps`
    - `ReactFlow`: use `ReactFlowExtended`
    - `MiniMapV9Props`, `MiniMapV9`, `MiniMapV12Props` and `MiniMapV12`: use `MiniMapProps` and `MiniMap`; use `flowVersion` if the React Flow version is not recognized automatically
    - `EdgeDefaultV9` and `EdgeDefaultV12`: use `EdgeDefault`
    - `EdgeDefs`: use `ReactFlowMarkers`
- `autoCompleteFieldUtils`: use `suggestFieldUtils`
- `CodeMirror.outerDivAttributes`: use all properties directly on `CodeEditor`
- `MultiSuggestField.ofType`: use `<MultiSuggestField<TYPE>>`
- `StringPreviewContentBlobToggler.firstNonEmptyLineOnly`: use `useOnly="firstNonEmptyLine"`
- color configuration is no longer possible via the previously used SCSS variables
    - `$eccgui-color-primary`, `$eccgui-color-primary-contrast`, `$eccgui-color-accent`, `$eccgui-color-accent-contrast`,
      `$eccgui-color-success-text`, `$eccgui-color-success-background`, `$eccgui-color-info-text`, `$eccgui-color-info-background`,
      `$eccgui-color-warning-text`, `$eccgui-color-warning-background`, `$eccgui-color-danger-text`, `$eccgui-color-danger-background`
    - use `$eccgui-color-palette-light` instead

## [25.2.0] - 2026-04-30

### Added

- `<CodeAutocompleteField />`
    - Add `intent` property.
- new icons:
    - `state-confirmed-all`

### Fixed

- `<Pagination />`
    - improve breakpoints to display widgets for page size and page number inside smaller containers
    - make the breakpoints configurable via SCSS

## [25.1.0] - 2026-04-13

### Added

- `<ActivityControlWidget />`
    - Add parameter `active` to activity control action to set the `active` state of its button.
    - action now can have a `active` and `notification` property
- `<ApplicationViewability />`
    - component for hiding elements in specific media
- `<InlineText />`
    - force children to get displayed as inline content
- `<DecoupledOverlay />`
    - similar to `ContextOverlay` component but not directly linked to a React element, it specifies the target in the DOM to get connected lazy
- `<StringPreviewContentBlobToggler />`
    - `useOnly` property: specify if only parts of the content should be used for the shortened preview, this property replaces `firstNonEmptyLineOnly`
- `<ContextOverlay />`
    - `paddingSize` property to add easily some white space
- `<CodeEditor />`
    - toolbar in `markdown` mode provides a user config menu for the editor appearance
- `<RadioButton />`
    - `hideIndicator` property: hide the radio inout indicator but click on children can be processed via `onChange` event
- `<ColorField />`
    - input component for colors
    - uses a subset from the configured color palette by default, but it also allows to enter custom colors
- `<MultiSuggestField />`
    - `MultiSuggestFieldSelectionProps` provides `newlyRemoved` for callbacks set when removing a selected item
- `<HtmlContentClock />`
    - inline `code` uses same gray background highlighting like code blocks
- CSS custom properties
    - beside the color palette we now mirror the most important layout configuration variables as CSS custom properties
- new icons:
    - `state-confirmed-all`
    - `state-declined-all`
    - `data-sourceschema`
    - `data-targetschema`
    - `operation-ai-generate`
    - `operation-filterreset`
    - `toggler-pin-empty`
    - `toggler-pin-filled`

### Fixed

- `<Tag />`
    - create more whitespace inside `small` tag
    - reduce visual impact of border
- `<StringPreviewContentBlobToggler />`
    - take Markdown rendering into account before testing the maximum preview length
- `<CodeEditor />`
    - fix `disabled` property update
- `<VisualTour />`
    - fix color of buttons to move to previous/next step
    - take Markdown rendering into account before testing the maximum preview length
- `<NodeContent />`
    - header-menu items are vertically centered now
- `<Link />`
    - stabilize font size for on hover state
    - use correct font sizes when `size` property is set
- `Typography`
    - adjust displaying fallback symbols in different browsers
- `<CodeMirror />`
    - use the latest provided `onChange` function
- `<TextField />`, `<TextArea />`
    - fix emoji false-positives in invisible character detection
- `<MultiSuggestField />`
    - `onSelection` now sets `newlySelected` only for add actions and no longer sets it to the last element
    - border of the BlueprintJS `Tag` elements were fixed
- `<Modal />`
    - fix specificity for pointer-events rules on SVG
- `<Button />`
    - badge is correctly displayed when `badge={0}`
- Focus outlines
    - we use again bold focus outlines for input elements
    - they are also used for clickable elements that are focused via keyboard (tab navigation)

### Changed

- `<MultiSelect />`:
    - Change default filter predicate to match multi-word queries.
- `<EdgeDefault />`
    - reduce stroke width to only 1px
- `<CodeMirror />`
    - `wrapLines` and `preventLineNumber` do not use `false` default value but if not set then it will be interpreted as `false`
    - in this way it can be overwritten by new user config for the markdown mode
- automatically hide user interaction elements in print view
    - all application header components except `<WorkspaceHeader />`
    - `<CardActions />` and `<CardOptions />`
    - `actionOptions` of `<ContentGroup />`
    - `actions` of `<Notification />`
    - `<OverviewItemActions />`
- automatically serialize display of layout elements in print view
    - `<FlexibleLayoutItem />`
    - `<GridColumn />`
    - `<PropertyName />` and `<PropertyValue />`

### Deprecated

- `<StringPreviewContentBlobToggler />`
    - `firstNonEmptyLineOnly` will be removed, is replaced by `useOnly="firstNonEmptyLine"`

## [25.0.0] - 2025-12-01

This is a major release, and it might be not compatible with your current usage of our library. Please read about the necessary changes in the section about how to migrate.

### Migration from v24 to v25

- remove deprecated components, properties and imports from your project, if the info cannot be found here then it was already mentioned in **Deprecated** sections of the past changelogs
- in case you set your own colors before importing GUI elements you need to update your configuration to the new color palette structure, see `README.md`
- change `intent="primary"` to `intent="accent"` for `<Button />`, `<IconButton />` and `<Spinner />`, if supported you may check if it is better to use `affirmative={true}` or `elevated={true}` instead of `intent`

### Added

- `<ChatContent />`
    - displays single chat contents in a bubble, including options to add status line and avatar
- `<ChatContentCollapsed />`
    - can collapse (and expand) `<ChatContent />` automatically for convenience
- `<ChatField />`
    - let the user input texts, calls `onSubmit` handler on enter key and submit button
- `<ChatArea />`
    - combine a list of chat contents and user input box
- `<TextReducer />`
    - reduces HTML to simple text and can display it as one ellipsed line
- `<Tooltip />`
    - prove useage of `usePlaceholder` by jest test coverage
- `<EdgeStraight />`
    - it's basically `<EdgeDefault />` without any special configs
- `<EdgeBezier />`
    - only supported for v12, in v9 as straight edge is used
    - use `curvature` property in the edge `data` object to define the bezier layout (0..1, default: 0.25)
- `<EdgeDefaultV12 />`
    - the `data` object provides `markerAppearance` to set and remove the edge arrows
- `<EdgeDefault />`
    - introduced the new `arrowDirection` property, including support for bidirectional edges - supported only for `<EdgeDefaultV12 />`
- `<EdgeNew />`
    - component for React Flow v12, displaying new connection lines
- `<VisualTour />`
    - component to display a visual tour multi-step tour of the current view
- `<Button />`
    - `accent` value for `intent` was added to align property with other components
- `<Spinner />`
    - `accent` value for `intent` was added to align property with other components
    - `elevated` property can be used to highlight the spinner, currently the `intent="accent"` display is used
- `<Modal />`:
    - Add `ModalContext` to track open/close state of all used application modals.
    - Add `modalId` property to give a modal a unique ID for tracking purposes.
    - `preventReactFlowEvents`: adds 'nopan', 'nowheel' and 'nodrag' classes to overlay classes in order to prevent react-flow to react to drag and pan actions in modals.
    - new `utils` methods
    - `colorCalculateDistance()`: calculates the difference between 2 colors using the simple CIE76 formula
    - `textToColorHash()`: calculates a color from a text string
    - `reduceToText`: shrinks HTML content and React elements to plain text, used for `<TextReducer />`
    - `decodeHtmlEntities`: decode a string of HTML text, map HTML entities back to UTF-8 chars
- SCSS color functions
    - `eccgui-color-var`: returns a var of a custom property used for palette color
    - `eccgui-color-mix`: mix 2 colors in `srgb`, works with all types of color values and CSS custom properties
    - `eccgui-color-rgba`: like `rgba()` but it works also for CSS custom properties
- Color palette: includes 4 sections with 20+ color tints in 5 weights each
    - indentity, semantic, layout, extra
    - managed via CSS custom properties
    - see `README.md` for more information about usage
- New icons
    - `artefact-task-sqlupdatequeryoperator`
    - `artefact-task-customsqlexecution`
    - `item-legend`
    - `operation-tour`
    - `toggler-carettop`
    - `toggler-caretleft`
    - `toggler-micon`
    - `toggler-micoff`
    - `toggler-radio`
    - `toggler-radio-checked`
    - `state-flagged`
    - `state-progress`
    - `state-progress-error`
    - `state-progress-warning`
    - more icons for build tasks

### Removed

- support for React Flow v10 was completely removed
- removed direct replacements for legacy components (imported via `@eccenca/gui-elements/src/legacy-replacements` or `LegacyReplacements`)
    - `<AffirmativeButton />`, `<Button />`, `<DismissiveButton />`, `<DisruptiveButton />`, `<Checkbox />`, `<RadioButton />`, `<Tabs />`, `<TextField />`
- `<Button />`, `<FieldItem />`, `<FieldSet />`, `<MultiSuggestField />`
    - removed support for old state properties `hasStatePrimary`, `hasStateSuccess`, `hasStateWarning` and `hasStateDanger`
- `<Notification />`
    - removed support for old state properties `neutral`, `success`, `warning` and `danger`
- `<Icon />`
    - removed `description` and `iconTitle` properties
- `<OverviewItemList />`
    - `densityHigh` property was removed
- `<CodeEditor />`
    - static fallback for test id `codemirror-wrapper` was removed, add `data-test-id` (or your test id data attribute) always directly to `CodeEditor`.
- `<EdgeDefault />`
    - removed `inversePath` property, can be replaced with `arrowDirection: "inversed"` property
- `<Spinner />`
    - `description` property was removed because it was defined but not implemented for a very long time, but we plan to add that type of caption later
- `nodeTypes` and `edgeTypes` exports were removed
    - use `<ReactFlow />` with `configuration`, or define it yourself
- SCSS variables `$eccgui-color-application-text` and `$eccgui-color-application-background` were removed
    - use `$eccgui-color-workspace-text` and `$eccgui-color-workspace-background`
- Removed `remark-typograf` plugin from `<Markdown />` rendering to maintain display expectation

### Fixed

- `<CodeAutocompleteField />`:
    - In multiline mode, validation errors might be highlighted incorrectly (relative line offset added).

### Changed

- `<EdgeDefault />` and `<EdgeStep />`
    - support now v9 and v12 of react flow
- `<ReactFlowExtended />`
    - use `<EdgeNew />` by default for new connection lines, you can overwrite it by setting `connectionLineComponent` to `undefined`
- `<Spinner />`
    - `color` property does not accept `intent` values anymore
- `<OverflowText />`
    - beside explicitly specified properties it allows only basic HTML element properties and testing IDs
- overrite the native SCSS `rgba()` function, so it now works for SCSS color values and CSS custom properties
- `<SuggestField />`
    - Always add class 'nodrag' to popover content element to always prevent dragging of react-flow and dnd-kit elements when interacting with the component.
- `utils.getColorConfiguration()` works with CSS custom properties
- property names returned by `getColorConfiguration` were changed to kebab case because they are originally defined via CSS custom properties
    - e.g. `graphNode` is now `eccgui-graph-node` and `graphNodeBright` is `eccgui-graph-node-bright`
- `<Button />` and `<IconButton />`
    - `intent` display was aligned with other components, `intent="primary"` is now `intent="accent"`, in most cases it may be better to use `affirmative={true}` or `elevated={true}` instead of primary/accent intent
- `<Spinner />`
    - `intent` display was aligned with other components, `intent="primary"` is now `intent="accent"`, in most cases it may be better to use `elevated={true}` instead of using intent
- icons: arrow directions for `list-sortasc` and `list-sortdesc` were switched, up arrow is now used for ascending sort

### Deprecated

- support for React Flow v9 will be removed in v26
- `<EdgeDefs />`
    - use `<ReactFlowMarkers />` or build it on single `<ReactFlowMarker />`

## [24.4.1] - 2025-08-25

### Fixed

- React flow v12:
    - add missing styles from react flow library to ensure proper functionality of new connection lines
- `<Tooltip />`
    - re-check hover state after swapping the placeholder before triggering the event bubbling

### Changed

- `<IconButton/>`
    - increase the default delay before swapping the tooltip placeholder of the icon, reducing unwanted swaps because of mouseovers that were not intended
- `IntentBaseTypes` now available via root export
    - some `intent` properties support less or more intent types, in case you need to test supported types before, then you can use it directly from the component interface, e.g. `TextFieldProps["intent"]`

### Added

- `application-colors` and `data-color` icons, both represented by the Carbon `ColorPalette` icon

## [24.3.1] - 2025-08-21

### Fixed

- React flow v12:
    - add missing styles from react flow library to ensure proper functionality of new connection lines

## [24.4.0] - 2025-08-07

### Added

- `<ExtendedCodeEditor />`
    - `height` and `readOnly` properties to forward them to `<CodeEditor/>`
- `<CodeAutocompleteField />`:
    - `outerDivAttributes` property: allows to set parameter of the container element
    - `height` and `readOnly` properties to forward them to `<ExtendedCodeEditor/>`
- `<ActivityControlWidget />`
    - `additionalActions` property to include other more complex components between the action buttons and the context menu of the widget
- `<Tooltip />`
    - `swapPlaceholderDelay` property to allow configuration of the delay time before the placeholder element is replaced by the actual tooltip component

### Fixed

- `<CodeEditor />`
    - Editor is re-created after certain property changes and is reset, i.e. loses it current state.
    - Enter key handling (adding new line) was broken when `onKeyDown` is defined.
- `<CodeAutocompleteField />`
    - First auto-completion item not marked as active when drop down first shown.
    - Read-only mode does not work correctly. It is still possible to change the value via pressing Enter (in multiline mode) or clicking the clear button.

### Changed

- `<NodeContent />`
    - prevent start of a react flow drag action of a node when user clicks in the node menu section

### Deprecated

- `<CodeEditor />`
    - `onChange` property: support for `(v: any) => void` type will be exchanged to more specific `(v: string) => void`

## [24.3.0] - 2025-06-05

### Added

- added support for React Flow v12
    - `<NodeContent />` can used with `flowVersion="v12"`
    - more v12-only components: `EdgeDefaultV12`, `NodeDefaultV12`, `EdgeDefs`
        - they may be removed in future version when v12 elements are available direcly via `<EdgeDefault />` and `<NodeDefault />`

### Deprecated

- `<EdgeDefaultV12 />` and `<NodeDefaultV12 />` will be removed when React Flow v12 is supported directly by `<EdgeDefault />` and `<NodeDefault />`
- `flowVersion` property: `legacy` and `next` will be removed/replaced by `v##` values

## [24.2.0] - 2025-06-04

### Added

- `<ContextOverlay />`
    - `usePlaceholder` property: can be used to display the target but include the component later when the first interaction happens, this can improve performance
- `<ContextMenu />`
    - `preventPlaceholder` property to prevent the default usage of placeholders waiting for the first user interaction before inserting the full context menu
- `<Tooltip />`
    - `usePlaceholder` property: can be used to display the target but include the full component later when the first interaction happens, this can improve performance. It is turned on for text tooltips by default.
- `<OverviewItemActions />`
    - `delayDisplayChildren` property: set a time (in ms) to delay the actual rendering of elements inside the actions container. When enabled the containing `OverviewItem` can be displayed faster. Can be used e.g. to boost performance when rendering `OverviewItemActions` with `hiddenInteractions` set to `true`.
    - `delaySkeleton` property to set the placeholder/skeleton as long as the delayed display is waiting to get processed
- `<Button />`, `<FieldItem />`, `<FieldSet />`, `<Notification />`, `<Spinner />`
    - `intent` property: align intent state usage with other components

### Deprecated

- `<Markdown />`
    - `reHypePlugins` property now use `PluggableList` from the unified package. This may require changes if you previously used plugins not conforming to the stricter unified typings. Backward compatibility with the old plugin list type will be removed in the next major version.
- `<FieldSet />`, `<FieldItem />`, `<MultiSelect />`, `<Button />`
    - `hasStatePrimary`, `hasStateSuccess`, `hasStateWarning` and `hasStateDanger` properties will be removed, use `intent` property instead
- `<Notification />`
    - `neutral`, `success`, `warning` and `danger` properties will be removed, use `intent` property instead
- `<MultiSelect />`
    - `data-test-id` for clearance button won't be set automatically, only if a test id for `MultiSelect` is given

### Fixed

- `<CodeAutocompleteField />` and `<AutoSuggestion />`:
    - Error highlighting is always visible by underlining the respective text

### Changed

- `eslint` libraries were upgraded to v9, so `node` v18.18 or higher is required
- react flow integration by renaming their resources from `legacy` and `next` to more precise `v9` and `v10`:
    - `HandleProps`: renamed to `HandleV9Props`
    - `HandleNextProps`: renamed to `HandleV10Props`
    - if provided then the `flowVersion` property do not accept `legacy` and `next` as values anymore, use `v9` and `v10`
- some more interfaces are exposed:
    - `IntentBlueprint`: BlueprintJS intent types, also available by `DefinitionsBlueprint`
    - `TableDataContainerProps`, `TableSimpleContainerProps`, `TableHeadProps`, `TableBodyProps`, `TableExpandedRowProps`, `TableHeaderProps` and `DataTableRenderProps` as interfaces for diverse table components
- `<CodeAutocompleteField />`
    - memorize `handleChange` handler to prevent unwanted re-renders

### Usage with old application bundlers

Old bundlers like webpack4 do not support the `exports` field from `package.json`, so it cannot resolve the correct files that need to be imported from the packages if they do not come with alternate configs like `modules` or `main`. Our latest markdown update introduced a few of those packages. So you need to extend your aliases (in webpack4 it is managed in `config.resolve.alias`) like:

```
{
    "devlop": "devlop/lib/default.js",
    "unist-util-visit-parents/do-not-use-color": "unist-util-visit-parents/lib/color.js",
    "vfile/do-not-use-conditional-minpath": "vfile/lib/minpath.browser.js",
    "vfile/do-not-use-conditional-minproc": "vfile/lib/minproc.browser.js",
    "vfile/do-not-use-conditional-minurl": "vfile/lib/minurl.browser.js",
}
```

If you use Jest then you can use the same aliases for the `moduleNameMapper` config, if necessary.

### Deprecated

- `HandleV9Props` and `HandleV10Props` export will be removed, use only `HandleDefaultProps`
- `<NodeContent />`
    - `businessData`: will be removed because it is already not used
- `<ReactFlow />`: use `<ReactFlowExtended />`

### Migration from v24 to v25

- remove deprecated components, properties and imports from your project, if the info cannot be found here then it was already mentioned in **Deprecated** sections of the v24.\* changelogs.
    - we changed the integration of the supported react flow versions, formerly names `legacy` and `next` resources were renamed to more precise `v9` and `v10`, please see all info in the section about changes

## [24.1.0] - 2025-04-16

### Added

- `<CardActions />`
    - `noWrap` property to display them without wrapping its children on multiple lines
- `<ContentGroup />` component
    - Manage display of a grouped content section.
    - Add info, actions and context annotations by using its properties.
    - Can be nested into each other.
- `<CodeEditor />`
    - implemented support for linting which is enabled via `useLinting` prop
        - `turtle` and `javascript` are currently supported languages for linting
    - `useToolbar` property to display toolbar if the `mode` is supported
        - currently `markdown` mode is integrated, including support for headlines `<h1-6>`, `<blockquote>`, `<code>` block and inline, `<b>` bold, `<i>`, italic, `<del>` strike through, `<ul>`, `<ol>` and checkbox lists, `<a>` links and `<img>` images
    - editor is focused on load if `autoFocus` prop is set to `true`
    - implemented support for `disabled` state in code editor
    - implemented support for `intent` states in code editor
- `<Label />`
    - `additionalElements` property to display elements at the end of the label
    - `inline` property to display the label component as inline block
- `<MenutItem />`
    - `tooltip` property to dislay tooltip on menu item label
- `<NodeContent />`
    - `resizeDirections` to specifiy the axis that can be used to resize the node
    - `resizeMaxDimensions` to add maximum values for resizing height/width
- `<OverviewItem />`
    - `hasCardWrapper` property to use a `Card` component as wrapper around it, simplifies the process to put it in a box, use `cardProps` to forward basic properties to that `Card` wrapper
- `<SimpleDialog />`
    - `actionsProps` property to forward `CardActions` properties, e.g. `noWrap`
- New icons:
    - `artefact-task-concatenatetofile`
    - `artefact-task-pivot`
    - `artefact-task-unpivot`
    - `item-magic-edit`
    - `operation-format-text-code`
    - `operation-format-text-bold`
    - `operation-format-text-italic`
    - `operation-format-text-strikethrough`
    - `operation-format-list-bullet`
    - `operation-format-list-checked`
    - `operation-format-list-numbered`

### Fixed

- `<CodeAutocompleteField />`:
    - Code editor resets to initial value on every code editor instance re-init
- `<CodeEditor />`
    - re-render the component if the `wrapLines` property is changed after the component's render
    - only fire `onChange` event when the document has actually changed
- `<OverviewItem />`
    - whitespace after `Depiction` element when the `OverviewItem` ist used with `densityHigh` and `hasSpacing`
- `<OverviewItemActions />`
    - `hiddenInteractions` stay visible if they contain focused elements or opened overlays (e.g. context menus)
- `<TagList />`
    - do not create empty list items
- `<SearchField />`
    - allow to use `onClearanceHandler` and `rightElement` together
    - fix display of `Icon` with `tooltipText` as direct child in `rightElement`

### Changed

- `<ActivityControlWidget />`
    - display running time after label if there is an status info to prevent a third line
- `<ReactFlow />`
    - property color for `graph` configuration was adjusted
- `<SearchField />`
    - internally forced to be managed controlled to keep `onClearanceHandler` independent from outer `value` property
- `<Switch />`
    - use always `<Label/>` component for `label` value
- `<StickyNoteNode />`
    - Refactored data structure position and dimension (breaking change)
- `<MiniMap />`
    - component supports now React Flow v9 and v12

### Deprecated

- `<CodeEditor />`
    - fallback of static test id is removed, need then always to be set if necessary
- `<OverflowText />`
    - component won't accept properties of any name in future, only data attributes for test IDs and basic HTML element properties
- `<OverviewItemList />`
    - `densityHigh` property will be removed, use it directly on `OverviewItem` children

## [24.0.1] - 2025-02-06

### Changed

- `eslint` libraries were upgraded to v9, so `node` v18.18 or higher is required

### Fixed

- `MultiSelect`:
    - Old suggestions might be shown for a very short time when typing in a new search query.
- `CodeEditor`:
    - Broken highlighting for editor modes that leveraged adapted legacy modes.

## [24.0.0] - 2024-12-17

This is a major release, and it might be not compatible with your current usage of our library. Please read about the necessary changes in the section about how to migrate.

### Migration from v23 to v24

- upgrade Typescript to v5
- upgrade Node to at least v18, see **Changed** section for more info about it
- remove deprecated components, properties and imports from your project, if the info cannot be found here then it was already mentioned in **Deprecated** sections of the past changelogs
    - `<GridColumn/>`
        - `full`: was deprecated and now removed because it always uses full width if it is the only column and does not have any othe size config
    - `<Notification/>`
        - `fullWidth`: was deprecated and now removed, use `flexWidth` as replacement
        - `iconName`: was deprecated and now removed, use `icon` property
    - `<Table/>`
        - `size`: use only "small", "medium" or "large" as value
    - `<Tag/>`
        - `emphasized`: was deprecated and now removed, use `minimal=false` plus `emphasis="stronger"` instead
    - `IconSized` type: use `CarbonIconType`
    - `TimeUnits` type: use `ElapsedDateTimeDisplayUnits`
    - `MarkdownParserProps` interface: use `MarkdownProps`
    - `elapsedTimeSegmented` function: use `elapsedDateTimeDisplayUtils.elapsedTimeSegmented`
    - `simplifiedElapsedTime` function: use `elapsedDateTimeDisplayUtils.simplifiedElapsedTime`

### Added

- `<StringPreviewContentBlobToggler />`:
    - `noTogglerContentSuffix`: Allows to add non-string elements at the end of the content if the full description is shown, i.e. no toggler is necessary. This allows to add non-string elements to both the full-view content and the pure string content.
- `<MultiSuggestField />`
    - An optional custom search function property has been added, it defines how to filter elements.
    - Added a prop `limitHeightOpened` to limit the height of the dropdown by automatically calculating the available height in vh.
- `<FlexibleLayoutContainer />` and `<FlexibleLayoutItem />`
    - helper components to create flex layouts for positioning sub elements
    - stop misusing `Toolbar*` components to do that (anti pattern)
- `<PropertyValueList />` and `<PropertyValuePair />`
    - `singleColumn` property to display label and value below each other
- `<Label />`
    - `emphasis` property to control visual appearance of the label text
- basic Storybook example for `<Application* />` components
- `<CodeEditor />`
    - `setEditorView` option for compatibility to Codemirror v6
    - `supportCodeFolding` optional property to fold code for the supported modes e.g: `xml`, `json`, etc.
    - `shouldHighlightActiveLine` optional property to highlight active line where the cursor is currently in.
    - `shouldHaveMinimalSetup` optional property that imports codemirror's base minimal configurations.
    - `additionalExtensions` optional property for additional extensions to customize the editor further.
- `<Markdown />`
    - `htmlContentBlockProps` can now be used to configure the wrapper around the Markdown content
- `$eccgui-selector-text-spot-highlight` SCSS config variable to specify selector that is used to create shortly highlighted spots
    - it is highlighted when the selector is also active local anchor target or if it has the `.eccgui-typography--spothighlight` class attached to it

### Fixed

- toggling on/off the `<HandleTools/>` was corrected, they kept displayed after re-entering with the cursor
- `<Pagination/>`
    - change text overflow for selectors to `clip` because Firefox rendered `ellipsis` a bit too early
- `<ApplicationContainer />`:
    - `useDropzoneMonitor` helper hook process was improved so that less events are processed and the dropzone monitoring is more stable

### Changed

- GUI elements library needs node 18 or an higher version because dependencies were upgraded
    - you may run into problems if you try it with Node v16 or v17, or Webpack v4, mainly because of a Node bugfix regarding the OpenSSL provider
    - if you cannot upgrade your dependencies then you could workaround that by patching the `crypto` package or using Node with `--openssl-legacy-provider` option
    - see https://github.com/webpack/webpack/issues/14532 and https://stackoverflow.com/questions/69692842/ for more info and possible solutions
- upgrade to `@carbon/react` package
    - almost all Carbon related packages were replaced by using only `@carbon/react`
    - some component interfaces partly lack documentation in our Storybook because their base interfaces from `@carbon/react` are currently not exported: `AccordionItemProps`, `ApplicationHeaderProps`, `ApplicationToolbarProps`, `ApplicationToolbarActionProps`, `ApplicationToolbarPanelProps`, `CarbonIconType`, `TableCellProps`, `TableExpandRowProps`, `TableProps`
- upgrade to Typescript v5
    - your package should be compatible to Typescript 5 patterns
- upgrade to Storybook v8
    - include a few patches for actions, see https://github.com/storybookjs/storybook/blob/next/MIGRATION.md#implicit-actions-can-not-be-used-during-rendering-for-example-in-the-play-function
- allow `next` and `legacy` as branch names
- `<CodeEditor />`
    - `setInstance` interface changed to `setEditorView` for semantic compatibility to Codemirror v6
- `<BreadcrumbItem/>`
    - link color and separation char were adjusted
- `<Markdown/>`
    - align blocks for language specific code to default code blocks
- switch icons for `item-clone` and `item-copy` to Carbon's `<Replicate/>` and `<Copy/>`
- Remove duplicated icon names `artefact-customtask*` and only keep `artefact-task*` names.
- `<OverviewItemDepiction/>`
    - improve examples in storybook
    - improve display for images that are to large for the available space (fully show them)
- `<CodeAutocompleteField />`:
    - Add parameter `reInitOnInitialValueChange`, to allow the field to re-initialize if the initial value changes.

### Deprecated

- `<Icon/>` and `<TestIcon/>`
    - `description` and `iconTitle`: use `title` as replacement.
- `TableRowHeightSize` type: use `TableProps["size"]` directly
- `IRenderModifiers` interface: use `SuggestFieldItemRendererModifierProps`
- `IElementWidth` type: use `SuggestFieldItemRendererModifierProps["styleWidth"]`
- `MultiSelectSelectionProps` interface: use `MultiSuggestFieldSelectionProps`
- `MultiSelectProps` interface: use `MultiSuggestFieldProps`
- `nodeTypes` and `edgeTypes`
    - will be removed without replacement, define it yourself or use `<ReactFlow/` with `configuration` option
- `AutoCompleteFieldProps` and `IAutoCompleteFieldProps` interfaces: use `SuggestFieldProps`
- `<CodeAutocompleteField/>`
    - `AutoSuggestionProps`: use `CodeAutocompleteFieldProps` instead
    - we renamed `ISuggestionBase`, `ISuggestionWithReplacementInfo`, `IReplacementResult`, `IPartialAutoCompleteResult`, `IValidationResult` to `CodeAutocompleteFieldSuggestionBase`, `CodeAutocompleteFieldSuggestionWithReplacementInfo`, `CodeAutocompleteFieldReplacementResult`, `CodeAutocompleteFieldPartialAutoCompleteResult`, `CodeAutocompleteFieldValidationResult`
- all legacy support components are going to be removed, you need to replace them by activily maintained components
    - `<ButtonReplacement/>`: switch to `<Button />`
    - `<AffirmativeButtonReplacement/>`: switch to `<Button affirmative />`
    - `<DismissiveButtonReplacement/>`: switch to `<Button dismissive />`
    - `<DisruptiveButtonReplacement/>`: switch to `<Button disruptive />`
    - `<CheckboxReplacement/>`: switch to `<Checkbox />`
    - `<RadioButtonReplacement/>`: switch to `<RadioButton />`
    - `<TabsReplacement/>`: switch to `<Tabs />`
    - `<TextFieldReplacement/>`: switch to `<TextField />`, `<TextArea />`, `<FieldItem />`
- `MultiSuggestField.ofType` method:
    - instead of `MyMultiSuggest = MultiSuggestField.ofType<MyType>()` use directly `<MultiSuggestField<MyType> {...props} />`
    - `MultiSuggestField.ofType` also returns the original BlueprintJS `MultiSelect` element, not our version!

## [23.8.0] - 2024-08-19

### Added

- `<ApplicationContainer />`:
    - `monitorDropzonesFor` property can be used to monitor application wide dropzones for dragged elements via data attributes attached to body element containing the data transfer type of drag over events.
- `<ReactFlow />`
    - `dropzoneFor` property can be used to mark react flow canvas as matching area to drop dragged elements.
- `<Accordion />`, `<AccordionItem />`
    - `whitespaceSize` property to define how much whitespace is used on top and bottom inside the header and content of an accordion item.
    - `separationSize` property defines how much space is used for the separation between an accordion item and the next one.
- class name prefixes are now available by variables with more readable names:
    - BlueprintJS: `$prefix-blueprintjs` (current value is `bp5`)
    - Carbon Design System: `$prefix-carbon` (current value is `cds`)
    - eccenca GUI elements: `$prefix-eccgui` (current value is `eccgui`)

### Fixed

- `<ElapsedDateTimeDisplay />`
    - negative values are not shown (e.g. in case server and browser clocks are apart)

### Changed

- `<TextArea />`
    - improve visual alignment to `TextField` regarding whitespace and colors
- basic styles for Uppy widget were improved and moved to its own component folder

### Deprecated

- `<Accordion />`
    - `size` property in favour of `whitespaceSize`
- `<AccordionItem />`
    - `condensed` property in favour of `whitespaceSize="none"`

## [23.7.0] - 2024-06-26

### Added

- `<ReactFlow/>`, `<StickyNoteModal/>`, `<EdgeDefault/>`, `<EdgeLabel/>`, `<HandleContent/>`, `<HandleTools/>`, `<MiniMap/>`
    - all react flow components are now be able to process test ids as data attributes, e.g. `data-test-id` and `data-testid`, sometimes as direct property, in other cases as part of properties routed to the wrapper elements
    - storybook documentation was enhanced by demonstration the usage of test ids
- `<Markdown />`
    - Do syntax highlighting when a class name is set in the form `language-<LANGUAGE_NAME>`.
- `<StickyTarget/>`
    - Element wraps the content that need to be displayed sticky.
- `utils`
    - `getScrollParent`: method to find the scroll parent of an element
- `<SuggestField />`
    - Support loading more results when scrolling to the end of the result list.
- `<TextArea />`
    - `intent` property to set the state, formerly used `hasStatePrimary`, `hasStateSuccess`, `hasStateWarning` and `hasStateDanger` properties are now deprecated
    - `leftIcon`: set the left aligned icon
    - `rightElement`: renders on right side
- `<Depiction />`
    - `disabled` property could be used if the element is used inside a disabled interactive element or form control but the state is not adapted automatically to the depiction
- new icons: `navigation-extern`, `toggler-list`, `toggler-table`, `data-boolean`

### Fixed

- `<MultiSuggestField />`
    - Updated the interface with the ability to use either `selectedItems` or `prePopulateWithItems` properties, which is more logical.
    - Fixed deferred `selectedItems` setting.
- `<BreadcrumbsList />`
    - `onItemClick` handler is only executed if breadcrumb has `href` set because this is one callback parameter and the handler would not have any information otherwise
- `<Depiction />`
    - position fixed when element is used as icon in `<Button />`
- `<Tooltip />`
    - fix font sizes and background colors
- `<NodeContent />`
    - node introduction is only processed one time even if a node update still provides a `introductionTime` property

### Changed

- `<BreadcrumbsList />`
    - `onItemClick` handler is only executed when the breadcrumb has no own `onClick` handler defined
- `<Card />`
    - `elevation` allows now `-1` as value, the card is borderless then
- `<MultiSuggestField />`
    - use "Search for item, or enter term to create new one..." as default `placeholder` if `createNewItemFromQuery` is given
- `<SilkActivityControl />`
    - interface of `initialStatus` property has been updated with the so far missing `lastUpdateTime` property. If you run in problems because of that you could use `Date.now()` as fix. Or consider to use `<ActivityControlWidget />` directly, what is probably even better.
- `<Depiction />`
    - opcaity is reduced automatically when element is used as icon in a disabled `<Button />`

### Deprecated

- `<TextArea />`
    - `hasStatePrimary`, `hasStateSuccess`, `hasStateWarning` and `hasStateDanger` properties: use the `intent` property instead.
- `<StickyNoteModal/>`
    - static test id `data-test-id="sticky-note-modal"` will be removed with next major version

## [23.6.0] - 2024-04-17

### Added

- `<BreadcrumbList/>`, `<MultiSuggestField/>`, `<Notification/>`, `<Select/>`, `<Tabs/>`
    - `data-test-id` (and `data-testid` as alias of it): can be defined to add test ids to the DOM elements
    - `wrapperProps`: can be defined by using `div` attributes, and if given a `div` element with wrap the component. This wrapper is also used for test ids because the underlaying BlueprintJS components do not forward data attributes to the DOM.
    - if a test id is used on `<Select/>` or `<MultiSuggestField/>` then the toggle button, the dropdown and the search filter get automatically their own test id, suffixed by `_togger`, `_drowpdown` and `_searchinput`.
- `<CodeMirror />`:
    - Added support for N-triples and Mathematica modes.
    - Allow direct access to the underlying code mirror instance.
    - Allow to register a scroll handler.
    - Support code folding for some modes, e.g. xml, json.
- `<Modal/>`, `<SimpleDialog/>`, `<AlertDialog/>`
    - `data-test-id` (and `data-testid` as alias of it): can be defined to add test ids to the DOM elements
- `<MultiSuggestField />`
    - `selectedItems` can be used to set default selected items
- new use hook
    - `useApplicationHeaderOverModals`: forces the application header to be displayed over modal backgrounds
- `ClassNames` now forwards all BlueprintJS CSS class names
    - ```
      import { ClassNames } from "@eccenca/gui-elements";
      export const bpButtonClass = ClassNames.Blueprint.BUTTON;
      ```
- new icons: `state-locked`, `state-unlocked`, `application-notification`

### Fixed

- `<Card />`
    - fix styles for `selected=true`, allow it without interactive functionality on card element
    - align colors with active menu items
- `<MultiSuggestField />`
    - reset the list of options when the query is cleared but nothing from the list is selected
    - add the created element to the list of filtered elements immediately after its creation
    - block input if `disabled` property is set
- `<TagList />`
    - vertical alignment fixed in nowrap containers and for tags with icons

### Changed

- BlueprintJS libraries was updated to v5
    - Popover2 lib was removed because we can now again use the internal component from core lib again
- `<ApplicationContainer />`
    - `<OverlaysProvider />` from BlueprintJS is now used
    - @see https://github.com/palantir/blueprint/wiki/Overlay2-migration
- `<Tag />`
    - included icons are always limited to the height of the text label

### Deprecated

- `<Button />`
    - interface `AnchorOrButtonProps` is currently exported together with the component but it will be removed with the next major version
    - there won't be a replacement or alternate interface because `ButtonProps` should be enough
- `<BreadcrumbList/>`
    - property `htmlUlProps`: this is going to be removed because the BlueprintJS `Breadcrumbs` component does not support native `ul` attributes. The element provides a new `wrapperProps` property.
- `<MultiSuggestField />`
    - static usage of `data-test-id="clear-all-items"` for the clearance button is deprecated, will be replaced by a test id later that is created from the given test id for the component plus a `_clearance` suffix

## [23.5.0] - 2024-02-15

### Added

- `<CodeEditor />`
    - visualize the usage of tabulator chars by background color and arrow symbol
    - new `tabIntentSize`, `tabIntentStyle`, `tabForceSpaceForModes` properties to give better control over tabulator usage

### Fixed

- `<Depiction />`
    - images representing SVG without `width` property on their root element are displayed with a minimal forced dimension to prevent that they are hidden in some browsers

## [23.4.1] - 2024-02-08

### Fixed

- icons
    - use older version of icon library to prevent typescript issues after changes in recent versions

## [23.4.0] - 2024-02-07

### Added

- `<PropertyValuePair />`, `<PropertyName />`, `<PropertyValue />`
    - `nowrap`: force display on one line without breaks
- `<Skeleton />`
    - provides a loading state display of its children elements
- `<TableCell />`
    - `alignHorizontal`: allow to center cell contents
- `<ActivityControlWidget />`
    - added extra line to show timer for execution period
- `<ExtendedCodeEditor />`
    - replaces `<SingleLineCodeEditor />` to get used for the `<CodeAutocompleteField />` component
- new icons
    - `data-string`, `data-url`, `data-date`, `data-time`, `data-datetime`, `data-number`

### Fixed

- `<Pagination />`
    - adjust color of arrow in disabled navigation button

## [23.3.1] - 2023-11-15

### Fixed

- `<ContextOverlay />`
    - remove always white space at start of `portalClassName` to prevent runtime error in BlueprintJS

## [23.3.0] - 2023-11-09

### Added

- `<PropertyName />`
    - `labelProps`: configure the automatically injected `Label` element when `PropertyName` is only a string
- `<TextField />`
    - `escapeToBlur`: if set to true the input field blurs/de-focuces when the `Escape` key is pressed.
- `<CodeEditor />`
    - support for additional modes: `jinja2`, `yaml` and `json`
    - add read-only mode
    - `height`: set a fixed height of the editor
    - `wrapLines`: control auto-wrapping long lines (the default for wrap long lines is set to false now)
- `<Modal />`
    - `modalFocusable`: when `true` the outer `div` element of the modal can be focused by clicking on it.
      This is needed e.g. when key (down, up) events should trigger on the modal in order to bubble up to its parent elements.
    - `forceTopPosition`: when `true` then the `z-index` of the modal's portal element is recalculated, so that the modal is always displayed on top of all other visible elements. Use with care, see documentation.
- `<ContextOverlay />`
    - `preventTopPosition`: when true then the `z-index` is decreased to the value for modals. Use it when you need to display modal dialogs out of the context overlay. Type of counter property to `Modal.forceTopPosition`.
- `<ReactFlow />`
    - support disabling the react-flow hot keys via a React context, e.g. `Delete` etc.
- `<HandleDefault />`
    - new `category` options that lead to different handle layouts: `dependency`, `fixed`, `flexible` and `unknown`
    - `intent` option with defined colors for: primary, accent, info, success, warning, danger
- `<HandleTools />`
    - can be used as single handle content to add an context menu to handles
- `<NodeContent />`
    - `introductionTime`: can be used to visualize the node was added or updated
- `<EdgeLabel />`
    - `loose`: can be set to `true` to prevent the box with border on the label component
- `<TableExpandHeader />`
    - `toggleIcon`: optional icon that should be displayed instead of the default ones.
- `utils`
    - `getGlobalVar` and `setGlobalVar`: can be used to manage global variables indepentently from component states. They are stored to the `window` object under a `eccgui` "namespace". Can be used for example to manage globally increased counters. Do not use them if you need to store user session properties or confidential data!
- canonical icons for `artefact-chatlog`, `entity-human`, `entity-robot` and `operation-magic`

### Changed

- `<SimpleDialog />`
    - by default, prevent certain (React) events from bubbling up through the dialog (backdrop is not affected):
        - event handler: `onContextMenu`, `onDrag`, `onDragStart`, `onDragEnd`, `onMouseDown`, `onMouseUp`, `onClick`
        - handlers can be overwritten via `wrapperDivProps`
- `<ApplicationHeader />`
    - it is now possible to overwrite the background color by setting `--eccgui-appheader-color-background` in its `style` attribute
- `<Modal />`
    - new `xlarge` size option
    - re-configure appearance of the sizes, `small` is displayed a bit smaller, `large` a bit larger than before

### Fixed

- `<Modal />`
    - `Escape` key to close does not work anymore after clicking on the backdrop for `canOutsideClickClose=false` and `canEscapeKeyClose=true`.
- `<Spacing />`
    - allow other `div` attributes, e.g. `style`
- tooltips of Carbon based elements are displayed correctly in position and layout
- `<PropertyValuePair />`
    - force maximum width for situation when the block could be wider, e.g. inside a flex layout, otherwise name and value could be wrongly aligned in a list with other property value pairs

## [23.2.0] - 2023-07-14

### Added

- linting the code automatically via git hook on commit action
- `<SuggestField />`
    - will replace `<AutoCompleteField />`
    - match dropdown to element width when `fill=true`
    - display dropdown toggler when `onlyDropdownWithQuery=false`
- `<MultiSuggestField />`: will replace `<MultiSelect />`
    - `clearQueryOnSelection` option to set an empty query after selections
    - match dropdown to element width when `fullWidth=true`
- `<CodeAutocompleteField />`: will replace `<AutoSuggestion />`
- `<Select />`:
    - has now a default target when it is not controlled directly by its children
    - `onClearanceHandler` and `onClearanceText` as options to include automatically a dedicated clearance button to the element
- `<PropertyName />`
    - `size` option to increase/decrease width consumed by its display
- `<EdgeLabel />`: use `title` property on its text sub element
- `<Application* />` elements now have defined and exposed interfaces
- `<FieldSet />` element now have a defined and exposed interface
- `<PropertyValue* />` elements now have defined and exposed interfaces
- `<GridColumn />`
    - `carbonSizeConfig` property to overwrite automatically set column sizes by using the original size config from the Carbon component
- `<TitleSubsection />` element now have a defined and exposed interface
- all inferfaces of the main elements in `src/components` are now exposed via `@eccenca/gui-elements`
- all inferfaces of the main elements in `src/extensions` are now exposed via `@eccenca/gui-elements`
- all inferfaces of the main elements in `src/cmem` are now exposed via `@eccenca/gui-elements`
- `<ApplicationToolbarPanel  />`
    - event handler `onLeave` and `onOutsideClick`, could be used to close the menu panel automatically

### Changed

- `<Select />`:
    - match dropdown to element width when `fill=true`
    - use rounded input for query input to align it with `<SearchField />`
- Upgraded dependencies
    - BlueprintJS was upgraded to the recent version (and a few method calls fixed after)
    - Carbon was upgraded to the recent version
    - almost all other dependencies were upgraded to their recent minor and major versions
- Removed dependencies
    - `package-json-validator` (not maintained anymore and disfunctional) - so currently there is not automatic check and validation of the `package.json` file
    - `eslint`, `eslint-config-react-app`, `@typescript-eslint/eslint-plugin`, `@typescript-eslint/parser` - not directly necessary, they may be still installed by other sub packages
- Changed version resolutions
    - set `postcss` to at recent version to fix a moderate security vulnerability
    - remove resolutions for `node-gyp`, `glob-parent`, `trim`, `trim-newlines`, `minimist` - packages are not use, or resolution is not necessary anymore
- `<ActivityControlWidget />`
    - `IActivityAction` interface was renamed to `ActivityControlWidgetAction`
- `<AutoSuggestion />`
    - `IProps` interface was renamed to `AutoSuggestionProps`
- `<AutoSuggestionList />`
    - `IDropdownProps` interface was renamed to `AutoSuggestionListProps`
- `<MultiSelect />`
    - `SelectedParamsType` interface was renamed to `MultiSelectSelectionProps`
- `<SingleLineCodeEditor />`
    - `IEditorProps` interface was renamed to `SingleLineCodeEditorProps`
- `<AlertDialog />`
    - `IAlertDialogProps` interface was renamed to `AlertDialogProps`
- `<WorkspaceHeader />`
    - `IWorkspaceHeaderProps` interface was renamed to `WorkspaceHeaderProps`
- `<NodeDefault />`
    - `NodeProps` interface was renamed to `NodeDefaultProps` to justify naming convention
- `<NodeContent />`
    - `IHandleProps` interface was renamed to `NodeContentHandleProps` to justify naming convention
- `Utilities` obejct was renamed to `utils` and enhanced with new functions: `getColorConfiguration`, `invisibleZeroWidthCharacters`
- improve style imports, now it is a bit easier to inlcude all parts separately
- `<IconButton />`
    - prevent double tab index when it comes with an extra tooltip element attached to it
    - prevent tooltip tab selection when button is disabled or has set inactive tabindex itself
- `<SimpleDialog />`
    - `enforceFocus: false` is set by default, so that searchable selects keep focus on their search input field

### Fixed

- use correct import for codemirror stylesheetss
- `<BreadcrumbItem />` is not displayed clickable when it has no `href` or `onClick` property set

### Deprecated

- `Select.ofType` method:
    - instead of `MyTypeSelect = Select.ofType<MyType>()` use directly `<Select<MyType> {...props} />`
- `<AutoCompleteField />`: use `<SuggestField />`
- `<MultiSelect />`
    - `SelectedParamsType`: renamed to `MultiSelectSelectionProps`
    - element will be re-implemented, use `<MultiSuggestField />` instead
- `Utilities` object is now deprecated, use `utils` instead
- `HelperClasses` object is now deprecated, use `ClassNames` instead
- `<ActivityControlWidget />`
    - `IActivityAction`: renamed to `ActivityControlWidgetAction`
- `<AutoCompleteField />`
    - `IRenderModifiers`: import from `src/components/AutocompleteField/interfaces`
    - `IElementWidth`: import from `src/components/AutocompleteField/interfaces`
- `<AutoSuggestion />`
    - elemenat was renamed, use `<CodeAutocompleteField />` instead
    - `IProps` interface is now deprecated, use `CodeAutocompleteFieldProps` instead
- `<AutoSuggestionList />`
    - `IDropdownProps` interface is now deprecated, use `AutoSuggestionListProps` instead
- `<SingleLineCodeEditor />`
    - `IEditorProps` interface is now deprecated, use `SingleLineCodeEditorProps` instead
- `<AlertDialog />`
    - `IAlertDialogProps` interface is now deprecated, use `AlertDialogProps` instead
- `<WorkspaceHeader />`
    - `IWorkspaceHeaderProps` interface is now deprecated, use `WorkspaceHeaderProps` instead
- `<NumericInput />`
    - It will be removed because beside the special arrow buttons it does not add any special. Could be done also with `<TextField />` combined with correct `type`.
- `<Highlighter />`
    - `HighlighterFunctions` renamed to `highlighterUtils`
    - `extractSearchWords` moved to `highlighterUtils.extractSearchWords`
    - `matchesAllWords` moved to `highlighterUtils.matchesAllWords`
    - `createMultiWordRegex` moved to `highlighterUtils.createMultiWordRegex`
- `<Icon />`
    - `findExistingIconName`: use `iconUtils.findExistingIconName`
- `<Spinner />`
    - `SpinnerPosition`: use `SpinnerProps['position']`
    - `SpinnerSize`: use `SpinnerProps['size']`
    - `SpinnerStroke`: use `SpinnerProps['stroke']`
- `ReactFlow` extensions
    - `NodeProps`: renamed to `NodeDefaultProps`
    - `minimapNodeClassName`: moved to `miniMapUtils.nodeClassName`
    - `minimapNodeColor`: moved to `miniMapUtils.nodeColor`
    - `nodeUtils`: renamed to `nodeDefaultUtils`
    - `IHandleProps`: renamed to `NodeContentHandleProps`
    - `NodeDimensions`: use `NodeContentProps<any>['nodeDimensions']`
    - `HighlightingState`: use `NodeContentProps<any>['highlightedState']` (or import from `src/extensions/react-flow/nodes/sharedTypes`)
- `ActivityControl` components:
    - `IActivityControlLayoutProps`: renamed to `SilkActivityControlLayoutProps`
    - `IActivityExecutionReport`: renamed to `SilkActivityExecutionReportProps`
    - `ActivityControlTranslationKeys`: renamed to `SilkActivityControlTranslationKeys`
    - `ActivityAction`: renamed to `SilkActivityControlAction`
    - `IActivityControlProps`: renamed to `ActivityControlWidgetProps`
    - `IActivityStatus`: renamed to `SilkActivityStatusProps`
    - `ConcreteActivityStatus`: renamed to `SilkActivityStatusConcrete`
- `ContentBlobToggler` components:
    - `firstNonEmptyLine`: moved to `stringPreviewContentBlobTogglerUtils.firstNonEmptyLine`
- `Markdown` components:
    - `highlightSearchWordsPluginFactory` moved to `markdownUtils.highlightSearchWordsPluginFactory`

## [23.1.0] - 2023-04-20

### Added

- `<Badge />` element
    - add more context like icons, text or numbers to another element
    - `<Button />` and `<IconButton />` now have a `badge` property for simple attachment
- `<ConfidenceValue/>` element
    - combines a value and a bar
- `<Depiction />` element
    - include different types of images controlling of resizing, ratio, shape
- `<EdgeLabel />` (react flow) element
    - can be used for custom edge labels, provides support for depiction, text, actions and intent states
- `<Table />`, `<TableExpandHeader />`, `<TableRow />`, `<TableExpandRow />` and `<TableCell />` elements
    - Carbon based elements
    - other table elements are still used directly from the Carbon library
- `<TestIcon />`: test icons without the need to define them via a canonical name before.
- `<Card />` property
    - `whitespaceAmount`: controls how much whitespace is displayed within the card subelements
- `<CardContent />` (react flow) property
    - `noFlexHeight`: changes the behaviour how the component uses the remaining space inside the Card element
- `<Divider />` properties
    - `width`: width of the horizontal rule
    - `alignment`: horizontal alignment of the horizontal rule
- `<EdgeDefault />` (react flow) properties
    - `strokeType`: overwrites the default style how the edge stroke is displayed
    - `intent`: visual feedback about the current state of the edge
    - `highlightColor`: color(s) of used highlights to mark the edge
- `<Markdown />` property
    - `linkTargetName`: browser target name to open links from the Markdown content
- `<MultiSelect />` property
    - `requestDelay`: To delay requests on query changes and only fire the most recent request.
- `<NodeContent />` (react flow) properties
    - `leftElement`: any element that should be displayed before the node label
    - `labelSubline`: displayed under the label in the header
    - `fullWidth`: stretches the node to the full available width, e.g. when used outside React Flow context
    - `enlargeHeader`: increase hight of header
    - `border`: property to overwrite default styles
    - `intent`: visual feedback about the current state of the node
    - `highlightColor`: color(s) of used highlights to mark the node, together with `intent` it replaces `highlightedState`
- `<Pagination />` property
    - `hideBorders`: element is displayed without dividing borders
- `<Tag />` property
    - add support for `intent` property
- `<TextField />` and `<TextArea />` property
    - `invisibleCharacterWarning`: callback to warn of invisible, hard to spot characters in the input text.
    - `intent`: state of the text field
- `<ReactFlow />` property
    - `scrollOnDrag`: Support to scroll the pane when going beyond the pane borders on all drag and connection operations.
- `<SilkActivityControl />` property
    - `executePrioritized` that is executed when the 'start prioritized' button is clicked while an activity is waiting for execution.
- `<WhiteSpaceContainer />` property
    - `linebreakForced`: insert line breaks within an otherwise unbreakable string to prevent text from overflowing the container

### Changed

- use option `--outputCss` for `yarn compile-scss` to get the transpiled CSS echoed out
- upgrade to Carbon icons v11
- switch from `carbon-components` to `@carbon/styles`
- `<GridRow />` property `dontWrapColumns=true` only works for grids on medium sized and larger viewports
- `<NodeContent />` animation is now displayed on the border, not by a pulsing shadow anymore
- `<NodeDefault />`, `<NodeContent />` and `<HandleDefault />` support now React Flow 9 and 10

### Fixed

- `<WorkspaceContent />`: do not prevent wrapping the columns of the included grid
- `<SingleLineCodeEditor />`: Convert multi-line initial value to a single line value.
- `<MenuItem />`: do not display empty icon wrapper.
- `<MultiSelect />`: Requests e.g. on slow networks could get mixed up, resulting in not showing the most recent results.

### Deprecated

- `<Grid />` property `fullWidth` is now deprecated as grids are always used for the full viewport width
- `<NodeContent />` property `highlightedState` is replaced by `intent` and `highlightColor` and should not be used anymore
- `<CardHeader />` properties `densityHigh` and `hasSpacing` are now deprecated, use `Card.whitespaceAmount` now
- `<TextField />` properties `hasStatePrimary`, `hasStateSuccess`, `hasStateWarning` and `hasStateDanger` are now deprecated, use `intent` now

## [23.0.0] - 2022-11-18

### Added

- `<CodeEditor />` element based on `CodeMirror` library, supporting Markdown, Python, Sparql, SQL, Turtle and XML syntax
- `<HoverToggler />` element that allows to switch elements when hovered over.
- `<InteractionGate />` element that can wrap content that need to be blocked from user interactions, it also has options to display a spinner as overlay
- `<Tree />` component
- `<TabPanel />` component that can be used if `<Tabs />` is used in uncontrolled mode.
- `<ReactFlowMarkers />` custom markers for ReactFlow edges, currently one new marker `arrowClosed-inverse` available
- `<StickyNoteNode />`, usable by `stickynote` type in react flow editors for workflows and linking rules
- `CssCustomProperties` and `getColorConfiguration` utilities can be used to exchange color configurations between SCSS and JS
- `decideContrastColorValue` method to get a second color related to the lightness of the testes input color
- `<SimpleDialog />`: properties `showFullScreenToggler` and `startInFullScreenMode`
- `<EdgeDefault />`: new properties for the edge data
    - `markerStart` allows to add a marker to the edge starting point
    - `inversePath` allows to inverse the edge direction
    - `renderLabel` function to render fully custom edge label including any ReactNode
- `<NodeContent />`: property `footerContent` to add footer content to a react flow node
- `<AutoSuggestion>`: properties `autoCompletionRequestDelay` and `validationRequestDelay`, to configure the delay when a request is sent after nothing is typed in anymore.
- `<FieldItemRow`: property `justifyItemWidths` to display all children using equal width inside the row
- `<BreadcrumbList />`: properties `ignoreOverflow` and `latenOverflow`, that can be used to implement a second overflow strategy beside BlueprintJS overflow list, for example in case the overflow list leads to re-rendering loops
- `<Spinner />`: `showLocalBackdrop` property to include backdrop behind spinner making the background less visible
- `<ContextMenu />`: `disabled` property that disables the button to open the menu.
- `<Tooltip />`: properties `markdownEnabler` and `markdownProps` to enable better formatted tooltips with options for line breaks, etc.
- `<AutoCompleteField />`: `onlyDropdownWithQuery` property to prevent dropdown as long as the input field is empty
- large addition to the Storybook, we almost doubled available components and stories

### Fixed

- allow children of `<Accordion />` item to get calculated based on their DOM sizes
- add borders to CodeMirror editor area and include display of focused state
- GUI elements library can be now used easier in applications because it does not force usage of SCSS modules via JS/Webpack4
- fixed ReactFlow stories re-rerender on configuration change
- fix used font family and layout of `<AutoSuggestion />` element, and justify it with the other single line text inputs
- fix condition to include the class name of a `<TagList />` and set maximum width for the items
- fixed `<MultiSelect />` to correctly update created items that are selected while still maintaining a cache of all newly created items
- do not change cursor to pointer by default on tooltip targets

### Changed

- move style imports of CodeMirror layout to `extensions`
- color configurations for react flow editor are not exported as modules anymore, they need to be fetched by `getColorConfiguration` method in JS directly
- BlueprintJS was upgraded to a recent v4
    - elements were also upgraded to usage of `Popover2`, `Tooltip2`, `Select2`, `MultiSelect2` and `Breadcrumbs2`
    - this comes also with a necessary switch from `node-sass` to `sass` package, a javascript port from the original dart sass library, see migration notes to update your build process
- `<TextField />` and `<AutoCompleteField />` now include a `title` attribute on the natively used `input` element to show the value if it is `disabled` or `readOnly`
- flashing color regarding the intent state of a `<TextField />`
- `<AutoCompleteField />`: Add 'hasBackDrop' parameter to use a backdrop for its popover in order for outside clicks to always close the popover. Default: false

### Migration notes

- old `{ colors }` imports for `cmem/react-flow/configurations/*` do not keep working anymore, use `getColorConfiguration` method now
- `<IconButton>`: `tooltipOpenDelay` was removed, use `tooltipProps.hoverOpenDelay` directly
- `<FieldItem>`: `labelAttributes` was renamed to `labelProps`
- `<MenuItem>`: this element now extends directly the Blueprint element, so `internalProps` was removed, use properties directly on `MenuItem`
- `<AutoCompleteField>`: `popoverProps` was renamed to `contextOverlayProps`
- `<Button>`: `tooltipProperties` was renamed to `tooltipProps`
- `<ContextMenu>`: use `contextOverlayProps` to route properties to the overlay element
- `<Icon>`: `tooltipProperties` was renamed to `tooltipProps`, `tooltipOpenDelay` was removed, use `tooltipProps.hoverOpenDelay` directly
- `<Label>`: `tooltipProperties` was renamed to `tooltipProps`
- `<MultiSelect>`: `popoverProps` was renamed to `contextOverlayProps`
- `<Select>`: `popoverProps` was renamed to `contextOverlayProps`
- `<Tooltip>`: this element now extends directly the Blueprint element, so `tolltipProps` was removed, use properties directly on `Tooltip`
- `<BreadcrumbItem>`: `IBreadcrumbItemProps` interface was renamed to `BreadcrumbItemProps`
- `BreadcrumbList`: `IBreadcrumbListProps` interface was renamed to `BreadcrumbListProps`

#### Switch from `node-sass` to `sass`

1. Remove `node-sass` and add `sass` package via npm or yarn:
    ```
    $ yarn remove node-sass && yarn add --dev sass
    ```
2. Include `sass` and our configuration
    ```
    const sass = require('sass');
    const sassRenderSyncOptions = require("@eccenca/gui-elements/config/sassOptions");
    ```
3. Configure the webpack `sass-loader`, you can extend this by options regarding the provided loader interface
    ```
    {
        loader: "sass-loader",
        options: {
            implementation: sass,
            sassOptions: sassRenderSyncOptions,
        },
    }
    ```

## [22.1.0] - 2022-05-16

### Added

- `MultiSelect` element that let select multiple options and adding new elements.
- `ReactFlow` element with `configuration` property to load it with pre-set configurations for node and edge types
- `Tab` element got new property for `backgroundColor`
- Support highlighting of div elements via `eccgui-container--highlighted` class
- Allow DefaultNode's execution buttons to read and adjust state of the node content in order for them to have effects on the node content
- `letPassWheelEvents` property for `<NodeContent />` elements to enable/disable mouse wheel event propagation to the react flow zoom pane
- `scrollinOnFocus` property for `<Card />` element, enables card to scroll controlled into the viewport
- `slideOutOfNode` property for `<NodeContentExtension />` element, by default it is disabled
- `labelWrapper` and `hasSpacing` properties for `<ActivityControlWidget />` to enable more control over its display from outside
- `noScrollbarsOnChildren` property for `<HtmlContentBlock />` to allow merging scroll bars of both axes

### Fixed

- text color of button inside `<Notification />` element is not changed when it has an explicit intent state
- use correct import paths in ESM distribution exports
- correct alignment of children in vertical toolbar

### Changed

- Allow `round` attribute in `Tag` component
- Allow tooltips on buttons only if they do not set on `loading` state
- Improve routing calculations of `<ReactFlow />` edges reagrding our current use cases
- Expose `<NodeTools />` menu API to ouside elements
- `<ActivityExecutionErrorReportModal />` now offers always the option to display it in fullscreen size

### Deprecated

- deprecated `<Tabs/>` interface for tab items was removed, if necessary it can be used now from `legacy-repelacements` imports

## [22.0.1] - 2022-04-11

### Fixed

- make used package version more stable, re-allowing also a yarn lock file
- correct documentation about package registry

## [22.0.0] - 2022-04-08

### Added

- `Tag` element got new property for `backgroundColor`
- Styles for footnotes and task lists, rendered by Markdown GFM parser.
- React-Flow `NodeContent` element can now be extented by `contentExtension` property containing a `NodeContentExtension` element.

### Fixed

- Add missing import to `components/Spinner/Spinner.tsx`.
- Add bottom white space in tables in content block elements.
- `fullWidth` on/off display of `TextField` is now working like expected

### Changed

- `TextField` elements are using `fullWidth=true` by default
- `SearchField` uses now by default `"operation-search"` as `leftIcon`

### Deprecated

- `SimpleDialog` element now uses `intent` property instead of `intentClassName`

## [21.11.1] 2021-11-24

### Added

- Changelog documentation
- Readme project overview

## 21.11

### Added

- Iframe and IframeModal basic elements
- Support for special components shared between applications of the eccenca Corporate Memory GUI
    - ActivityControl widget
    - ContentBlobToggler component
    - Markdown parser widget
- Support animated NodeDefault shadows to visualize activities
- Height of NodeDefault can be aligned to number of handles
- React-Flow Minipmap can be used for navigation on canvas
- Support more icons
- Support intent states for Icon

### Changed

- ApplicationContainer is not based on Carbon anymore
    - sidenav expansion state must be managed outside of that element now
- OverviewItemActions can be shown only when OverviewItem is hovered
- Rail naviagtion is openen just after a short delay to prevent openeing on wrong hover actions
- Use own property to hide overflow content in ToolbarSection

### Fixed

- Stabilize icon dimensions
- Small font size amrkup now works inside HTML content block
- Stabilize tabs
- Do not ignore size and stroke properties for Spinner

## 21.06

### Added

- First release, it provides:
    - Basic GUI elements based on BlueprintJS and IBM Carbon Design System
        - Accordion
        - Application layout
        - AutocompleteField
        - Breadcrumb
        - Button
        - Card
        - Checkbox
        - ContextOverlay
        - Dialog
        - Form
        - Grid
        - Icon
        - Intent
        - Label
        - Link
        - Menu
        - Notification
        - NumericInput
        - OverviewItem
        - Pagination
        - PropertyValuePair
        - RadioButton
        - Separation
        - SimpleTable
        - Spinner
        - Structure
        - Switch
        - Tabs
        - Tag
        - TagInput
        - TextField
        - Toolbar
        - Tooltip
        - Typography
        - Workspace view parts
    - Extensions for React-Flow
        - EdgeDefault
        - EdgeStep
        - EdgeTools
        - HandleContent
        - HandleDefault
        - NodeDefault
        - NodeTools
