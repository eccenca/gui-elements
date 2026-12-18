import React, { useEffect, useState } from "react";
import {
    HTMLInputProps as BlueprintHTMLInputProps,
    InputGroupProps as BlueprintInputGroupProps,
    Menu as BlueprintMenu,
    mergeRefs,
} from "@blueprintjs/core";
import {
    ItemListRenderer as BlueprintItemListRenderer,
    ItemRenderer as BlueprintItemRenderer,
    renderFilteredItems,
    Suggest as BlueprintSuggest,
} from "@blueprintjs/select";

import { preventReactFlowDragClass } from "../../cmem/react-flow/ReactFlow/constants";
import { CLASSPREFIX as eccgui } from "../../configuration/constants";
import type { ContextOverlayProps } from "../ContextOverlay/ContextOverlay";
import { IconButton } from "../Icon/IconButton";
import { Menu } from "../Menu/Menu";
import { MenuItem, MenuItemProps } from "../Menu/MenuItem";
import { Notification } from "../Notification/Notification";
import { Spinner } from "../Spinner/Spinner";
import { Highlighter } from "../Typography/Highlighter";
import { OverflowText } from "../Typography/OverflowText";

import { SuggestFieldItemRendererModifierProps } from "./interfaces";

type SearchFunction<T> = (value: string, isCurrent: () => boolean) => T[] | Promise<T[]>;

const messageRoleStructures: Partial<Record<React.AriaRole, MenuItemProps["roleStructure"]>> = {
    listbox: "listoption",
    list: "listitem",
    menu: "menuitem",
    none: "none",
    presentation: "none",
};

function errorDetails(error: unknown): string {
    return error && typeof error === "object" && "message" in error && typeof error.message === "string"
        ? error.message
        : "";
}

/**
 * Parameters for the auto-complete field parameterized by T and U.
 * @param T is the input data structure/type of the items that can be selected.
 * @param UPDATE_VALUE The value type that will be pushed into the onChange callback.
 */
export interface SuggestFieldProps<T, UPDATE_VALUE> {
    /**
     * Additional class names.
     */
    className?: string;
    /**
     * Returns suggestions for the input text. Call isCurrent before applying any caller-owned side effects.
     */
    onSearch: SearchFunction<T>;
    /** Change this key when the same search query may return different results, e.g. after switching projects. */
    searchContextKey?: string;

    /**
     * Fired when value selected from input
     * @param value The value that has been converted with itemValueSelector.
     * @param e     The event
     */
    onChange?(value: UPDATE_VALUE, e?: React.SyntheticEvent<HTMLElement>): void;

    /**
     * The initial value for the auto-complete input field
     */
    initialValue?: T;

    /**
     * Returns the UI representation of the selectable items.
     * If the return value is a string, a default render component will be displayed with search highlighting.
     *
     * @param item  The item that should be displayed as an option in the select list.
     * @param query The current search query
     * @param modifiers Modifiers for rendered elements, e.g. active, disabled.
     * @param handleClick The function that needs to be called when the rendered item gets clicked. Else a selection
     *                    via mouse is not possible. This only needs to be used when returning a JSX.Element.
     */
    itemRenderer(
        item: T,
        query: string,
        modifiers: SuggestFieldItemRendererModifierProps,
        handleClick: (event?: React.MouseEvent<HTMLElement>) => void,
    ): string | React.JSX.Element;

    /** Renders the string that should be displayed in the input field after the item has been selected.
     */
    itemValueRenderer(item: T): string;

    /**
     * Selects the part from the auto-completion item that is called with the onChange callback.
     * @param item The selected item that should be converted to the value that onChange is called with.
     */
    itemValueSelector(item: T): UPDATE_VALUE;

    /** The string representation of the actual value, i.e. without meta data etc. This will be used to compare if values are equal. */
    itemValueString(item: T): string;

    /** The text that should be displayed when no search result has been found and no custom entry can be created. */
    noResultText: string;

    /**
     * Props to spread to the underlying input field. This is BlueprintJs specific. To control this input, use
     * `query` and `onQueryChange` instead of `inputProps.value` and
     * `inputProps.onChange`.
     */
    inputProps?: BlueprintInputGroupProps & BlueprintHTMLInputProps;

