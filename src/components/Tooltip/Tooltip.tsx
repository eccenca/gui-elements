import React from "react";
import {
    Classes as BlueprintClasses,
    Tooltip as BlueprintTooltip,
    TooltipProps as BlueprintTooltipProps,
    Utils as BlueprintUtils,
} from "@blueprintjs/core";
import classNames from "classnames";

import { IntentBlueprint } from "../../common/Intent";
import { CLASSPREFIX as eccgui } from "../../configuration/constants";

import { Markdown, MarkdownProps } from "./../../cmem/markdown/Markdown";

export interface TooltipProps extends Omit<BlueprintTooltipProps, "position" | "intent"> {
    /**
     * Add dotted underline as visual indication to the target that a tooltip is attached.
     * Should be used together with text-only elements.
     */
    addIndicator?: boolean;
    /**
     * The size specifies the dimension the tooltip overlay element can maximal grow.
     */
    size?: TooltipSize;
    /**
     * The tooltip will be attached to this element when it is hovered.
     */
    children: React.ReactNode | React.ReactNode[];
    /**
     * A regular expression that when it matches against the tooltip text, enables the tooltip to be rendered as Markdown.
     * This only works if the tooltip content is a string.
     * Set to `false` to turn off Markdown rendering completely.
     */
    markdownEnabler?: false | string;
    /**
     * Set properties for the Markdown parser
     */
    markdownProps?: Omit<MarkdownProps, "children">;
    /**
     * Use the overlay target as placeholder before the real `<Tooltip /` is rendered on first hover or focus event.
     * This can boost performance massive but it is currently experimental.
     * Placeholders are never used when `disabled`, `defaultIsOpen` or `isOpen` is set to `true`, or if `renderTarget` is set.
     * If the tooltip `content` is only a string then a placeholder is automatically used, too.
     * You can prevent it in any case by setting it to `false`.
     */
    usePlaceholder?: boolean;
    /**
     * Time after the placeholder element is replaced by the actual tooltip component.
     * Must be greater than 0.
     * For the first display of the tooltip this time adds up to `hoverOpenDelay`.
     */
    swapPlaceholderDelay?: number;
    /**
     * Intent state of the tooltip.
     */
    intent?: IntentBlueprint | "accent";
}

export type TooltipSize = "small" | "medium" | "large";

