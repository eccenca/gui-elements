import type { ItemRendererProps } from "@blueprintjs/select";

import type { MenuItemProps } from "../Menu/MenuItem";

/**
 * Properties of the `itemRenderer` of `Select` that are needed to create the option props.
 * Only `modifiers.active` is required, so it can be used for the option created by `createNewItemRenderer`, too.
 */
export interface SelectOptionPropsInput {
    id?: ItemRendererProps["id"];
    modifiers: Pick<ItemRendererProps["modifiers"], "active"> & Partial<ItemRendererProps["modifiers"]>;
    handleClick?: ItemRendererProps["handleClick"];
    handleFocus?: ItemRendererProps["handleFocus"];
}

export type SelectOptionProps = Required<Pick<MenuItemProps, "active" | "roleStructure" | "role" | "tabIndex">> &
    Pick<MenuItemProps, "aria-selected" | "disabled" | "id" | "onClick" | "onFocus">;

/**
 * Returns the props for a `MenuItem` that is rendered as option by the `itemRenderer` of `Select`.
 * The option role and the ID are set on the same element, so the select can refer to the active option via `aria-activedescendant`.
 * The option is not focusable by itself, the focus stays on the combobox or search input of the select.
 *
 * @example
 * itemRenderer={(item, itemProps) => <MenuItem key={item.id} text={item.label} {...selectOptionProps(itemProps)} />}
 * createNewItemRenderer={(query, active, handleClick) => (
 *     <MenuItem text={`Create "${query}"`} {...selectOptionProps({ id: createOptionId, modifiers: { active }, handleClick })} />
 * )}
 */
export const selectOptionProps = ({
    id,
    modifiers,
    handleClick,
    handleFocus,
}: SelectOptionPropsInput): SelectOptionProps => ({
    id,
    role: "option",
    roleStructure: "none",
    tabIndex: -1,
    active: modifiers.active,
    "aria-selected": modifiers.active,
    disabled: modifiers.disabled,
    onClick: handleClick,
    onFocus: handleFocus,
});
