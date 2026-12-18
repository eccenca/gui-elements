import React from "react";
import {
    Classes as BlueprintClasses,
    Popover as BlueprintPopover,
    PopoverInteractionKind as InteractionKind,
    PopoverProps as BlueprintPopoverProps,
    Utils as BlueprintUtils,
} from "@blueprintjs/core";

import { CLASSPREFIX as eccgui } from "../../configuration/constants";
import { WhiteSpaceContainer, WhiteSpaceContainerProps } from "../Typography";

/**
 * Semantic types for the `popupKind` property of `ContextOverlay`.
 */
export { PopupKind } from "@blueprintjs/core";

export interface ContextOverlayProps extends Omit<BlueprintPopoverProps, "position"> {
    /**
     * Semantic type of the popup, matching its content role.
     * When omitted, the target uses aria-haspopup="false" for generic attached content.
     * An `aria-haspopup` set directly on the target element takes precedence over this property.
     */
    popupKind?: BlueprintPopoverProps["popupKind"];
    /**
     * `target` element to use as toggler for the overlay display.
     */
    children?: React.JSX.Element;
    /**
     * Type of counter property to `Modal.forceTopPosition`.
     * Use it when you need to display modal dialogs out of the context overlay.
     */
    preventTopPosition?: boolean;
    /**
     * Use the overlay target as placeholder before the real `<ContextOverlay /` is rendered on first hover or focus event.
     * Currently experimental.
     */
    usePlaceholder?: boolean;
    /**
     * Adds white space to each side of the overlay content.
     * For more control use `WhiteSpaceContainer` directly as wrapper for the content children.
     */
    paddingSize?: WhiteSpaceContainerProps["paddingTop"];
}

/**
 * Element displays connected content by interacting with a target element.
 * Full list of available option can be seen at https://blueprintjs.com/docs/#popover2-package/popover2
 */
