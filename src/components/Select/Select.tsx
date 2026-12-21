import React from "react";
import { Classes as BlueprintClasses, InputGroupProps } from "@blueprintjs/core";
import { executeItemsEqual, Select as BlueprintSelect, SelectProps as BlueprintSelectProps } from "@blueprintjs/select";
import classNames from "classnames";

import { CLASSPREFIX as eccgui } from "../../configuration/constants";
import { Button, ButtonProps } from "../Button/Button";
import { ContextOverlayProps } from "../ContextOverlay";
import Icon from "../Icon/Icon";
import { TestableComponent } from "../interfaces";
import type { TextFieldProps } from "../TextField/TextField";
import { Tooltip } from "../Tooltip/Tooltip";
import OverflowText from "../Typography/OverflowText";

export interface SelectProps<T>
    extends
        TestableComponent,
        Omit<BlueprintSelectProps<T>, "popoverTargetProps" | "popoverContentProps" | "popoverProps" | "popoverRef">,
        Pick<ButtonProps, "icon" | "rightIcon"> {
    /**
     * Converts a custom query into items passed to `onItemSelect`. Use with `createNewItemRenderer`.
     * For restricted input, return an empty array to reject a query and set this prop to `undefined`
     * while creation is unavailable. Hiding the create option alone does not disable keyboard creation.
     * See the CreatingItems story.
     */
    createNewItemFromQuery?: BlueprintSelectProps<T>["createNewItemFromQuery"];
    /**
     * Renders the option for adding a custom value alongside the existing items.
     * Give it a stable ID and connect `inputProps["aria-activedescendant"]` while it is active;
     * clear the reference when the active create option is unavailable. See the CreatingItems story.
     */
    createNewItemRenderer?: BlueprintSelectProps<T>["createNewItemRenderer"];
    /**
     * Textual representation of the the selected value.
     * This is displayed if the select target is not controlled directly via `children` elements.
     */
    text?: string;
    /**
     * Placeholder text displayed for selects without defined `text`.
     * This is displayed if the select target is not controlled directly via `children` elements.
     */
    placeholder?: string;
    /**
     * Intent state of the default select target, displayed like the intent state of a `TextField`.
     * Use `edited` and `removed` to visualize changed and removed values.
     * This is only applied if the select target is not controlled directly via `children` elements.
     */
    intent?: TextFieldProps["intent"];
    /**
     * Tooltip of the default select target, e.g. to explain a selected value that is displayed as symbol.
     * It is also connected as accessible description, so screen readers announce it, too.
     * The tooltip is disabled while the list is open, so it does not cover the list.
     * This is only applied if the select target is not controlled directly via `children` elements.
     */
    tooltip?: ButtonProps["tooltip"];
    /**
     * Additional properties for the tooltip of the default select target.
     */
    tooltipProps?: ButtonProps["tooltipProps"];
    /**
     * Props to spread to `ContextOverlay` that is used to display the dropdown.
     */
    contextOverlayProps?: Partial<
        Omit<ContextOverlayProps, "content" | "defaultIsOpen" | "disabled" | "fill" | "renderTarget" | "targetTagName">
    >;
    /**
     * Event handler to reset search input.
     * Only works with the uncontrolled default select target.
     * If set then `rightElement` is automatically set with an action button to trigger the handler.
     */
    onClearanceHandler?: () => void;
    /**
     * Tooltip to show for the clear button.
     * Only works with the uncontrolled default select target.
     * Set your i18n label, otherwise it falls back to "Reset selection".
     * An empty text only removes the tooltip, the clear button keeps "Reset selection" as accessible name.
     */
    onClearanceText?: string;
    /**
     * If set then a `div` element is used as wrapper.
     * It uses the attributes given via this property.
     */
    wrapperProps?: React.HTMLAttributes<HTMLDivElement>;
}

const onClearanceTextDefault = "Reset selection";

/**
 * Elements inside custom `children` of a non-filterable Select that need to be removed from the Tab order.
 */
const focusableSelectors = "a[href], button, input, select, textarea, summary, [tabindex], [contenteditable=true]";