export const Tooltip = ({
    children,
    content,
    className = "",
    size = "medium",
    addIndicator = false,
    markdownEnabler = "\n\n",
    markdownProps,
    usePlaceholder,
    swapPlaceholderDelay = 100,
    hoverOpenDelay = 450,
    popoverClassName,
    intent,
    ...otherTooltipProps
}: TooltipProps) => {
    const placeholderRef = React.useRef(null);
    const eventMemory = React.useRef<null | "afterhover" | "afterfocus">(null);
    const searchId = React.useRef<null | string>(null);
    const swapDelay = React.useRef<null | NodeJS.Timeout>(null);
    const swapDelayTime = swapPlaceholderDelay;
    const [placeholder, setPlaceholder] = React.useState<boolean>(
        !otherTooltipProps.disabled &&
            !otherTooltipProps.defaultIsOpen &&
            !otherTooltipProps.isOpen &&
            otherTooltipProps.renderTarget === undefined &&
            swapDelayTime > 0 &&
            hoverOpenDelay > swapDelayTime &&
            (usePlaceholder === true || (typeof content === "string" && usePlaceholder !== false)),
    );

    const targetClassName =
        `${eccgui}-tooltip__wrapper` +
        (className ? " " + className : "") +
        (addIndicator === true ? " " + BlueprintClasses.TOOLTIP_INDICATOR : "");

    // Whether the actual tooltip opens if its target gets the focus, see Blueprint's `Popover`.
    const { openOnTargetFocus = true, interactionKind = "hover-target" } = otherTooltipProps;
    const isContentEmpty = content == null || (typeof content === "string" && content.trim() === "");
    const opensOnTargetFocus =
        !isContentEmpty && openOnTargetFocus && (interactionKind === "hover" || interactionKind === "hover-target");

    React.useEffect(() => {
        if (placeholderRef.current !== null) {
            const placeholderElement = placeholderRef.current as HTMLElement;
            const swap = (ev: MouseEvent | globalThis.FocusEvent) => {
                if (swapDelay.current) {
                    clearTimeout(swapDelay.current);
                }
                swapDelay.current = setTimeout(() => {
                    // we delay the swap to prevent unwanted effects
                    // (e.g. forced mouseover after the swap but the cursor is already somewhere else)
                    eventMemory.current = ev.type === "focusin" ? "afterfocus" : "afterhover";
                    searchId.current = Date.now().toString(16) + Math.random().toString(16).slice(2);
                    setPlaceholder(false);
                }, swapDelayTime);
                // The swap is cancelled if the cursor or the focus leaves the placeholder before the delay is over.
                // The listener is set on the placeholder itself, so it works for targets that are not focusable, too.
                const cancelEventType = ev.type === "focusin" ? "focusout" : "mouseleave";
                placeholderElement.addEventListener(
                    cancelEventType,
                    () => {
                        if (
                            (cancelEventType === "focusout" && eventMemory.current === "afterfocus") ||
                            (cancelEventType === "mouseleave" && eventMemory.current === "afterhover")
                        ) {
                            eventMemory.current = null;
                        }
                        clearTimeout(swapDelay.current as NodeJS.Timeout);
                    },
                    { once: true },
                );
            };
            placeholderElement.addEventListener("mouseenter", swap);
            // The swap re-mounts the target, so the focus would be lost on a focused element inside it.
            // It is only swapped on focus if the actual tooltip is opened by the focus, the target itself gets it then.
            if (opensOnTargetFocus) {
                placeholderElement.addEventListener("focusin", swap);
            }
            return () => {
                placeholderElement.removeEventListener("mouseenter", swap);
                placeholderElement.removeEventListener("focusin", swap);
            };
        }
        return () => {};
    }, [!!placeholderRef.current, opensOnTargetFocus]);

    const refocus = React.useCallback((node: BlueprintTooltip | null) => {
        if (eventMemory.current && node) {
            // we do not have a `targetRef` here, so we need to workaround it
            // const target = node.targetRef.current.children[0];
            const target = document.body.querySelector(
                `[data-postplaceholder=id${eventMemory.current}${searchId.current}]`,
            )?.children[0];
            if (target) {
                switch (eventMemory.current) {
                    case "afterfocus":
                        (target as HTMLElement).focus();
                        break;
                    case "afterhover":
                        // re-check if the cursor is still over the element after swapping the placeholder before triggering the event to bubble up
                        (target as HTMLElement).addEventListener(
                            "mouseover",
                            () => (target as HTMLElement).dispatchEvent(new MouseEvent("mouseover", { bubbles: true })),
                            {
                                capture: true,
                                once: true,
                            },
                        );
                        break;
                }
            }
        }
    }, []);

    const displayPlaceholder = () => {
        const PlaceholderElement = otherTooltipProps?.targetTagName ?? (otherTooltipProps?.fill ? "div" : "span");
        const childTarget = BlueprintUtils.ensureElement(React.Children.toArray(children)[0]);
        if (!childTarget) {
            return null;
        }
        // The target is only focusable like the target of the actual tooltip, see Blueprint's `Popover`.
        const targetTabIndex = opensOnTargetFocus ? 0 : undefined;
        return React.createElement(
            PlaceholderElement,
            {
                ...otherTooltipProps?.targetProps,
                className: `${BlueprintClasses.POPOVER_TARGET} ${targetClassName} ${eccgui}-tooltip__wrapper--placeholder`,
                ref: placeholderRef,
            },
            React.cloneElement(childTarget, {
                ...childTarget.props,
                className:
                    childTarget.props.className ?? "" + (otherTooltipProps.fill ? ` ${BlueprintClasses.FILL}` : ""),
                tabIndex: childTarget.props.tabIndex ?? targetTabIndex,
            }),
        );
    };

    let tooltipContent = content;

    if (
        typeof content === "string" &&
        typeof markdownEnabler === "string" &&
        new RegExp(markdownEnabler).test(content)
    ) {
        tooltipContent = <Markdown {...markdownProps}>{content}</Markdown>;
    }

    return placeholder ? (
        displayPlaceholder()
    ) : (
        <BlueprintTooltip
            lazy={true}
            hoverOpenDelay={hoverOpenDelay}
            {...otherTooltipProps}
            content={tooltipContent}
            className={targetClassName}
            popoverClassName={classNames(`${eccgui}-tooltip__content`, `${eccgui}-tooltip--${size}`, popoverClassName, {
                [`${className}__content`]: className,
                [`${eccgui}-intent--${intent}`]: intent === "accent",
            })}
            ref={refocus}
            targetProps={
                {
                    ...otherTooltipProps.targetProps,
                    "data-postplaceholder":
                        eventMemory.current && searchId.current
                            ? `id${eventMemory.current}${searchId.current}`
                            : undefined,
                } as React.HTMLProps<HTMLElement>
            }
            intent={intent && intent !== "accent" ? intent : undefined}
        >
            {children}
        </BlueprintTooltip>
    );
};

export default Tooltip;