    /**
     * Optional props of the internally used `<ContextOverlay/>` element..
     */
    contextOverlayProps?: Partial<Omit<ContextOverlayProps, "content" | "children">>;

    /** Defines if a value can be reset, i.e. a reset icon is shown and the value is set to a specific value.
     *  When undefined, a value cannot be reset.
     */
    reset?: {
        /** Returns true if the currently set value can be reset, i.e. set to the resetValue. The reset icon is only
         *  shown if true is returned. */
        resettableValue(value: T): boolean;

        /** The value onChange is called with when a reset action is triggered. */
        resetValue: UPDATE_VALUE;

        /** The reset button text that is shown on hovering over the reset icon. */
        resetButtonText: string;
    };

    /** If enabled the auto completion component will auto focus. */
    autoFocus?: boolean;

    /** Contains methods for new item creation. If undefined no new, custom items can be created. */
    createNewItem?: {
        /** Creates a new item from the query. */
        itemFromQuery: (query: string) => T;

        /** Renders how the option to newly create an item should look like in the selection list. */
        itemRenderer: (
            query: string,
            modifiers: SuggestFieldItemRendererModifierProps,
            handleClick: React.MouseEventHandler<HTMLElement>,
        ) => React.JSX.Element | undefined;

        /** If the new item option will always be shown as the first entry in the suggestion list, else it will be the last entry.
         * @default false
         */
        showNewItemOptionFirst?: boolean;
    };

    /** Dropdown is only rendered when the query has a value (input field is not empty). */
    onlyDropdownWithQuery?: boolean;

    /** If true the input field will be disabled. */
    disabled?: boolean;

    /** The value to which the search query should be reset after the popover closes.
     *  By default the query is reset to the result of itemValueRenderer(selectedValue).
     *
     * @param selectedValue The currently selected value.
     */
    resetQueryToValue?(selectedValue: T): string;

    /** If an error occurs during the auto-completion request, the error details will be prefixed with this string. */
    requestErrorPrefix?: string;

    /** Creates a backdrop when the popover is shown that captures outside clicks in order to close the popover.
     * This is needed if other components on the same page are swallowing events, e.g. the react-flow canvas.
     * hasBackDrop should then be set to true in these cases otherwise the popover won't close when clicking those other components.
     **/
    hasBackDrop?: boolean;

    /**
     * Use the full available width of the parent container.
     */
    fill?: boolean;
    /** Fetches more options for the current search. */
    loadMoreResults?: (isCurrent: () => boolean) => Promise<T[] | undefined>;
    /**
     * Props of the list element of the options.
     * Its `role` defaults to `listbox`, change it e.g. to `list` if the options contain interactive content.
     * The `id` is always set internally, the input field references the list by it.
     */
    menuProps?: Omit<React.HTMLAttributes<HTMLUListElement>, "id">;
}

/**
 * A component with the appearance of an input field that allows to select and optionally create new items.
 * It shows suggestions for the entered text from which the user can select any option.
 *
 * It has the following fixed behavior:
 *
 * - When not focused, a different representation of the item value can be shown, e.g. the label of the value.
 * - When changing an existing item the input text is set to the original value in order to be able to edit the original value.
 * - When for a specific input text, the only item returned is the currently set item itself, all items are shown below it, to make
 *   clear that there are still other items to choose from.
 * - The suggestions are fetched with a short delay, so not too many unnecessary requests are fired.
 * - Items where itemRenderer returns a string have a default representation, i.e. highlighting of search words, active flag etc.
 */