export const ContextOverlay = ({
    children,
    portalClassName,
    preventTopPosition,
    className = "",
    usePlaceholder = false,
    paddingSize,
    content,
    popupKind,
    ...otherPopoverProps
}: ContextOverlayProps) => {
    /**
     * An `aria-haspopup` that is set directly on the target element is kept,
     * otherwise `popupKind` is used, with `false` as fallback for generic attached content.
     */
    const targetAriaHaspopup = BlueprintUtils.ensureElement(React.Children.toArray(children)[0])?.props?.[
        "aria-haspopup"
    ];
    const ariaHaspopup = targetAriaHaspopup ?? popupKind ?? false;

    const placeholderRef = React.useRef<HTMLElement>(null);
    const eventMemory = React.useRef<undefined | "mouseenter" | "focusin" | "click">(undefined);
    const swapDelay = React.useRef<null | NodeJS.Timeout>(null);
    const interactionKind = React.useRef<InteractionKind>(otherPopoverProps.interactionKind ?? InteractionKind.CLICK);
    const swapDelayTime = 15;
    const [placeholder, setPlaceholder] = React.useState<boolean>(
        // use placeholder only for "simple" overlays without special states
        !otherPopoverProps.disabled &&
            !otherPopoverProps.defaultIsOpen &&
            !otherPopoverProps.isOpen &&
            otherPopoverProps.renderTarget === undefined &&
            usePlaceholder,
    );

    const swap = (ev: MouseEvent | globalThis.FocusEvent) => {
        const waitForClick =
            interactionKind.current === InteractionKind.CLICK ||
            interactionKind.current === InteractionKind.CLICK_TARGET_ONLY;

        if (swapDelay.current) {
            clearTimeout(swapDelay.current);
        }

        const replacePlaceholder = () => {
            eventMemory.current = ev.type as "mouseenter" | "focusin" | "click";
            setPlaceholder(false);
        };

        if (waitForClick) {
            ev.stopImmediatePropagation();
            replacePlaceholder();
            return;
        }

        swapDelay.current = setTimeout(
            replacePlaceholder,
            // we delay the swap for hover/focus to prevent unwanted effects
            // (e.g. event hickup after replacing elements when it is not really necessary)
            swapDelayTime,
        );
    };

    React.useEffect(() => {
        interactionKind.current = otherPopoverProps.interactionKind ?? InteractionKind.CLICK;
        const waitForClick =
            interactionKind.current === InteractionKind.CLICK ||
            interactionKind.current === InteractionKind.CLICK_TARGET_ONLY;
        const removeEvents = () => {
            if (placeholderRef.current) {
                placeholderRef.current.removeEventListener("click", swap);
                placeholderRef.current.removeEventListener("mouseenter", swap);
                placeholderRef.current.removeEventListener("focusin", swap);
            }
            return;
        };
        if (placeholderRef.current) {
            removeEvents(); // remove events in case of interaction kind changed during existence
            if (waitForClick) {
                placeholderRef.current.addEventListener("click", swap);
            } else {
                placeholderRef.current.addEventListener("mouseenter", swap);
                placeholderRef.current.addEventListener("focusin", swap);
            }
            return () => {
                removeEvents();
            };
        }
        return () => {};
    }, [!!placeholderRef.current, otherPopoverProps.interactionKind]);

    const refocus = React.useCallback((node: BlueprintPopover | null) => {
        const target = node?.targetRef.current?.children[0] as HTMLElement | undefined;
        if (!eventMemory.current || !target) {
            return;
        }
        switch (eventMemory.current) {
            case "focusin":
                target.focus();
                break;
            case "click":
                target.click();
                break;
            case "mouseenter":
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
    }, []);

    const targetClassName = `${eccgui}-contextoverlay` + (className ? ` ${className}` : "");

    const displayPlaceholder = () => {
        const PlaceholderElement = otherPopoverProps?.targetTagName ?? (otherPopoverProps?.fill ? "div" : "span");
        const childTarget = BlueprintUtils.ensureElement(React.Children.toArray(children)[0]);
        if (!childTarget) {
            return null;
        }
        return React.createElement(
            PlaceholderElement,
            {
                ...otherPopoverProps?.targetProps,
                className: `${BlueprintClasses.POPOVER_TARGET} ${targetClassName} ${eccgui}-contextoverlay__wrapper--placeholder`,
                ref: placeholderRef,
            },
            React.cloneElement(childTarget, {
                ...childTarget.props,
                "aria-haspopup":
                    otherPopoverProps.interactionKind === InteractionKind.HOVER_TARGET_ONLY ? undefined : ariaHaspopup,
                className:
                    childTarget.props.className ?? "" + (otherPopoverProps.fill ? ` ${BlueprintClasses.FILL}` : ""),
                tabIndex:
                    childTarget.props.tabIndex ??
                    (!otherPopoverProps?.disabled && otherPopoverProps?.openOnTargetFocus ? 0 : undefined),
            }),
        );
    };

    const portalClassNameFinal =
        (preventTopPosition ? `${eccgui}-contextoverlay__portal--lowertop` : "") +
        (portalClassName ? ` ${portalClassName}` : "");

    return placeholder ? (
        displayPlaceholder()
    ) : (
        <BlueprintPopover
            placement="bottom"
            content={
                content ? (
                    paddingSize ? (
                        <WhiteSpaceContainer
                            paddingTop={paddingSize}
                            paddingRight={paddingSize}
                            paddingBottom={paddingSize}
                            paddingLeft={paddingSize}
                        >
                            {content}
                        </WhiteSpaceContainer>
                    ) : (
                        content
                    )
                ) : undefined
            }
            {...otherPopoverProps}
            // Blueprint forwards this value directly to aria-haspopup and overwrites the one of the target element,
            // but its type excludes valid values like `false`.
            popupKind={ariaHaspopup as BlueprintPopoverProps["popupKind"]}
            className={targetClassName}
            portalClassName={portalClassNameFinal.trim() ?? undefined}
            ref={refocus}
        >
            {children}
        </BlueprintPopover>
    );
};

export default ContextOverlay;
