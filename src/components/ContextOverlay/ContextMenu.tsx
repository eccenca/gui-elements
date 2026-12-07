import React, { ReactElement } from "react";
import { PopupKind } from "@blueprintjs/core";

import { CLASSPREFIX as eccgui } from "../../configuration/constants";
import { ValidIconName } from "../Icon/canonicalIconNames";
import { IconButton, IconButtonProps } from "../Icon/IconButton";
import { TestableComponent } from "../interfaces";
import Menu, { MenuProps } from "../Menu/Menu";

import ContextOverlay, { ContextOverlayProps } from "./ContextOverlay";

export interface ContextMenuProps extends TestableComponent {
    /**
     * Addional CSS class names.
     */
    className?: string;
    /**
     * The elements of the context menu.
     * They will be wrapped in a `Menu` element automatically.
     */
    children?: React.JSX.Element | React.JSX.Element[];
    /**
     * Role of the included `Menu` element.
     * It defines the `roleStructure` of the `MenuItem` children, e.g. use `listbox` for selectable options.
     * It is also used for `aria-haspopup` of the toggler element, an `aria-haspopup` of a custom `togglerElement` is replaced.
     */
    role?: "menu" | "listbox";
    /**
     * Toggler that need to be used to display menu.
     * If a valid icon name is used then the icon element is displayed.
     * In this case `togglerText`, `togglerLarge` and `tooltipAsTitle` are used, too.
     */
    togglerElement?: ValidIconName | React.JSX.Element;
    /**
     * Text displayed as title or tooltip on toggler element.
     */
    togglerText?: string;
    /**
     * Allow to de- and increase the size of the default toggler button.
     */
    togglerSize?: IconButtonProps["size"];
    /**
     * Toggler element is displayed larger than normal.
     * @deprecated (v27) use `togglerSize="large" instead
     */
    togglerLarge?: boolean;
    /**
     * Tooltip on toggler element is display as HTML title, not as extra tooltip element.
     */
    tooltipAsTitle?: boolean;
    /**
     * Props to spread to `ContextOverlay` that is used to display the dropdown.
     */
    contextOverlayProps?: Partial<Omit<ContextOverlayProps, "content" | "children" | "className">>;
    /**
     * Props to spread to the included `Menu` element, e.g. additional `aria-*` attributes.
     * Use the `role` property of `ContextMenu` to set the role of the menu.
     */
    menuProps?: Partial<Omit<MenuProps, "children" | "role">>;
    /**
     * Disables the button to open the menu.
     */
    disabled?: boolean;
    /**
     * We use the target as placeholder before the real `<ContextMenu /` is rendered on first hover or focus event.
     * In case of problems set this property to `true`.
     */
    preventPlaceholder?: boolean;
}

/**
 * Element displays menu items after toggler is clicked.
 */
export const ContextMenu = ({
    children,
    className = "",
    role = "menu",
    togglerElement = "item-moremenu",
    togglerText = "Show more options",
    contextOverlayProps,
    menuProps,
    disabled,
    togglerLarge = false,
    togglerSize,
    /* FIXME: The Tooltip component can interfere with the opened menu, since it is implemented via portal and may cover the menu,
              so by default we use the title attribute instead of Tooltip. */
    tooltipAsTitle = true,
    preventPlaceholder = false,
    "data-test-id": dataTestId,
    "data-testid": dataTestid,
    ...restProps
}: ContextMenuProps) => {
    const popupKind = role === "listbox" ? PopupKind.LISTBOX : PopupKind.MENU;
    const toggleButton =
        typeof togglerElement === "string" ? (
            <IconButton
                tooltipAsTitle={tooltipAsTitle}
                name={[togglerElement]}
                text={togglerText}
                size={togglerLarge ? "large" : togglerSize}
                disabled={!!disabled}
                data-test-id={dataTestId ?? undefined}
                data-testid={dataTestid ?? undefined}
            />
        ) : React.isValidElement(togglerElement) ? (
            // The popup kind always matches the role of the included menu, also for custom togglers,
            // because `ContextOverlay` keeps an `aria-haspopup` that is set directly on the target element.
            React.cloneElement(togglerElement as ReactElement<{ "aria-haspopup"?: unknown }>, {
                "aria-haspopup": popupKind,
            })
        ) : (
            (togglerElement as ReactElement)
        );

    return (
        <ContextOverlay
            {...restProps}
            {...contextOverlayProps}
            className={`${eccgui}-contextmenu ` + className}
            content={
                <Menu {...menuProps} role={role}>
                    {children}
                </Menu>
            }
            popupKind={popupKind}
            disabled={!!disabled}
            usePlaceholder={!preventPlaceholder}
        >
            {toggleButton}
        </ContextOverlay>
    );
};

export default ContextMenu;