export function SuggestField<T, UPDATE_VALUE>(props: SuggestFieldProps<T, UPDATE_VALUE>) {
    const {
        className,
        reset,
        noResultText,
        disabled = false,
        onlyDropdownWithQuery = false, // FIXME: this should be `true` by default, otherwise similarity to `<Select />` is very close
        itemValueSelector,
        itemRenderer,
        onSearch,
        searchContextKey,
        onChange,
        initialValue,
        autoFocus = false,
        createNewItem,
        itemValueRenderer,
        resetQueryToValue,
        itemValueString,
        requestErrorPrefix = "",
        hasBackDrop = false,
        fill = true,
        loadMoreResults,
        menuProps,
        ...otherProps
    } = props;
    const [selectedItem, setSelectedItem] = useState<T | undefined>(initialValue);
    // If the selection list elements are currently fetched from the backend
    const [listLoading, setListLoading] = useState<boolean>(false);

    const [queryState, setQuery] = useState({ text: "" });
    const query = queryState.text;
    const currentQuery = React.useRef("");
    const activeSearch = React.useRef<{ ready: boolean; pagePending: boolean }>();
    // If the input field has focus
    const [inputHasFocus, setInputHasFocus] = useState<boolean>(false);
    const [highlightingEnabled, setHighlightingEnabled] = useState<boolean>(true);
    const [requestError, setRequestError] = useState<string | undefined>(undefined);

    // The suggestions that match the user's input
    const [filtered, setFiltered] = useState<T[]>([]);
    // The combobox input, referencing the active option via `aria-activedescendant`
    const inputRef = React.useRef<HTMLInputElement | null>(null);
    // IDs of the rendered options, by item key
    const optionIds = React.useRef(new Map<string, string>());
    const generatedId = React.useId();
    const createNewItemId = `${generatedId}-create`;
    // Blueprint's `Suggest` references a list ID that its `QueryList` overrides, so the list ID is set here for both
    const listboxId = `${generatedId}-listbox`;
    const activeDescendantFrame = React.useRef<number>();
    // The active option as last reported by Blueprint
    const activeOption = React.useRef<{ item: T | null; isCreateNewItem: boolean }>({
        item: null,
        isCreateNewItem: false,
    });
    useEffect(() => {
        return () => {
            if (activeDescendantFrame.current !== undefined) {
                cancelAnimationFrame(activeDescendantFrame.current);
            }
        };
    }, []);

    const readOnly = !!otherProps.inputProps?.readOnly;

    const updateQuery = (nextQuery: string) => {
        if (currentQuery.current !== nextQuery) {
            currentQuery.current = nextQuery;
            activeSearch.current = undefined;
            setQuery({ text: nextQuery });
        }
    };

    // Sets the query to the item value if it has a valid string value
    const setQueryToSelectedValue = (item?: T) => {
        if (item) {
            // If new values can be created, always reset the query value to the actual value of the selected item.
            // This e.g. prevents that the "create new" option will be shown, since an item with the same value already exists.
            const defaultResetValue: string = createNewItem
                ? (itemValueString(item) as string)
                : itemValueRenderer(item);
            const resetVal = resetQueryToValue ? resetQueryToValue(item) : defaultResetValue;
            updateQuery(resetVal);
        }
    };

    // The key for the option elements
    const itemKey = (item: T): string => {
        return itemValueString(item);
    };

    useEffect(() => {
        setQueryToSelectedValue(selectedItem);
    }, [selectedItem]);

    React.useLayoutEffect(() => {
        if (disabled || readOnly || !inputHasFocus) {
            setListLoading(false);
            return;
        }
        const search = { ready: false, pagePending: false };
        activeSearch.current = search;
        const isCurrent = () => activeSearch.current === search;
        setListLoading(true);
        // The options are replaced by a loading indicator
        inputRef.current?.removeAttribute("aria-activedescendant");
        setRequestError(undefined);
        const timeout = window.setTimeout(async () => {
            if (isCurrent()) {
                search.ready = await fetchQueryResults(query, isCurrent);
            }
        }, 200);
        return () => {
            window.clearTimeout(timeout);
            if (isCurrent()) activeSearch.current = undefined;
        };
    }, [inputHasFocus, queryState, disabled, readOnly, searchContextKey]);

    // We need to fire some actions when the auto-complete widget gets or loses focus
    const handleOnFocusIn = () => {
        setInputHasFocus(true);
    };

    const handleOnFocusOut = () => {
        activeSearch.current = undefined;
        setInputHasFocus(false);
    };

    // On popover close reset query to selected item
    const onPopoverClose = () => {
        inputRef.current?.removeAttribute("aria-activedescendant");
        // Reset query to selected value when loosing focus, so the selected value can always be edited.
        setQueryToSelectedValue(selectedItem);
        // Reset option list when the popover closes, so next use there is not displayed a stale list
        setFiltered([]);
    };

    // Triggered when an item from the selection list gets selected
    const onSelectionChange = (value: T, e?: React.SyntheticEvent<HTMLElement>) => {
        setSelectedItem(value);
        onChange?.(itemValueSelector(value), e);
        setQueryToSelectedValue(value);
    };

    const areEqualItems = (itemA: T, itemB: T) => itemValueSelector(itemA) === itemValueSelector(itemB);

    // Return the index of the item in the array based on the itemValueRenderer value
    const itemIndexOf = (arr: T[], searchItem: T): number => {
        let idx = -1;
        const searchItemString = itemValueString(searchItem);
        arr.forEach((v, i) => {
            if (itemValueString(v) === searchItemString) {
                idx = i;
            }
        });
        return idx;
    };

    // Fetches the results for the given query
    const fetchQueryResults = async (input: string, isCurrent: () => boolean): Promise<boolean> => {
        try {
            let result = await onSearch(input, isCurrent);
            if (!isCurrent()) return false;
            const onlySelectItemReturned =
                result.length <= 1 &&
                selectedItem &&
                input.length > 0 &&
                (itemValueRenderer(selectedItem) === input || itemValueString(selectedItem) === input);
            let enableHighlighting = true;
            if (onlySelectItemReturned) {
                // If the auto-completion only returns no suggestion or the selected item itself, query with empty string.
                const emptyStringResults = await onSearch("", isCurrent);
                if (!isCurrent()) return false;
                // Disable highlighting, since we used empty string search
                enableHighlighting = false;
                // Put selected item at the top if it is not in the result list
                if (!!selectedItem && itemIndexOf(emptyStringResults, selectedItem) > -1) {
                    // Do not mutate original array
                    const withoutSelected = [...emptyStringResults];
                    withoutSelected.splice(itemIndexOf(emptyStringResults, selectedItem), 1);
                    result = [selectedItem, ...withoutSelected];
                } else {
                    result = emptyStringResults;
                }
            }
            setHighlightingEnabled(enableHighlighting);
            setFiltered(result);
            return true;
        } catch (error) {
            if (isCurrent()) {
                setRequestError(requestErrorPrefix + errorDetails(error));
            }
            return false;
        } finally {
            if (isCurrent()) setListLoading(false);
        }
    };

    // Renders the item in the selection list
    const optionRenderer: BlueprintItemRenderer<T> = (item, { handleClick, id, modifiers, query }) => {
        if (!modifiers.matchesPredicate) {
            return null;
        }
        if (id) {
            optionIds.current.set(itemKey(item), id);
        }
        const relevantModifiers: SuggestFieldItemRendererModifierProps = {
            id,
            active: modifiers.active,
            disabled: modifiers.disabled,
            highlightingEnabled: highlightingEnabled,
        };

        const renderedItem = itemRenderer(item, query, relevantModifiers, (event) =>
            handleClick(event as React.MouseEvent<HTMLElement>),
        );
        if (typeof renderedItem === "string") {
            return (
                <MenuItem
                    roleStructure="none"
                    role="option"
                    id={id}
                    aria-selected={modifiers.active}
                    tabIndex={-1}
                    active={modifiers.active}
                    disabled={modifiers.disabled}
                    key={itemKey(item)}
                    onClick={handleClick}
                    text={
                        <OverflowText>
                            {!highlightingEnabled ? (
                                renderedItem
                            ) : (
                                <Highlighter label={renderedItem} searchValue={query} />
                            )}
                        </OverflowText>
                    }
                />
            );
        } else {
            return renderedItem;
        }
    };
    // Resets the selection
    const clearSelection = (resetValue: UPDATE_VALUE) => () => {
        setSelectedItem(undefined);
        onChange?.(resetValue);
        updateQuery("");
    };
    const requestErrorRenderer = () => {
        return <Notification intent="danger" message={requestError} />;
    };
    // Structure of message items in the list, e.g. "no results", regarding the list role
    const messageRoleStructure: MenuItemProps["roleStructure"] =
        (menuProps?.role && messageRoleStructures[menuProps.role]) || "listoption";
    // Points the combobox to the active option, so it is announced while the focus stays in the input field
    // Blueprint reports the active item before the changed list is rendered, so the option is looked up in the next frame.
    const syncActiveDescendant = () => {
        if (activeDescendantFrame.current !== undefined) {
            cancelAnimationFrame(activeDescendantFrame.current);
        }
        activeDescendantFrame.current = requestAnimationFrame(() => {
            activeDescendantFrame.current = undefined;
            const { item: activeItem, isCreateNewItem } = activeOption.current;
            const optionId = isCreateNewItem
                ? createNewItemId
                : activeItem !== null
                  ? optionIds.current.get(itemKey(activeItem))
                  : undefined;
            if (optionId && document.getElementById(optionId)) {
                inputRef.current?.setAttribute("aria-activedescendant", optionId);
            } else {
                inputRef.current?.removeAttribute("aria-activedescendant");
            }
        });
    };
    const handleActiveItemChange = (activeItem: T | null, isCreateNewItem: boolean) => {
        activeOption.current = { item: activeItem, isCreateNewItem };
        syncActiveDescendant();
    };
    // Blueprint keeps the active item without reporting it again if it is still part of new results,
    // so the reference is restored after the loading indicator has been replaced by the options.
    useEffect(() => {
        if (!listLoading) {
            syncActiveDescendant();
        }
    }, [listLoading, filtered]);
    // Optional clear button to reset the selected value
    const clearButton =
        !readOnly && !disabled && reset && selectedItem != null && reset.resettableValue(selectedItem) ? (
            <IconButton
                data-test-id={
                    (otherProps.inputProps?.id ? `${otherProps.inputProps.id}-` : "") + "auto-complete-clear-btn"
                }
                name="operation-clear"
                text={reset.resetButtonText}
                onClick={clearSelection(reset.resetValue)}
            />
        ) : undefined;
    // Additional properties for the input element of the auto-completion widget
    const updatedInputProps: BlueprintInputGroupProps & BlueprintHTMLInputProps = {
        rightElement:
            clearButton || onlyDropdownWithQuery === false ? (
                <>
                    {clearButton}
                    {onlyDropdownWithQuery === false && (
                        <IconButton
                            name={"toggler-caretdown"}
                            onClick={(e: React.MouseEvent<HTMLElement>) => {
                                const target = e.currentTarget
                                    .closest(`.${eccgui}-autocompletefield__input`)
                                    ?.querySelector("input");
                                (target as HTMLElement).focus();
                                e.stopPropagation();
                            }}
                        />
                    )}
                </>
            ) : undefined,
        autoFocus: autoFocus,
        onBlur: handleOnFocusOut,
        onFocus: handleOnFocusIn,
        "aria-controls": listboxId,
        ...otherProps.inputProps,
        inputRef: mergeRefs(inputRef, otherProps.inputProps?.inputRef),
        title:
            selectedItem !== undefined && (readOnly || disabled)
                ? itemValueString(selectedItem)
                : otherProps.inputProps?.title,
    };
    const preventOverlayOnReadonly = readOnly ? { isOpen: false } : {};
    const updatedContextOverlayProps: Partial<Omit<ContextOverlayProps, "content" | "children">> = {
        minimal: true,
        matchTargetWidth: fill,
        popoverClassName: `${eccgui}-autocompletefield__options`,
        onClosed: onPopoverClose,
        ...otherProps.contextOverlayProps,
        ...preventOverlayOnReadonly,
        // Needed to capture clicks outside of the popover, e.g. in order to close it.
        hasBackdrop: hasBackDrop,
    };
    if (selectedItem !== undefined) {
        // Makes sure that even when an empty string is selected, the placeholder won't be shown.
        updatedInputProps.placeholder = "";
    }
    // For some reason Typescript is not able to infer the union type from the ternary expression
    const createNewItemPosition: "first" | "last" = createNewItem?.showNewItemOptionFirst ? "first" : "last";
    const createNewItemProps = createNewItem
        ? {
              createNewItemFromQuery: createNewItem.itemFromQuery,
              createNewItemRenderer: (
                  query: string,
                  active: boolean,
                  handleClick: React.MouseEventHandler<HTMLElement>,
              ) => {
                  if (selectedItem && query === itemValueString(selectedItem)) {
                      // Never show create new item option if the same item is already selected
                      return undefined;
                  } else {
                      return createNewItem!.itemRenderer(
                          query,
                          { id: createNewItemId, active, highlightingEnabled: false },
                          handleClick,
                      );
                  }
              },
              createNewItemPosition,
          }
        : {};

    const initialContent = onlyDropdownWithQuery ? null : undefined;
    const noResults = <MenuItem roleStructure={messageRoleStructure} disabled={true} text={noResultText} />;

    // Like the default list of Blueprint's `QueryList`, but with the list ID that is referenced by the input field
    const renderItemList: BlueprintItemListRenderer<T> = (listProps) => {
        if (listLoading) {
            return (
                <Menu role="listbox" {...listProps.menuProps} id={listboxId}>
                    <MenuItem disabled={true} text={<Spinner position={"inline"} />} />
                </Menu>
            );
        }
        const createItemView = listProps.renderCreateItem();
        const menuContent = renderFilteredItems(listProps, createItemView != null ? null : noResults, initialContent);
        if (menuContent == null && createItemView == null) {
            return null;
        }
        const createFirst = createNewItemPosition === "first";
        return (
            <BlueprintMenu role="listbox" {...listProps.menuProps} id={listboxId} ulRef={listProps.itemsParentRef}>
                {createFirst && createItemView}
                {menuContent}
                {!createFirst && createItemView}
            </BlueprintMenu>
        );
    };

    const handleMenuScroll = React.useCallback(
        async (event: React.UIEvent<HTMLElement>) => {
            const menu = event.currentTarget;
            const { scrollTop, scrollHeight, clientHeight } = menu;
            const search = activeSearch.current;
            // Check if scrolled to the bottom of the list
            if (
                Math.round(scrollTop + clientHeight) >= scrollHeight &&
                loadMoreResults &&
                search?.ready &&
                !search.pagePending
            ) {
                const isCurrent = () => activeSearch.current === search;
                search.pagePending = true;
                try {
                    const results = await loadMoreResults(isCurrent);
                    if (results && isCurrent()) {
                        setFiltered((prev) => [...prev, ...results]);
                        setTimeout(() => {
                            if (isCurrent()) {
                                menu.scrollTop = scrollTop; // Safari adaptation
                                menu.scrollTo({ left: 0, top: scrollTop, behavior: "auto" });
                            }
                        });
                    }
                } catch (error) {
                    if (isCurrent()) {
                        setRequestError(requestErrorPrefix + errorDetails(error));
                    }
                } finally {
                    search.pagePending = false;
                }
            }
        },
        [loadMoreResults, requestErrorPrefix],
    );

    return (
        <BlueprintSuggest<T>
            className={`${eccgui}-suggestfield ${eccgui}-autocompletefield__input` + (className ? ` ${className}` : "")}
            disabled={disabled}
            // Need to display error messages in list
            items={requestError ? [requestError as unknown as T] : filtered}
            initialContent={initialContent}
            inputValueRenderer={selectedItem !== undefined ? itemValueRenderer : () => ""}
            itemRenderer={requestError ? requestErrorRenderer : optionRenderer}
            itemsEqual={areEqualItems}
            noResults={noResults}
            onItemSelect={onSelectionChange}
            onActiveItemChange={handleActiveItemChange}
            onQueryChange={updateQuery}
            resetOnQuery={false}
            closeOnSelect={true}
            menuProps={{
                ...menuProps,
                onScroll: (event: React.UIEvent<HTMLUListElement>) => {
                    menuProps?.onScroll?.(event);
                    handleMenuScroll(event);
                },
            }}
            query={query}
            popoverProps={updatedContextOverlayProps}
            popoverContentProps={{ className: preventReactFlowDragClass }}
            selectedItem={selectedItem}
            fill={fill}
            {...createNewItemProps}
            inputProps={updatedInputProps}
            itemListRenderer={renderItemList}
        />
    );
}

export default SuggestField;