const restoreAttribute = (element: HTMLElement, attribute: string, value: string | null) => {
    if (value === null) {
        element.removeAttribute(attribute);
    } else {
        element.setAttribute(attribute, value);
    }
};

/**
 * Create a Select box without the HTML select element.
 * It is possible to filter options, as well as to add new options if necessary.
 *
 * **Use this input element when the value is primarily selected from a defined set of elements.**
 */
export function Select<T>({
    contextOverlayProps,
    className,
    children,
    text,
    placeholder = "Select item ...",
    intent,
    tooltip,
    tooltipProps,
    icon,
    rightIcon,
    onClearanceHandler,
    inputProps,
    filterable = true,
    itemRenderer,
    onActiveItemChange,
    onClearanceText = onClearanceTextDefault,
    "data-test-id": dataTestId,
    "data-testid": dataTestid,
    wrapperProps,
    ...otherSelectProps
}: SelectProps<T>) {
    const comboboxRef = React.useRef<HTMLElement | null>(null);
    const blueprintSelectRef = React.useRef<BlueprintSelect<T> | null>(null);
    const tabDestinationRef = React.useRef<HTMLElement | null>(null);
    const tabPressedRef = React.useRef(false);
    const wrapperRef = React.useRef<HTMLDivElement | null>(null);
    const [isListOpen, setIsListOpen] = React.useState(false);
    const itemIds = React.useRef<Array<{ item: T; id: string }>>([]);
    /** focusable elements of custom `children` that were hidden inside the combobox, with their original attributes */
    const hiddenTargetElements = React.useRef(
        new Map<HTMLElement, { tabIndex: string | null; ariaHidden: string | null }>(),
    );

    /**
     * The combobox of a non-filterable Select is the only interactive element, so a custom target can only be presentational.
     * Focusable elements of custom `children` are removed from the Tab order and hidden from screen readers,
     * their original attributes are restored if they are not inside the combobox anymore.
     */
    const secureCustomTarget = () => {
        const combobox = !filterable && children ? comboboxRef.current : null;
        const focusableChildren = combobox
            ? Array.from(combobox.querySelectorAll<HTMLElement>(focusableSelectors))
            : [];
        const hiddenElements = hiddenTargetElements.current;
        hiddenElements.forEach((original, element) => {
            if (!focusableChildren.includes(element)) {
                restoreAttribute(element, "tabindex", original.tabIndex);
                restoreAttribute(element, "aria-hidden", original.ariaHidden);
                hiddenElements.delete(element);
            }
        });
        focusableChildren.forEach((element) => {
            if (!hiddenElements.has(element)) {
                hiddenElements.set(element, {
                    tabIndex: element.getAttribute("tabindex"),
                    ariaHidden: element.getAttribute("aria-hidden"),
                });
            }
            // only set changed attributes, otherwise the mutation observer below would be triggered endlessly
            if (element.getAttribute("tabindex") !== "-1") {
                element.setAttribute("tabindex", "-1");
            }
            if (element.getAttribute("aria-hidden") !== "true") {
                element.setAttribute("aria-hidden", "true");
            }
        });
    };
    const secureCustomTargetRef = React.useRef(secureCustomTarget);
    secureCustomTargetRef.current = secureCustomTarget;

    React.useLayoutEffect(() => {
        if (!filterable) {
            // Blueprint overwrites popoverTargetProps.tabIndex, so set it on the rendered combobox.
            const combobox = wrapperRef.current?.querySelector<HTMLElement>(`.${eccgui}-select[role="combobox"]`);
            if (combobox) {
                combobox.tabIndex = otherSelectProps.disabled ? -1 : 0;
                comboboxRef.current = combobox;
            }
        }
        secureCustomTarget();
    });

    /**
     * Custom `children` may render focusable elements later on, e.g. after loading data,
     * without an update of the Select itself.
     */
    const hasCustomTarget = !!children;
    React.useEffect(() => {
        const wrapper = wrapperRef.current;
        if (filterable || !hasCustomTarget || !wrapper) {
            return;
        }
        const targetObserver = new MutationObserver(() => secureCustomTargetRef.current());
        targetObserver.observe(wrapper, {
            childList: true,
            subtree: true,
            attributes: true,
            attributeFilter: ["tabindex", "aria-hidden", "href", "contenteditable"],
        });
        return () => targetObserver.disconnect();
    }, [filterable, hasCustomTarget]);

    /**
     * Move focus to the Tab destination after Blueprint restored it to the combobox in the next animation frame.
     * If focus was moved again in the meantime, e.g. by a further Tab, that newer destination is used instead.
     */
    const keepTabDestination = (tabDestination: HTMLElement) => {
        let destination = tabDestination;
        const trackFocus = (event: FocusEvent) => {
            if (event.target instanceof HTMLElement && event.target !== comboboxRef.current) {
                destination = event.target;
            }
        };
        document.addEventListener("focusin", trackFocus);
        // Registered after Blueprint's focus restoration, so it runs after it within the same frame.
        requestAnimationFrame(() => {
            document.removeEventListener("focusin", trackFocus);
            const active = document.activeElement;
            if (
                destination.isConnected &&
                destination !== active &&
                (active === comboboxRef.current || active === document.body || active === null)
            ) {
                destination.focus();
            }
        });
    };

    const handleActiveItemChange: BlueprintSelectProps<T>["onActiveItemChange"] = (activeItem, isCreateNewItem) => {
        if (!filterable && comboboxRef.current) {
            const matchingItem = itemIds.current.find(({ item }) =>
                executeItemsEqual(otherSelectProps.itemsEqual, item, activeItem),
            );
            if (matchingItem && !isCreateNewItem) {
                comboboxRef.current.setAttribute("aria-activedescendant", matchingItem.id);
            } else {
                comboboxRef.current.removeAttribute("aria-activedescendant");
            }
        }
        onActiveItemChange?.(activeItem, isCreateNewItem);
    };

    const renderItem: BlueprintSelectProps<T>["itemRenderer"] = (item, props) => {
        if (props.id) {
            itemIds.current[props.index] = { item, id: props.id };
        }
        return itemRenderer(item, props);
    };

    const handleClear = (event: React.SyntheticEvent<Element>) => {
        event.stopPropagation();
        if (otherSelectProps.disabled) {
            return;
        }
        const trigger = event.currentTarget.closest("button");
        onClearanceHandler?.();
        if (filterable) {
            trigger?.focus();
        } else {
            comboboxRef.current?.focus();
        }
    };

    const handleEnterSpaceUsage = (event: React.KeyboardEvent<Element>, triggerClearance: boolean) => {
        event.stopPropagation();
        if (event.key === "Enter" || event.key === " ") {
            event.preventDefault();

            if (triggerClearance) {
                handleClear(event);
            }
        }
    };

    const clearanceText = onClearanceText.trim();
    const clearAction = onClearanceHandler && text && (
        <span
            title={clearanceText || undefined}
            // an empty `onClearanceText` only removes the tooltip, the button always gets an accessible fallback label
            aria-label={clearanceText || onClearanceTextDefault}
            role={"button"}
            tabIndex={otherSelectProps.disabled ? -1 : 0}
            aria-disabled={otherSelectProps.disabled || undefined}
            onClick={handleClear}
            onKeyDown={(e) => handleEnterSpaceUsage(e, false)}
            onKeyUp={(e) => handleEnterSpaceUsage(e, true)}
        >
            <Icon name="operation-clear" />
        </span>
    );
    const defaultRightIcon = (
        <>
            {clearAction}
            {typeof rightIcon === "string" ? (
                <Icon name={rightIcon} />
            ) : (
                (rightIcon ?? <Icon name={"toggler-caretdown"} />)
            )}
        </>
    );
    const defaultText = <OverflowText>{text || placeholder}</OverflowText>;
    const textClassName = text ? "" : BlueprintClasses.TEXT_MUTED;
    const targetClassName = classNames(`${eccgui}-select__target`, {
        [`${eccgui}-intent--${intent}`]: intent,
    });
    const togglerTestIds = {
        "data-test-id": dataTestId ? dataTestId + "_toggler" : undefined,
        "data-testid": dataTestid ? dataTestid + "_toggler" : undefined,
    };

    /**
     * The default target button of a filterable select refers to itself via `aria-labelledby`.
     * Otherwise a connected label, e.g. by `<FieldItem />` via `for`, would replace the button text
     * as accessible name, and screen readers would not announce the selected value anymore.
     * A `<FieldItem />` puts its label ID in front of this self-reference, so both are announced.
     */
    const defaultTargetId = `defaulttarget_${React.useId().replace(/[^a-zA-Z0-9_-]/g, "")}`;

    // The tooltip is only visible on hover, so its content is also connected as description of the focusable element.
    const tooltipDescriptionId = tooltip && !children ? `${defaultTargetId}_tooltip` : undefined;
    // The tooltip of the target is disabled while the list is open, otherwise it could cover the list.
    const targetTooltipProps = {
        fill: otherSelectProps.fill,
        ...tooltipProps,
        disabled: isListOpen || tooltipProps?.disabled,
    };

    const withTooltip = (element: React.JSX.Element) =>
        tooltip ? (
            // The combobox around the target gets the focus, the tooltip target must not be focusable by itself,
            // so the placeholder is not used, it makes its target focusable.
            <Tooltip content={tooltip} {...targetTooltipProps} openOnTargetFocus={false} usePlaceholder={false}>
                {element}
            </Tooltip>
        ) : (
            element
        );

    const defaultTarget = filterable ? (
        <Button
            id={defaultTargetId}
            aria-labelledby={defaultTargetId}
            text={defaultText}
            alignText="left"
            outlined
            fill={otherSelectProps.fill ?? false}
            disabled={otherSelectProps.disabled ?? false}
            icon={icon}
            rightIcon={defaultRightIcon}
            textClassName={textClassName}
            className={targetClassName}
            tooltip={tooltip}
            tooltipProps={targetTooltipProps}
            aria-describedby={tooltipDescriptionId}
            {...togglerTestIds}
        />
    ) : (
        // The combobox gets focus and the label, so the target only needs the look of a button.
        // Its text stays part of the combobox and is announced as the selected value.
        withTooltip(
            <span
                className={classNames(
                    `${eccgui}-button`,
                    targetClassName,
                    BlueprintClasses.BUTTON,
                    BlueprintClasses.OUTLINED,
                    BlueprintClasses.ALIGN_LEFT,
                    {
                        [BlueprintClasses.FILL]: otherSelectProps.fill,
                        [BlueprintClasses.DISABLED]: otherSelectProps.disabled,
                    },
                )}
                {...togglerTestIds}
            >
                {typeof icon === "string" ? <Icon name={icon} /> : icon}
                <span className={classNames(BlueprintClasses.BUTTON_TEXT, textClassName)}>{defaultText}</span>
                {defaultRightIcon}
            </span>,
        )
    );

    // Custom `children` of a filterable select need to manage their accessible name by themselves,
    // e.g. a `button` or `output` as target should refer to itself via `aria-labelledby` like the default target.
    const target = children ?? defaultTarget;

    const selectContent = (
        <BlueprintSelect<T>
            ref={blueprintSelectRef}
            filterable={filterable}
            itemRenderer={renderItem}
            onActiveItemChange={handleActiveItemChange}
            popoverTargetProps={
                filterable
                    ? undefined
                    : {
                          "aria-describedby": tooltipDescriptionId,
                          onFocusCapture: (event) => {
                              comboboxRef.current = event.currentTarget;
                              if (
                                  event.target !== event.currentTarget &&
                                  event.target instanceof Element &&
                                  event.target.matches('[tabindex="-1"]')
                              ) {
                                  event.currentTarget.focus();
                              }
                          },
                          onKeyDownCapture: (event) => {
                              tabPressedRef.current = event.key === "Tab";
                          },
                          onKeyDown: (event) => {
                              // Blueprint opens the list with Space but keeps its default action, scrolling the page.
                              if (event.key === " " && event.target === event.currentTarget) {
                                  event.preventDefault();
                              }
                          },
                          onBlur: (event) => {
                              if (tabPressedRef.current) {
                                  const tabDestination =
                                      event.relatedTarget instanceof HTMLElement ? event.relatedTarget : null;
                                  if (event.currentTarget.getAttribute("aria-expanded") === "true") {
                                      tabDestinationRef.current = tabDestination;
                                      // Blueprint leaves a select-only popover open when Tab moves focus away.
                                      blueprintSelectRef.current?.setState({ isOpen: false });
                                  } else if (tabDestination) {
                                      // Escape may still have a pending animation-frame focus restoration.
                                      keepTabDestination(tabDestination);
                                  }
                              }
                              tabPressedRef.current = false;
                          },
                      }
            }
            popoverProps={
                {
                    minimal: true,
                    matchTargetWidth: otherSelectProps.fill ?? false,
                    ...contextOverlayProps,
                    onOpening: (node) => {
                        setIsListOpen(true);
                        if (filterable) {
                            // Blueprint puts aria-controls on the trigger, but focus moves to the search combobox.
                            const input = node.querySelector<HTMLInputElement>('input[role="combobox"]');
                            const listbox = node.querySelector<HTMLElement>('[role="listbox"][id]');
                            if (input && listbox && !input.hasAttribute("aria-controls")) {
                                input.setAttribute("aria-controls", listbox.id);
                            }
                        } else {
                            const activeOption = node.querySelector<HTMLElement>(
                                `.${BlueprintClasses.ACTIVE}[role="option"][id]`,
                            );
                            if (activeOption) {
                                comboboxRef.current?.setAttribute("aria-activedescendant", activeOption.id);
                            }
                        }
                        contextOverlayProps?.onOpening?.(node);
                    },
                    onClosing: (node) => {
                        setIsListOpen(false);
                        if (!filterable) {
                            comboboxRef.current?.removeAttribute("aria-activedescendant");
                            const tabDestination = tabDestinationRef.current;
                            tabDestinationRef.current = null;
                            if (tabDestination) {
                                // Blueprint restores trigger focus in the same frame; let Tab keep its destination.
                                keepTabDestination(tabDestination);
                            }
                        }
                        contextOverlayProps?.onClosing?.(node);
                    },
                } as ContextOverlayProps
            }
            popoverContentProps={
                {
                    "data-test-id": dataTestId ? dataTestId + "_drowpdown" : undefined,
                    "data-testid": dataTestid ? dataTestid + "_dropdown" : undefined,
                } as BlueprintSelectProps<T>["popoverContentProps"]
            }
            inputProps={
                {
                    round: true,
                    fill: otherSelectProps.fill,
                    "data-test-id": dataTestId ? dataTestId + "_searchinput" : undefined,
                    "data-testid": dataTestid ? dataTestid + "_searchinput" : undefined,
                    ...inputProps,
                } as InputGroupProps
            }
            className={`${eccgui}-select` + (className ? ` ${className}` : "")}
            {...otherSelectProps}
        >
            {target}
        </BlueprintSelect>
    );

    const tooltipDescription = tooltipDescriptionId && (
        <span id={tooltipDescriptionId} hidden>
            {tooltip}
        </span>
    );

    const inlineWrapper = !otherSelectProps.fill ? { display: "inline-block" } : {};

    return !filterable || wrapperProps || dataTestId || dataTestid ? (
        <div
            ref={wrapperRef}
            className={`${eccgui}-select__wrapper`}
            {...(wrapperProps ?? {})}
            style={{ ...inlineWrapper, ...wrapperProps?.style }}
            {...{ "data-test-id": dataTestId, "data-testid": dataTestid }}
        >
            {selectContent}
            {tooltipDescription}
        </div>
    ) : (
        <>
            {selectContent}
            {tooltipDescription}
        </>
    );
}

export default Select;
