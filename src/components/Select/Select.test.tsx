import React from "react";
import { act, fireEvent, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";

import "@testing-library/jest-dom";

import FieldItem from "../Form/FieldItem";
import MenuItem from "../Menu/MenuItem";

import Select from "./Select";
import { Default } from "./Select.stories";
import { selectOptionProps } from "./selectOptionProps";

jest.mock("../Depiction/stories/Depiction.stories", () => ({ FullExample: { args: {} } }));

it("keeps the default story's active descendant on the option element", async () => {
    const itemRenderer = Default.args?.itemRenderer;
    if (!itemRenderer) {
        throw new Error("The default Select story must provide an item renderer.");
    }
    render(<Select items={[{ label: "English" }]} itemRenderer={itemRenderer} onItemSelect={jest.fn()} />);

    await userEvent.click(screen.getByRole("button"));
    const combobox = screen.getByRole("combobox");
    await userEvent.keyboard("{ArrowDown}");
    const option = screen.getByRole("option", { name: "English" });
    expect(option).toHaveAttribute("id", combobox.getAttribute("aria-activedescendant"));
    expect(option).toHaveAttribute("aria-selected", "true");
});

it("connects a filterable Select search input to its listbox", async () => {
    const user = userEvent.setup();
    render(
        <Select
            items={["en"]}
            itemRenderer={(item, { handleClick, id }) => (
                <MenuItem
                    key={item}
                    text={item}
                    id={id}
                    role="option"
                    roleStructure="none"
                    tabIndex={-1}
                    onClick={handleClick}
                />
            )}
            onItemSelect={jest.fn()}
        >
            <button type="button">Choose language</button>
        </Select>,
    );

    await user.click(screen.getByRole("button", { name: "Choose language" }));
    expect(screen.getByRole("combobox")).toHaveAttribute("aria-controls", screen.getByRole("listbox").id);
});

describe("Select clear action accessible name", () => {
    it.each([
        [false, undefined, "Reset selection", "Reset selection"],
        [false, "", "Reset selection", null],
        [false, " ", "Reset selection", null],
        [false, "Clear type", "Clear type", "Clear type"],
        [true, undefined, "Reset selection", "Reset selection"],
        [true, "", "Reset selection", null],
        [true, " ", "Reset selection", null],
        [true, "Clear type", "Clear type", "Clear type"],
    ])(
        "filterable %s with onClearanceText %j is named %j",
        (filterable, clearanceText, expectedName, expectedTitle) => {
            render(
                <Select
                    filterable={filterable}
                    items={["Value"]}
                    itemRenderer={(item, { handleClick, id }) => (
                        <MenuItem key={item} id={id} text={item} onClick={handleClick} />
                    )}
                    onItemSelect={jest.fn()}
                    onClearanceHandler={jest.fn()}
                    onClearanceText={clearanceText}
                    text="Value"
                />,
            );
            const clearAction = screen.getByRole("button", { name: expectedName });
            if (expectedTitle) {
                expect(clearAction).toHaveAttribute("title", expectedTitle);
            } else {
                expect(clearAction).not.toHaveAttribute("title");
            }
        },
    );
});

describe("non-filterable Select keyboard navigation", () => {
    const renderClearableSelect = (onClearanceText = "Reset selection", disabled = false, filterable = false) => {
        const onClear = jest.fn();
        const onItemSelect = jest.fn();
        const ClearableSelect = () => {
            const [text, setText] = React.useState<string | undefined>("Value");
            return (
                <>
                    <button type="button">Before</button>
                    <FieldItem labelProps={{ text: "Type" }}>
                        <Select
                            filterable={filterable}
                            disabled={disabled}
                            items={["Value", "Object"]}
                            itemRenderer={(item, { handleClick, id, modifiers }) => (
                                <MenuItem
                                    key={item}
                                    id={id}
                                    text={item}
                                    onClick={handleClick}
                                    active={modifiers.active}
                                    roleStructure="none"
                                    role="option"
                                    tabIndex={-1}
                                />
                            )}
                            onItemSelect={onItemSelect}
                            onClearanceText={onClearanceText}
                            onClearanceHandler={() => {
                                onClear();
                                setText(undefined);
                            }}
                            text={text}
                            placeholder="Choose a type"
                            contextOverlayProps={{ transitionDuration: 0 }}
                        />
                    </FieldItem>
                    <button type="button">After</button>
                </>
            );
        };
        render(<ClearableSelect />);
        const control = screen.getByRole(filterable ? "button" : "combobox", { name: "Type" });
        const getClearAction = () => control.querySelector('[tabindex="0"]');
        return { control, getClearAction, onClear, onItemSelect };
    };

    it.each(["Reset selection", ""])("tabs through the clear action with onClearanceText %j", async (clearanceText) => {
        const user = userEvent.setup();
        const { control: combobox, getClearAction, onClear } = renderClearableSelect(clearanceText);

        await user.tab();
        expect(screen.getByRole("button", { name: "Before" })).toHaveFocus();
        await user.tab();
        expect(combobox).toHaveFocus();
        await user.tab();
        expect(getClearAction()).toHaveFocus();
        await user.tab();
        expect(screen.getByRole("button", { name: "After" })).toHaveFocus();
        await user.tab({ shift: true });
        expect(getClearAction()).toHaveFocus();
        await user.tab({ shift: true });
        expect(combobox).toHaveFocus();
        await user.tab({ shift: true });
        expect(screen.getByRole("button", { name: "Before" })).toHaveFocus();
        expect(combobox).toHaveAttribute("aria-expanded", "false");
        expect(onClear).not.toHaveBeenCalled();
    });

    it.each(["{Enter}", " "])("clears with %s without opening the list", async (key) => {
        const user = userEvent.setup();
        const { control: combobox, getClearAction, onClear, onItemSelect } = renderClearableSelect();
        await user.tab();
        await user.tab();
        await user.tab();
        expect(getClearAction()).toHaveFocus();
        await user.keyboard("{ArrowDown}");
        expect(combobox).toHaveAttribute("aria-expanded", "false");
        expect(getClearAction()).toHaveFocus();

        await user.keyboard(key);

        expect(onClear).toHaveBeenCalledTimes(1);
        expect(onItemSelect).not.toHaveBeenCalled();
        expect(combobox).toHaveTextContent("Choose a type");
        expect(combobox).toHaveAttribute("aria-expanded", "false");
        expect(combobox).toHaveFocus();
        await user.tab();
        expect(screen.getByRole("button", { name: "After" })).toHaveFocus();
    });

    it.each(["Reset selection", ""])(
        "closes the open list when tabbing to clear with onClearanceText %j",
        async (clearanceText) => {
            const user = userEvent.setup();
            const { control: combobox, getClearAction } = renderClearableSelect(clearanceText);
            await user.tab();
            await user.tab();
            await user.keyboard("{Enter}");
            expect(combobox).toHaveAttribute("aria-expanded", "true");

            await user.tab();

            await waitFor(() => expect(combobox).toHaveAttribute("aria-expanded", "false"));
            await waitFor(() => expect(getClearAction()).toHaveFocus());
            await user.tab();
            await waitFor(() => expect(screen.getByRole("button", { name: "After" })).toHaveFocus());
        },
    );

    it("keeps focus on the next control after tabbing past the clear action", async () => {
        const user = userEvent.setup();
        renderClearableSelect();
        await user.tab();
        await user.tab();
        await user.tab();
        await user.tab();

        await act(async () => new Promise<void>((resolve) => setTimeout(resolve, 200)));

        expect(screen.getByRole("button", { name: "After" })).toHaveFocus();
    });

    it("skips both the combobox and clear action when disabled", async () => {
        const user = userEvent.setup();
        const { onClear } = renderClearableSelect("Reset selection", true);
        await user.tab();
        await user.tab();

        expect(screen.getByRole("button", { name: "After" })).toHaveFocus();
        expect(onClear).not.toHaveBeenCalled();
    });

    it.each(["{Enter}", " "])("clears a filterable Select with %s without opening the list", async (key) => {
        const user = userEvent.setup();
        const { control, getClearAction, onClear, onItemSelect } = renderClearableSelect(
            "Reset selection",
            false,
            true,
        );
        await user.tab();
        await user.tab();
        expect(control).toHaveFocus();
        await user.tab();
        expect(getClearAction()).toHaveFocus();

        await user.keyboard(key);

        expect(onClear).toHaveBeenCalledTimes(1);
        expect(onItemSelect).not.toHaveBeenCalled();
        expect(control).toHaveFocus();
        expect(control).toHaveTextContent("Choose a type");
        expect(screen.queryByRole("listbox")).not.toBeInTheDocument();
    });

    it("preserves pointer clearing without opening the list", async () => {
        const user = userEvent.setup();
        const { control, getClearAction, onClear } = renderClearableSelect();

        await user.click(getClearAction()!);

        expect(onClear).toHaveBeenCalledTimes(1);
        expect(control).toHaveFocus();
        expect(control).toHaveAttribute("aria-expanded", "false");
        expect(control).toHaveTextContent("Choose a type");
    });

    it.each([false, true])("handles label clicks with disabled=%s", async (disabled) => {
        const user = userEvent.setup();
        render(
            <FieldItem labelProps={{ text: "Type" }}>
                <Select
                    filterable={false}
                    disabled={disabled}
                    items={["Value"]}
                    itemRenderer={(item, { handleClick, id }) => (
                        <MenuItem key={item} id={id} text={item} onClick={handleClick} />
                    )}
                    onItemSelect={jest.fn()}
                    text="Value"
                />
            </FieldItem>,
        );
        const combobox = screen.getByRole("combobox", { name: "Type" });
        const focusControl = jest.spyOn(combobox, "focus");

        await user.click(screen.getByText("Type"));

        if (disabled) {
            expect(focusControl).not.toHaveBeenCalled();
            expect(combobox).not.toHaveFocus();
        } else {
            expect(combobox).toHaveFocus();
        }
        expect(combobox).toHaveAttribute("aria-expanded", "false");
    });

    it("keeps focus on the combobox while navigating and returns to it after Escape", async () => {
        const user = userEvent.setup();
        const onItemSelect = jest.fn();

        render(
            <>
                <button type="button">Before</button>
                <FieldItem labelProps={{ text: "Type" }}>
                    <Select
                        filterable={false}
                        items={["Value", "Object"]}
                        itemRenderer={(item, { handleClick, handleFocus, id, modifiers }) => (
                            <MenuItem
                                key={item}
                                text={item}
                                id={id}
                                onClick={handleClick}
                                onFocus={handleFocus}
                                active={modifiers.active}
                                aria-selected={modifiers.active}
                                role="option"
                                roleStructure="none"
                                tabIndex={-1}
                            />
                        )}
                        onItemSelect={onItemSelect}
                        text="Value"
                        contextOverlayProps={{ transitionDuration: 0 }}
                    />
                </FieldItem>
                <button type="button">After</button>
            </>,
        );

        await user.tab();
        await user.tab();
        const combobox = screen.getByRole("combobox");
        expect(combobox).toHaveFocus();
        expect(combobox).toHaveAccessibleName("Type");
        expect(screen.queryByRole("button", { name: "Type" })).not.toBeInTheDocument();

        await user.keyboard("{Enter}");
        expect(combobox).toHaveAttribute("aria-expanded", "true");
        expect(combobox).toHaveFocus();
        expect(document.getElementById(combobox.getAttribute("aria-activedescendant")!)).toEqual(
            screen.getByRole("option", { name: "Value" }),
        );

        await user.keyboard("{ArrowDown}");
        expect(combobox).toHaveFocus();
        expect(combobox).toHaveAttribute("aria-activedescendant", expect.any(String));
        expect(document.getElementById(combobox.getAttribute("aria-activedescendant")!)).toEqual(
            screen.getByRole("option", { name: "Object" }),
        );

        await user.keyboard("{Escape}");
        expect(combobox).toHaveFocus();
        expect(onItemSelect).not.toHaveBeenCalled();
        await user.tab();
        await waitFor(() => expect(screen.getByRole("button", { name: "After" })).toHaveFocus());
        await waitFor(() => expect(combobox).toHaveAttribute("aria-expanded", "false"));
        await waitFor(() => expect(screen.queryByRole("listbox")).not.toBeInTheDocument());
        expect(combobox).not.toHaveAttribute("aria-activedescendant");
    });

    it("selects the active option with Enter and keeps a custom button out of the Tab order", async () => {
        const user = userEvent.setup();
        const onItemSelect = jest.fn();
        render(
            <>
                <Select
                    filterable={false}
                    items={["Value", "Object"]}
                    itemRenderer={(item, { handleClick, id, modifiers }) => (
                        <MenuItem
                            key={item}
                            text={item}
                            id={id}
                            onClick={handleClick}
                            active={modifiers.active}
                            aria-selected={modifiers.active}
                            role="option"
                            roleStructure="none"
                            tabIndex={-1}
                        />
                    )}
                    onItemSelect={onItemSelect}
                    contextOverlayProps={{ transitionDuration: 0 }}
                >
                    <button type="button">Value</button>
                </Select>
                <button type="button">After</button>
            </>,
        );

        const combobox = screen.getByRole("combobox");
        await user.tab();
        expect(combobox).toHaveFocus();
        await user.keyboard("{Enter}{ArrowDown}{Enter}");
        expect(onItemSelect).toHaveBeenCalledWith("Object", expect.anything());
        await waitFor(() => expect(combobox).toHaveAttribute("aria-expanded", "false"));
        await waitFor(() => expect(screen.queryByRole("listbox")).not.toBeInTheDocument());
        expect(combobox).toHaveFocus();
        await user.tab();
        expect(screen.getByRole("button", { name: "After" })).toHaveFocus();
    });

    it("prevents scrolling the page when Space opens or is pressed in the list", async () => {
        render(
            <Select
                filterable={false}
                items={["Value", "Object"]}
                itemRenderer={(item, { handleClick, id, modifiers }) => (
                    <MenuItem
                        key={item}
                        text={item}
                        id={id}
                        onClick={handleClick}
                        active={modifiers.active}
                        role="option"
                        roleStructure="none"
                        tabIndex={-1}
                    />
                )}
                onItemSelect={jest.fn()}
                text="Value"
                contextOverlayProps={{ transitionDuration: 0 }}
            />,
        );
        const combobox = screen.getByRole("combobox");
        combobox.focus();

        // `fireEvent` returns `false` if the default action was prevented
        expect(fireEvent.keyDown(combobox, { key: " ", code: "Space" })).toBe(false);
        expect(combobox).toHaveAttribute("aria-expanded", "true");
        expect(fireEvent.keyDown(combobox, { key: " ", code: "Space" })).toBe(false);
        // other keys keep their default action, e.g. Tab
        expect(fireEvent.keyDown(combobox, { key: "Tab", code: "Tab" })).toBe(true);
    });

    it("closes the list when Tab moves focus to the next control", async () => {
        const user = userEvent.setup();
        render(
            <>
                <Select
                    filterable={false}
                    items={["Value", "Object"]}
                    itemRenderer={(item, { handleClick, id, modifiers }) => (
                        <MenuItem
                            key={item}
                            text={item}
                            id={id}
                            onClick={handleClick}
                            active={modifiers.active}
                            aria-selected={modifiers.active}
                            role="option"
                            roleStructure="none"
                            tabIndex={-1}
                        />
                    )}
                    onItemSelect={jest.fn()}
                    text="Value"
                    contextOverlayProps={{ transitionDuration: 0 }}
                />
                <button type="button">After</button>
            </>,
        );

        const combobox = screen.getByRole("combobox");
        await user.tab();
        await user.keyboard("{Enter}");
        expect(combobox).toHaveAttribute("aria-expanded", "true");
        await user.tab();
        expect(screen.getByRole("button", { name: "After" })).toHaveFocus();
        await waitFor(() => expect(combobox).toHaveAttribute("aria-expanded", "false"));
    });
});

describe("non-filterable Select target", () => {
    const CustomTarget = ({ label }: { label: string }) => <button type="button">{label}</button>;

    const renderSelect = (filterable: boolean, children?: React.ReactNode, text: string | undefined = "Value") => (
        <Select
            filterable={filterable}
            items={["Value"]}
            itemRenderer={(item, { handleClick, id }) => (
                <MenuItem key={item} id={id} text={item} onClick={handleClick} />
            )}
            onItemSelect={jest.fn()}
            onClearanceHandler={jest.fn()}
            text={text}
            placeholder="Choose a type"
        >
            {children}
        </Select>
    );

    it.each([false, true])(
        "renders the default target without a select button (inside FieldItem: %s)",
        (inFieldItem) => {
            const select = renderSelect(false);
            render(inFieldItem ? <FieldItem labelProps={{ text: "Type" }}>{select}</FieldItem> : select);

            const combobox = screen.getByRole("combobox");
            // the clear action is the only button inside the combobox
            expect(screen.getByRole("button")).toHaveAccessibleName("Reset selection");
            expect(combobox).toContainElement(screen.getByRole("button"));
            expect(combobox).toHaveTextContent("Value");
            // only decorative icons are hidden, the selected value and the clear action stay exposed
            expect(combobox.querySelector('[aria-hidden="true"]:not(svg)')).not.toBeInTheDocument();
            if (inFieldItem) {
                expect(combobox).toHaveAccessibleName("Type");
            }
        },
    );

    it("exposes the placeholder of the default target", () => {
        render(renderSelect(false, undefined, ""));
        expect(screen.getByRole("combobox")).toHaveTextContent("Choose a type");
    });

    it.each([
        ["button", <button type="button">Value</button>],
        [
            "fragment",
            <>
                <button type="button">Value</button>
            </>,
        ],
        [
            "array",
            [
                <button key="button" type="button">
                    Value
                </button>,
                <span key="text">Text</span>,
            ],
        ],
        [
            "div containing a button",
            <div>
                <button type="button">Value</button>
            </div>,
        ],
        ["component without prop forwarding", <CustomTarget label="Value" />],
    ])("keeps a custom %s target out of the Tab order", async (_, children) => {
        const user = userEvent.setup();
        const { container } = render(
            <>
                {renderSelect(false, children)}
                <button type="button">After</button>
            </>,
        );
        const targetButton = container.querySelector(".eccgui-select button");

        expect(targetButton).toHaveAttribute("tabindex", "-1");
        expect(targetButton).toHaveAttribute("aria-hidden", "true");
        await user.tab();
        expect(screen.getByRole("combobox")).toHaveFocus();
        await user.tab();
        expect(screen.getByRole("button", { name: "After" })).toHaveFocus();
    });

    it("keeps focusable elements out of the Tab order that a custom target renders later", async () => {
        const user = userEvent.setup();
        let showButton: (show: boolean) => void = () => undefined;
        const LateTarget = () => {
            const [show, setShow] = React.useState(false);
            showButton = setShow;
            return <span>Value{show && <button type="button">Late</button>}</span>;
        };
        render(
            <>
                {renderSelect(false, <LateTarget />)}
                <button type="button">After</button>
            </>,
        );

        act(() => showButton(true));
        const lateButton = screen.getByText("Late");
        await waitFor(() => expect(lateButton).toHaveAttribute("tabindex", "-1"));
        expect(lateButton).toHaveAttribute("aria-hidden", "true");
        await user.tab();
        expect(screen.getByRole("combobox")).toHaveFocus();
        await user.tab();
        expect(screen.getByRole("button", { name: "After" })).toHaveFocus();
    });

    it("keeps an element of a custom target out of the Tab order if it changes its tabindex later", async () => {
        let setTabIndex: (tabIndex: number) => void = () => undefined;
        const ChangingTarget = () => {
            const [tabIndex, setIndex] = React.useState(-1);
            setTabIndex = setIndex;
            return <span tabIndex={tabIndex}>Value</span>;
        };
        render(renderSelect(false, <ChangingTarget />));
        const target = screen.getByText("Value");
        expect(target).toHaveAttribute("tabindex", "-1");

        act(() => setTabIndex(0));
        await waitFor(() => expect(target).toHaveAttribute("tabindex", "-1"));
        expect(target).toHaveAttribute("aria-hidden", "true");
    });

    it("restores a custom target when the Select becomes filterable", () => {
        const children = (
            <button type="button" tabIndex={0} aria-hidden={false}>
                Value
            </button>
        );
        const { container, rerender } = render(
            <FieldItem labelProps={{ text: "Type" }}>{renderSelect(false, children)}</FieldItem>,
        );
        const getTargetButton = () => container.querySelector(".eccgui-select button");
        expect(getTargetButton()).toHaveAttribute("tabindex", "-1");
        expect(getTargetButton()).toHaveAttribute("aria-hidden", "true");

        rerender(<FieldItem labelProps={{ text: "Type" }}>{renderSelect(true, children)}</FieldItem>);
        expect(getTargetButton()).toHaveAttribute("tabindex", "0");
        expect(getTargetButton()).toHaveAttribute("aria-hidden", "false");
        expect(screen.getByRole("button", { name: "Type" })).toBe(getTargetButton());

        rerender(<FieldItem labelProps={{ text: "Type" }}>{renderSelect(false, children)}</FieldItem>);
        expect(getTargetButton()).toHaveAttribute("tabindex", "-1");
        expect(getTargetButton()).toHaveAttribute("aria-hidden", "true");
        expect(screen.getByRole("combobox", { name: "Type" })).toBeInTheDocument();
    });

    it("switches the default target between button and combobox content", () => {
        const { rerender } = render(<FieldItem labelProps={{ text: "Type" }}>{renderSelect(false)}</FieldItem>);
        // the clear action is the only button
        expect(screen.getByRole("button")).toHaveAccessibleName("Reset selection");

        rerender(<FieldItem labelProps={{ text: "Type" }}>{renderSelect(true)}</FieldItem>);
        expect(screen.queryByRole("combobox")).not.toBeInTheDocument();
        expect(screen.getByRole("button", { name: "Type" })).toHaveTextContent("Value");

        rerender(<FieldItem labelProps={{ text: "Type" }}>{renderSelect(false)}</FieldItem>);
        expect(screen.getByRole("button")).toHaveAccessibleName("Reset selection");
        expect(screen.getByRole("combobox", { name: "Type" })).toHaveTextContent("Value");
    });
});

describe("Select intent", () => {
    const itemRenderer = Default.args?.itemRenderer;

    it.each([true, false])("applies the intent to the default target (filterable: %s)", (filterable) => {
        render(
            <Select
                items={[{ label: "English" }]}
                itemRenderer={itemRenderer!}
                onItemSelect={jest.fn()}
                filterable={filterable}
                text="English"
                intent="removed"
                data-testid="select"
            />,
        );
        const target = screen.getByTestId("select_toggler");
        expect(target).toHaveClass("eccgui-select__target");
        expect(target).toHaveClass("eccgui-intent--removed");
        expect(target).toHaveTextContent("English");
    });

    it("does not add an intent class without intent", () => {
        render(
            <Select
                items={[{ label: "English" }]}
                itemRenderer={itemRenderer!}
                onItemSelect={jest.fn()}
                text="English"
                data-testid="select"
            />,
        );
        expect(screen.getByTestId("select_toggler").className).not.toMatch(/eccgui-intent--/);
    });

    it("does not apply the intent to custom children", () => {
        render(
            <Select
                items={[{ label: "English" }]}
                itemRenderer={itemRenderer!}
                onItemSelect={jest.fn()}
                intent="edited"
            >
                <button>Custom target</button>
            </Select>,
        );
        expect(screen.getByRole("button", { name: "Custom target" }).closest(".eccgui-intent--edited")).toBeNull();
    });
});

describe("Select tooltip", () => {
    const itemRenderer = Default.args?.itemRenderer;
    const renderSelect = (props: Partial<React.ComponentProps<typeof Select>> = {}) =>
        render(
            <>
                <FieldItem labelProps={{ text: "Operator" }}>
                    <Select
                        items={[{ label: "≠" }]}
                        itemRenderer={itemRenderer!}
                        onItemSelect={jest.fn()}
                        text="≠"
                        tooltip="not equal"
                        data-testid="select"
                        {...props}
                    />
                </FieldItem>
                <button>Next</button>
            </>,
        );

    it("describes the non-filterable combobox by the tooltip", () => {
        renderSelect({ filterable: false });
        const combobox = screen.getByRole("combobox", { name: "Operator" });
        expect(combobox).toHaveAccessibleDescription("not equal");
        expect(combobox).toHaveTextContent("≠");
    });

    it("describes the filterable default target by the tooltip", () => {
        renderSelect();
        expect(screen.getByTestId("select_toggler")).toHaveAccessibleDescription("not equal");
    });

    it("keeps the non-filterable target out of the Tab order", async () => {
        renderSelect({ filterable: false });
        await userEvent.tab();
        expect(screen.getByRole("combobox", { name: "Operator" })).toHaveFocus();
        await userEvent.tab();
        expect(screen.getByRole("button", { name: "Next" })).toHaveFocus();
    });

    it.each([true, false])("shows the tooltip of the default target (filterable: %s)", async (filterable) => {
        renderSelect({ filterable, tooltipProps: { isOpen: true } });
        await waitFor(() => expect(document.querySelector(".eccgui-tooltip__content")).toHaveTextContent("not equal"));
    });

    it.each([true, false])("hides the tooltip while the list is open (filterable: %s)", async (filterable) => {
        const user = userEvent.setup();
        renderSelect({ filterable, tooltipProps: { isOpen: true } });
        const tooltipContent = () => document.querySelector(".eccgui-tooltip__content");
        await waitFor(() => expect(tooltipContent()).toHaveTextContent("not equal"));

        await user.click(screen.getByTestId("select_toggler"));
        expect(await screen.findByRole("listbox")).toBeInTheDocument();
        await waitFor(() => expect(tooltipContent()).not.toBeInTheDocument());

        await user.keyboard("{Escape}");
        await waitFor(() => expect(screen.queryByRole("listbox")).not.toBeInTheDocument());
        await waitFor(() => expect(tooltipContent()).toHaveTextContent("not equal"));
    });

    it("keeps the tooltip disabled by `tooltipProps` after the list was closed", async () => {
        const user = userEvent.setup();
        renderSelect({ filterable: false, tooltipProps: { isOpen: true, disabled: true } });
        await user.click(screen.getByTestId("select_toggler"));
        expect(await screen.findByRole("listbox")).toBeInTheDocument();
        await user.keyboard("{Escape}");
        await waitFor(() => expect(screen.queryByRole("listbox")).not.toBeInTheDocument());
        expect(document.querySelector(".eccgui-tooltip__content")).not.toBeInTheDocument();
    });

    it("shows the tooltip of the non-filterable target on hover", async () => {
        renderSelect({ filterable: false });
        await userEvent.hover(screen.getByTestId("select_toggler"));
        await waitFor(() => expect(document.querySelector(".eccgui-tooltip__content")).toHaveTextContent("not equal"), {
            timeout: 2000,
        });
    });

    it("does not apply the tooltip to custom children", () => {
        render(
            <Select items={[{ label: "≠" }]} itemRenderer={itemRenderer!} onItemSelect={jest.fn()} tooltip="not equal">
                <button>Custom target</button>
            </Select>,
        );
        expect(screen.getByRole("button", { name: "Custom target" })).not.toHaveAccessibleDescription();
        expect(screen.queryByText("not equal")).not.toBeInTheDocument();
    });
});

describe("selectOptionProps", () => {
    it("returns the props of an option from the item renderer props", () => {
        const handleClick = jest.fn();
        const handleFocus = jest.fn();
        expect(
            selectOptionProps({
                id: "option-1",
                modifiers: { active: true, disabled: false, matchesPredicate: true },
                handleClick,
                handleFocus,
            }),
        ).toEqual({
            id: "option-1",
            role: "option",
            roleStructure: "none",
            tabIndex: -1,
            active: true,
            "aria-selected": true,
            disabled: false,
            onClick: handleClick,
            onFocus: handleFocus,
        });
    });

    it("renders selectable options and disabled options", async () => {
        const onItemSelect = jest.fn();
        render(
            <Select<string>
                items={["English", "German"]}
                itemDisabled={(item) => item === "German"}
                itemRenderer={(item, itemProps) => (
                    <MenuItem key={item} text={item} {...selectOptionProps(itemProps)} />
                )}
                onItemSelect={onItemSelect}
            />,
        );

        await userEvent.click(screen.getByRole("button"));
        const english = screen.getByRole("option", { name: "English" });
        const german = screen.getByRole("option", { name: "German" });
        expect(english).toHaveAttribute("aria-selected", "true");
        expect(english).toHaveAttribute("tabindex", "-1");
        expect(english.id).toBeTruthy();
        expect(german).toHaveAttribute("aria-disabled", "true");

        await userEvent.click(english);
        expect(onItemSelect).toHaveBeenCalledWith("English", expect.anything());
    });
});
