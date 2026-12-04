import React from "react";
import { act, fireEvent, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";

import "@testing-library/jest-dom";

import { MenuItem, MultiSuggestField } from "../../../../index";
import { CustomSearch, Default, dropdownOnFocus, predefinedNotControlledValues } from "../MultiSuggestField.stories";

//const testLabels = ["label1", "label2", "label3", "label4", "label5"];

const items = new Array(50).fill(undefined).map((_, id) => {
    const testLabel = `label${id + 1}`;
    return { testLabel, testId: `${testLabel}-id` };
});

describe("MultiSuggestField", () => {
    it.each([
        { query: "1", shift: true },
        { query: "new tag", shift: true },
        { query: "1", shift: false },
        { query: "new tag", shift: false },
    ])("moves focus without changing the selection for filter '$query' (Shift: $shift)", async ({ query, shift }) => {
        const onSelection = jest.fn();
        render(
            <>
                <button>Previous control</button>
                <MultiSuggestField
                    {...Default.args}
                    onSelection={onSelection}
                    createNewItemFromQuery={(label) => ({ testId: label, testLabel: label })}
                />
                <button>Next control</button>
            </>,
        );
        const input = screen.getByRole("combobox");
        await userEvent.click(input);
        await userEvent.type(input, query);
        await screen.findByRole("option", { name: `Add new item '${query}'` });
        await userEvent.keyboard("{ArrowDown}");
        onSelection.mockClear();
        await userEvent.tab({ shift });

        expect(screen.getByRole("button", { name: shift ? "Previous control" : "Next control" })).toHaveFocus();
        expect(input).toHaveValue(query);
        expect(onSelection).not.toHaveBeenCalled();
        await waitFor(() => expect(screen.queryByRole("listbox")).not.toBeInTheDocument());
    });

    it.each([false, true])(
        "closes on Escape and returns focus to the input (option focused: %s)",
        async (focusOption) => {
            render(<MultiSuggestField {...Default.args} />);
            const input = screen.getByRole("combobox");
            await userEvent.click(input);
            await userEvent.type(input, "1");
            await screen.findByRole("listbox");
            await userEvent.keyboard("{ArrowDown}");
            if (focusOption) act(() => screen.getAllByRole("option")[0].querySelector("a")!.focus());
            await userEvent.keyboard("{Escape}");

            await waitFor(() => expect(screen.queryByRole("listbox")).not.toBeInTheDocument());
            await waitFor(() => expect(input).toHaveFocus());
            expect(input).toHaveValue("1");
            expect(input).not.toHaveAttribute("aria-activedescendant");
        },
    );

    it("keeps the filter when selecting and deselecting existing entries with Enter", async () => {
        render(<MultiSuggestField {...Default.args} />);
        const input = screen.getByRole("combobox");
        await userEvent.click(input);
        await userEvent.type(input, "1");
        await screen.findAllByRole("option");
        await userEvent.keyboard("{ArrowDown}{Enter}");

        expect(screen.getByRole("listbox")).toBeInTheDocument();
        expect(input).toHaveValue("1");
        const selectedOption = screen
            .getAllByRole("option")
            .find((option) => option.getAttribute("aria-selected") === "true");
        expect(selectedOption).toBeDefined();
        act(() => selectedOption!.querySelector("a")!.focus());
        await userEvent.keyboard("{Enter}");
        expect(selectedOption).toHaveAttribute("aria-selected", "false");
        expect(input).toHaveValue("1");
        expect(screen.getAllByRole("option").every((option) => option.textContent?.includes("1"))).toBe(true);
        expect(screen.getByRole("listbox")).toBeInTheDocument();
        expect(input).toHaveFocus();
    });

    it("keeps the popup open when activating a filtered create-option with Enter", async () => {
        render(
            <MultiSuggestField
                {...Default.args}
                createNewItemFromQuery={(label) => ({ testId: label, testLabel: label })}
            />,
        );
        const input = screen.getByRole("combobox");
        await userEvent.click(input);
        await userEvent.type(input, "new tag");
        const option = await screen.findByRole("option", { name: "Add new item 'new tag'" });
        act(() => option.querySelector("a")!.focus());
        await userEvent.keyboard("{Enter}");

        await waitFor(() => expect(input).toHaveValue(""));
        expect(screen.getByRole("combobox")).toHaveAttribute("aria-expanded", "true");
        expect(screen.getByRole("listbox")).toBeInTheDocument();
        expect(input).toHaveFocus();
    });

    it.each([false, true])("clears the filter on keyboard creation (existing matches: %s)", async (existingMatches) => {
        const onSelection = jest.fn();
        render(
            <MultiSuggestField
                {...Default.args}
                items={existingMatches ? [{ testId: "existing", testLabel: "new tag existing" }] : []}
                onSelection={onSelection}
                createNewItemFromQuery={(label) => ({ testId: label, testLabel: label })}
            />,
        );
        const input = screen.getByRole("combobox");
        await userEvent.click(input);
        await userEvent.type(input, "new tag");
        await screen.findByRole("option", { name: "Add new item 'new tag'" });
        if (existingMatches) await userEvent.keyboard("{ArrowDown}");
        await userEvent.keyboard("{Enter}");

        expect(input).toHaveValue("");
        expect(input).toHaveFocus();
        expect(screen.getByRole("listbox")).toBeInTheDocument();
        expect(onSelection).toHaveBeenLastCalledWith(
            expect.objectContaining({
                selectedItems: [{ testId: "new tag", testLabel: "new tag" }],
                createdItems: [{ testId: "new tag", testLabel: "new tag" }],
            }),
        );
    });

    it("exposes one combobox on the focused input and a multi-select listbox", async () => {
        render(<MultiSuggestField {...Default.args} />);
        const input = screen.getByRole("combobox");
        expect(input.tagName).toBe("INPUT");
        expect(input).toHaveAttribute("aria-expanded", "false");
        await userEvent.click(input);
        await userEvent.keyboard("{Enter}{ArrowDown}");
        await waitFor(() => expect(input).toHaveAttribute("aria-expanded", "true"));
        expect(screen.getAllByRole("combobox")).toHaveLength(1);
        expect(input).toHaveFocus();
        expect(input).toHaveAttribute("aria-haspopup", "listbox");
        expect(screen.getByRole("listbox")).toHaveAttribute("aria-multiselectable", "true");
        expect(screen.getByRole("listbox").closest(".bp6-overlay")).toHaveAttribute("aria-live", "off");
        await userEvent.keyboard("{Escape}");
        await waitFor(() => expect(input).toHaveAttribute("aria-expanded", "false"));
    });

    it("removes a focused tag with Enter and names the remove button for its tag", async () => {
        const onSelection = jest.fn();
        const { container } = render(
            <MultiSuggestField {...predefinedNotControlledValues.args} onSelection={onSelection} />,
        );
        const tag = predefinedNotControlledValues.args.selectedItems[0];
        const removeButton = container.querySelector("[data-tag-index='0'] button") as HTMLButtonElement;
        const removeButtonName = removeButton.getAttribute("aria-label");

        act(() => removeButton.focus());
        await userEvent.keyboard("{Enter}");

        expect(container.querySelector("[data-tag-index='0']")).toHaveTextContent(
            predefinedNotControlledValues.args.selectedItems[1].testLabel,
        );
        expect(container.querySelectorAll("[data-tag-index]")).toHaveLength(1);
        expect(removeButtonName).toBe(`Removing tag '${tag.testLabel}'`);
        expect(onSelection).toHaveBeenLastCalledWith(
            expect.objectContaining({
                newlyRemoved: tag,
                selectedItems: predefinedNotControlledValues.args.selectedItems.slice(1),
            }),
        );
    });

    it("exposes the active listbox option to the focused input", async () => {
        render(<MultiSuggestField {...dropdownOnFocus.args} />);
        const input = screen.getByRole("combobox");
        await userEvent.click(input);
        await userEvent.keyboard("{ArrowDown}");

        const activeOptionId = input.getAttribute("aria-activedescendant");
        expect(activeOptionId).toBeTruthy();
        expect(document.getElementById(activeOptionId!)).toHaveAttribute("role", "option");

        await userEvent.keyboard("{ArrowDown}");
        expect(input.getAttribute("aria-activedescendant")).not.toBe(activeOptionId);
    });

    it("announces the selected item after choosing it with Enter", async () => {
        render(<MultiSuggestField {...dropdownOnFocus.args} />);
        const input = screen.getByRole("combobox");
        await userEvent.click(input);
        await userEvent.keyboard("{ArrowDown}{Enter}");

        expect(screen.getByRole("status")).toHaveTextContent(/^Selected /);
    });

    it("connects the focused input to the listbox and labels its auxiliary buttons", async () => {
        render(<MultiSuggestField {...predefinedNotControlledValues.args} />);
        const input = screen.getByRole("combobox");
        await userEvent.click(input);
        await userEvent.keyboard("{Enter}");

        expect(input).toHaveAttribute("aria-controls", screen.getByRole("listbox").id);
        expect(input).toHaveAttribute("aria-autocomplete", "list");
        expect(screen.getByRole("button", { name: "Clear all selected items" })).toBeInTheDocument();
        expect(screen.getByRole("button", { name: "Show options" })).toBeInTheDocument();
    });

    it("uses localized texts for options, buttons and announcements", async () => {
        const selected = predefinedNotControlledValues.args.selectedItems[0];
        render(
            <MultiSuggestField
                {...predefinedNotControlledValues.args}
                selectedItems={[selected]}
                createNewItemFromQuery={(label) => ({ testId: label, testLabel: label })}
                texts={{
                    noResults: "Keine Treffer",
                    createNewItem: (query) => `„${query}“ hinzufügen`,
                    clearSelection: "Auswahl leeren",
                    showOptions: "Optionen anzeigen",
                    removeTag: (label) => `${label} entfernen`,
                    itemSelected: (label) => `${label} ausgewählt`,
                    itemRemoved: (label) => `${label} abgewählt`,
                    selectionCleared: "Auswahl geleert",
                }}
            />,
        );
        expect(screen.getByRole("button", { name: "Auswahl leeren" })).toBeInTheDocument();
        expect(screen.getByRole("button", { name: "Optionen anzeigen" })).toBeInTheDocument();
        expect(screen.getByRole("button", { name: `${selected.testLabel} entfernen` })).toBeInTheDocument();

        const input = screen.getByRole("combobox");
        await userEvent.click(input);
        await userEvent.type(input, "new tag");
        expect(await screen.findByRole("option", { name: "„new tag“ hinzufügen" })).toBeInTheDocument();
        await userEvent.keyboard("{Enter}");
        expect(screen.getByRole("status")).toHaveTextContent("new tag ausgewählt");

        await userEvent.click(screen.getByRole("button", { name: "new tag entfernen" }));
        expect(screen.getByRole("status")).toHaveTextContent("new tag abgewählt");

        await userEvent.click(screen.getByRole("button", { name: "Auswahl leeren" }));
        expect(screen.getByRole("status")).toHaveTextContent("Auswahl geleert");
    });

    it("shows a localized text if no option matches", async () => {
        render(<MultiSuggestField {...dropdownOnFocus.args} texts={{ noResults: "Keine Treffer" }} />);
        const input = screen.getByRole("combobox");
        await userEvent.click(input);
        await userEvent.type(input, "xyz");
        expect(await screen.findByText("Keine Treffer")).toBeInTheDocument();
    });

    it("keeps supporting the deprecated text properties, but prefers texts", async () => {
        const { unmount } = render(
            <MultiSuggestField
                {...Default.args}
                noResultText="Old no results"
                newItemCreationText="Old create"
                createNewItemFromQuery={(label) => ({ testId: label, testLabel: label })}
            />,
        );
        let input = screen.getByRole("combobox");
        await userEvent.click(input);
        await userEvent.type(input, "new tag");
        expect(await screen.findByRole("option", { name: "Old create 'new tag'" })).toBeInTheDocument();
        unmount();

        render(
            <MultiSuggestField
                {...Default.args}
                newItemCreationText="Old create"
                texts={{ createNewItem: (query) => `New create ${query}` }}
                createNewItemFromQuery={(label) => ({ testId: label, testLabel: label })}
            />,
        );
        input = screen.getByRole("combobox");
        await userEvent.click(input);
        await userEvent.type(input, "new tag");
        expect(await screen.findByRole("option", { name: "New create new tag" })).toBeInTheDocument();
    });

    it("keeps custom option and tag props while exposing option selection", async () => {
        const selected = predefinedNotControlledValues.args.selectedItems[0];
        render(
            <MultiSuggestField
                {...predefinedNotControlledValues.args}
                selectedItems={[selected]}
                itemRenderer={(item, { handleClick, modifiers }) => (
                    <MenuItem key={item.testId} text={item.testLabel} active={modifiers.active} onClick={handleClick} />
                )}
                tagInputProps={{ tagProps: { intent: "warning" } }}
            />,
        );
        const input = screen.getByRole("combobox");
        await userEvent.click(input);
        await userEvent.keyboard("{Enter}");
        await userEvent.keyboard("{ArrowDown}");

        expect(document.getElementById(input.getAttribute("aria-activedescendant")!)).toHaveAttribute("role", "option");
        const option = screen.getByRole("option", { name: selected.testLabel });
        expect(option).toHaveAttribute("aria-selected", "true");
        expect(option.querySelector(".bp6-menu-item-selected-icon")).toBeInTheDocument();
        expect(screen.getByRole("button", { name: `Removing tag '${selected.testLabel}'` })).toBeInTheDocument();
    });

    it("shows only the checkbox icon for a selected option", async () => {
        const selected = predefinedNotControlledValues.args.selectedItems[0];
        render(<MultiSuggestField {...predefinedNotControlledValues.args} />);
        await userEvent.click(screen.getByRole("combobox"));
        await userEvent.keyboard("{Enter}");

        const option = screen.getByRole("option", { name: selected.testLabel });
        expect(option).toHaveAttribute("aria-selected", "true");
        expect(option.querySelector(".bp6-menu-item-icon")).toBeInTheDocument();
        expect(option.querySelector(".bp6-menu-item-selected-icon")).not.toBeInTheDocument();
    });

    describe("uncontrolled (when only selectedItems or onSelect is provided)", () => {
        it("should render default input", () => {
            const { container } = render(<MultiSuggestField {...Default.args} />);
            const [input] = container.getElementsByClassName("eccgui-multiselect");

            expect(input).toBeInTheDocument();
        });

        it("should render default selected items", async () => {
            const { getByText } = render(<MultiSuggestField {...predefinedNotControlledValues.args} />);

            const [firstSelected, secondSelected]: Array<string> = predefinedNotControlledValues.args.selectedItems.map(
                ({ testLabel }) => testLabel,
            );

            await waitFor(() => {
                expect(getByText(firstSelected)).toBeInTheDocument();
                expect(getByText(secondSelected)).toBeInTheDocument();
            });
        });

        it("should clear all selected items on clear button click", async () => {
            const { container } = render(
                <MultiSuggestField
                    data-test-id="multi-suggest-field"
                    {...predefinedNotControlledValues.args}
                    onSelection={undefined}
                />,
            );

            const selectedLength = predefinedNotControlledValues.args.selectedItems.length;

            expect(container.querySelectorAll("[data-tag-index]").length).toBe(selectedLength);

            const clearButton = container.querySelector('[data-test-id="multi-suggest-field_clearance"');

            expect(clearButton).toBeInTheDocument();

            fireEvent.click(clearButton!);

            await waitFor(() => {
                expect(container.querySelectorAll("[data-tag-index]").length).toBe(0);
            });
        });

        it("should filter options and reset them if the query is empty", async () => {
            const { container } = render(<MultiSuggestField {...dropdownOnFocus.args} />);

            const [inputContainer] = container.getElementsByClassName("eccgui-multiselect");
            const [input] = inputContainer.getElementsByTagName("input");

            fireEvent.click(input);

            await waitFor(() => {
                const listbox = screen.getByRole("listbox");
                expect(listbox).toBeInTheDocument();

                expect(listbox.querySelectorAll('[role="option"]')).toHaveLength(dropdownOnFocus.args.items.length);
                expect(listbox.querySelectorAll('[role="menuitem"]')).toHaveLength(0);

                const menuItems = listbox.getElementsByClassName("eccgui-menu__item");
                expect(menuItems.length).toBe(dropdownOnFocus.args.items.length);
            });

            fireEvent.change(input, { target: { value: "cras" } });

            await waitFor(() => {
                const listbox = screen.getByRole("listbox");
                const menuItems = listbox.getElementsByClassName("eccgui-menu__item");

                expect(menuItems.length).toBe(1);

                const noResult = screen.queryByText(dropdownOnFocus.args.texts!.noResults!);
                expect(noResult).not.toBeInTheDocument();
            });

            fireEvent.change(input, { target: { value: "ttt" } });

            await waitFor(() => {
                const listbox = screen.getByRole("listbox");
                expect(listbox.querySelectorAll('[role="option"]')).toHaveLength(1);
                expect(listbox.querySelectorAll('[role="menuitem"]')).toHaveLength(0);
                const menuItems = listbox.getElementsByClassName("eccgui-menu__item");

                expect(menuItems.length).toBe(1);

                const noResult = screen.queryByText(dropdownOnFocus.args.texts!.noResults!);
                expect(noResult).toBeInTheDocument();
            });

            fireEvent.change(input, { target: { value: "" } });

            await waitFor(() => {
                const listbox = screen.getByRole("listbox");
                const menuItems = listbox.getElementsByClassName("eccgui-menu__item");
                expect(menuItems.length).toBe(dropdownOnFocus.args.items.length);
            });
        });

        it("should render disable field with selected items", async () => {
            const { container, getByText } = render(
                <MultiSuggestField {...predefinedNotControlledValues.args} disabled />,
            );

            const [inputTargetContainer] = container.getElementsByClassName("eccgui-multiselect__target");

            expect(inputTargetContainer.getAttribute("aria-disabled")).toBe("true");

            const [firstSelected, secondSelected]: Array<string> = predefinedNotControlledValues.args.selectedItems.map(
                ({ testLabel }) => testLabel,
            );

            await waitFor(() => {
                expect(getByText(firstSelected)).toBeInTheDocument();
                expect(getByText(secondSelected)).toBeInTheDocument();
            });
        });

        it("should set deferred selection correctly when only selected items provided and remove selection", async () => {
            const args = { ...predefinedNotControlledValues.args, selectedItems: [] };

            const { rerender, container } = render(<MultiSuggestField {...args} data-test-id="multi-suggest-field" />);

            const clearButtonBefore = container.querySelector("[data-test-id='multi-suggest-field_clearance'");

            expect(clearButtonBefore).not.toBeInTheDocument();

            const [firstSelected, secondSelected]: Array<string> = predefinedNotControlledValues.args.selectedItems.map(
                ({ testLabel }) => testLabel,
            );

            await waitFor(() => {
                expect(screen.queryByText(firstSelected)).toBeNull();
                expect(screen.queryByText(secondSelected)).toBeNull();
            });

            rerender(<MultiSuggestField {...predefinedNotControlledValues.args} data-test-id="multi-suggest-field" />);

            await waitFor(() => {
                expect(screen.getByText(firstSelected)).toBeInTheDocument();
                expect(screen.getByText(secondSelected)).toBeInTheDocument();
            });

            await waitFor(() => {
                const clearButtonAfter = container.querySelector("[data-test-id='multi-suggest-field_clearance'");

                expect(clearButtonAfter).toBeInTheDocument();

                fireEvent.click(clearButtonAfter!);
            });

            await waitFor(() => {
                expect(container.querySelectorAll("[data-tag-index]").length).toBe(0);
            });
        });

        it("should render disable field with deferred selected items", async () => {
            const { container, rerender } = render(
                <MultiSuggestField {...predefinedNotControlledValues.args} selectedItems={[]} disabled />,
            );

            const [inputTargetContainer] = container.getElementsByClassName("eccgui-multiselect__target");

            expect(inputTargetContainer.getAttribute("aria-disabled")).toBe("true");

            const [firstSelected, secondSelected]: Array<string> = predefinedNotControlledValues.args.selectedItems.map(
                ({ testLabel }) => testLabel,
            );

            await waitFor(() => {
                expect(screen.queryByText(firstSelected)).toBeNull();
                expect(screen.queryByText(secondSelected)).toBeNull();
            });

            rerender(<MultiSuggestField {...predefinedNotControlledValues.args} disabled />);

            const [updatedInputTargetContainer] = container.getElementsByClassName("eccgui-multiselect__target");

            expect(updatedInputTargetContainer.getAttribute("aria-disabled")).toBe("true");

            await waitFor(() => {
                expect(screen.getByText(firstSelected)).toBeInTheDocument();
                expect(screen.getByText(secondSelected)).toBeInTheDocument();
            });
        });

        it("should call onSelection function with the selected items", async () => {
            const onSelection = jest.fn();

            const { container } = render(
                <MultiSuggestField {...dropdownOnFocus.args} items={items} onSelection={onSelection} />,
            );

            const [inputContainer] = container.getElementsByClassName("eccgui-multiselect");
            const [input] = inputContainer.getElementsByTagName("input");

            fireEvent.click(input);

            await waitFor(() => {
                const listbox = screen.getByRole("listbox");
                expect(listbox).toBeInTheDocument();

                const menuItems = listbox.getElementsByClassName("eccgui-menu__item");
                expect(menuItems.length).toBe(dropdownOnFocus.args.items.length);

                const item = menuItems[0];
                fireEvent.click(item);
            });

            await waitFor(() => {
                const expectedObject = {
                    createdItems: [],
                    newlySelected: items[0],
                    selectedItems: [items[0]],
                };
                expect(onSelection).toHaveBeenCalledWith(expectedObject);
            });
        });

        it("should set newlySelected only when an item is added", async () => {
            const onSelection = jest.fn();
            const initiallySelected = predefinedNotControlledValues.args.selectedItems;

            const { container } = render(
                <MultiSuggestField
                    {...dropdownOnFocus.args}
                    items={items}
                    selectedItems={initiallySelected}
                    onSelection={onSelection}
                />,
            );

            await waitFor(() => {
                expect(onSelection).toHaveBeenCalledWith({
                    createdItems: [],
                    selectedItems: initiallySelected,
                });
            });

            onSelection.mockClear();

            const [inputContainer] = container.getElementsByClassName("eccgui-multiselect");
            const [input] = inputContainer.getElementsByTagName("input");

            fireEvent.click(input);

            await waitFor(() => {
                const listbox = screen.getByRole("listbox");
                const menuItems = listbox.getElementsByClassName("eccgui-menu__item");

                expect(menuItems.length).toBe(dropdownOnFocus.args.items.length);

                fireEvent.click(menuItems[2]);
            });

            await waitFor(() => {
                expect(onSelection).toHaveBeenLastCalledWith({
                    createdItems: [],
                    newlySelected: items[2],
                    selectedItems: [...initiallySelected, items[2]],
                });
            });
        });

        it("should set newlyRemoved only when an item is removed", async () => {
            const onSelection = jest.fn();
            const initiallySelected = predefinedNotControlledValues.args.selectedItems;

            const { container } = render(
                <MultiSuggestField
                    {...predefinedNotControlledValues.args}
                    selectedItems={initiallySelected}
                    onSelection={onSelection}
                />,
            );

            await waitFor(() => {
                expect(onSelection).toHaveBeenCalledWith({
                    createdItems: [],
                    selectedItems: initiallySelected,
                });
            });

            onSelection.mockClear();

            const [firstTag] = Array.from(container.querySelectorAll("span[data-tag-index]"));
            const removeTagButton = firstTag.querySelector("button");

            fireEvent.click(removeTagButton!);

            await waitFor(() => {
                expect(onSelection).toHaveBeenLastCalledWith({
                    createdItems: [],
                    newlyRemoved: initiallySelected[0],
                    selectedItems: initiallySelected.slice(1),
                });
            });
        });

        it("should filter items by custom search function", async () => {
            const { container } = render(<MultiSuggestField {...CustomSearch.args} items={items} />);

            const [inputContainer] = container.getElementsByClassName("eccgui-multiselect");
            const [input] = inputContainer.getElementsByTagName("input");

            fireEvent.click(input);

            await waitFor(() => {
                const listbox = screen.getByRole("listbox");
                expect(listbox).toBeInTheDocument();

                const menuItems = listbox.getElementsByClassName("eccgui-menu__item");
                expect(menuItems.length).toBe(CustomSearch.args.items.length);
            });

            fireEvent.change(input, { target: { value: "label11" } });

            await waitFor(() => {
                const listbox = screen.getByRole("listbox");
                expect(listbox).toBeInTheDocument();

                const menuItems = listbox.getElementsByClassName("eccgui-menu__item");
                expect(menuItems.length).toBe(1);

                const item = menuItems[0];

                const [div] = item.getElementsByTagName("div");
                expect(div.textContent).toBe("label11");
            });

            fireEvent.change(input, { target: { value: "label11-id" } });

            await waitFor(() => {
                const listbox = screen.getByRole("listbox");
                expect(listbox).toBeInTheDocument();

                const menuItems = listbox.getElementsByClassName("eccgui-menu__item");
                expect(menuItems.length).toBe(1);

                const item = menuItems[0];

                const [div] = item.getElementsByTagName("div");
                expect(div.textContent).toBe("label11");
            });

            fireEvent.change(input, { target: { value: "label11-id-other" } });

            await waitFor(() => {
                const listbox = screen.getByRole("listbox");
                expect(listbox).toBeInTheDocument();

                const menuItems = listbox.getElementsByClassName("eccgui-menu__item");
                expect(menuItems.length).toBe(1);

                const item = menuItems[0];

                const [div] = item.getElementsByTagName("div");
                expect(div.textContent).toBe("No results.");
            });
        });
    });

    describe("controlled (when both selectedItems and onSelect are provided)", () => {
        it("should render default selected items", async () => {
            const onSelection = jest.fn();

            const { getByText } = render(
                <MultiSuggestField {...predefinedNotControlledValues.args} onSelection={onSelection} />,
            );

            const [firstSelected, secondSelected]: Array<string> = predefinedNotControlledValues.args.selectedItems.map(
                ({ testLabel }) => testLabel,
            );

            await waitFor(() => {
                expect(getByText(firstSelected)).toBeInTheDocument();
                expect(getByText(secondSelected)).toBeInTheDocument();
            });

            await waitFor(() => {
                expect(onSelection).toHaveBeenCalledWith({
                    createdItems: [],
                    selectedItems: predefinedNotControlledValues.args.selectedItems,
                });
            });
        });

        it("should call onSelection function with the selected items", async () => {
            const onSelection = jest.fn((values) => {
                // eslint-disable-next-line no-console
                console.log("Mocked onSelection function values: ", values);
            });

            const { container } = render(
                <MultiSuggestField
                    {...dropdownOnFocus.args}
                    items={items}
                    selectedItems={[]}
                    onSelection={onSelection}
                />,
            );

            const [inputContainer] = container.getElementsByClassName("eccgui-multiselect");
            const [input] = inputContainer.getElementsByTagName("input");

            fireEvent.click(input);

            await waitFor(() => {
                const listbox = screen.getByRole("listbox");
                expect(listbox).toBeInTheDocument();

                const menuItems = listbox.getElementsByClassName("eccgui-menu__item");
                expect(menuItems.length).toBe(dropdownOnFocus.args.items.length);

                const item = menuItems[0];
                fireEvent.click(item);
            });

            await waitFor(() => {
                const expectedObject = {
                    createdItems: [],
                    newlySelected: items[0],
                    selectedItems: [items[0]],
                };

                expect(onSelection).toHaveBeenCalledWith(expectedObject);
            });
        });

        it("should set deferred selection correctly and reset values", async () => {
            const onSelection = jest.fn((values) => {
                // eslint-disable-next-line no-console
                console.log("Mocked onSelection function values: ", values);
            });

            const items = predefinedNotControlledValues.args.items;

            const args = { ...predefinedNotControlledValues.args, selectedItems: [], onSelection: onSelection };

            const { container, rerender } = render(<MultiSuggestField {...args} data-test-id="multi-suggest-field" />);

            const [inputContainer] = container.getElementsByClassName("eccgui-multiselect");
            const [input] = inputContainer.getElementsByTagName("input");

            const clearButtonBefore = container.querySelector("[data-test-id='multi-suggest-field_clearance'");

            expect(clearButtonBefore).not.toBeInTheDocument();

            fireEvent.click(input);

            await waitFor(() => {
                const listbox = screen.getByRole("listbox");
                expect(listbox).toBeInTheDocument();

                const menuItems = listbox.getElementsByClassName("eccgui-menu__item");
                expect(menuItems.length).toBe(predefinedNotControlledValues.args.items.length);

                const item = menuItems[0];
                fireEvent.click(item);
            });

            await waitFor(() => {
                const expectedObject = {
                    createdItems: [],
                    newlySelected: items[0],
                    selectedItems: [items[0]],
                };
                expect(onSelection).toHaveBeenCalledWith(expectedObject);
            });

            const selectedItems = items.slice(2);

            rerender(<MultiSuggestField {...args} selectedItems={selectedItems} data-test-id="multi-suggest-field" />);

            await waitFor(() => {
                const listbox = screen.getByRole("listbox");
                expect(listbox).toBeInTheDocument();

                const menuItems = listbox.getElementsByClassName("eccgui-menu__item");
                expect(menuItems.length).toBe(predefinedNotControlledValues.args.items.length);

                const item = menuItems[0];
                fireEvent.click(item);
            });

            await waitFor(() => {
                const expectedObject = {
                    createdItems: [],
                    newlySelected: items[0],
                    selectedItems: [...selectedItems, items[0]],
                };

                expect(onSelection).toHaveBeenCalledWith(expectedObject);
            });

            await waitFor(() => {
                const clearButtonAfter = container.querySelector("[data-test-id='multi-suggest-field_clearance'");

                expect(clearButtonAfter).toBeInTheDocument();

                fireEvent.click(clearButtonAfter!);
            });

            await waitFor(() => {
                const expectedObject = {
                    createdItems: [],
                    selectedItems: [],
                };

                expect(onSelection).toHaveBeenCalledWith(expectedObject);
            });
        });

        it("should set prePopulateWithItems as selected values and override passed values", async () => {
            const onSelection = jest.fn((values) => {
                // eslint-disable-next-line no-console
                console.log("Mocked onSelection function values: ", values);
            });

            const items = dropdownOnFocus.args.items;

            const args = { ...dropdownOnFocus.args, onSelection: onSelection };

            const { container } = render(
                <MultiSuggestField {...args} data-test-id="multi-suggest-field" prePopulateWithItems />,
            );

            await waitFor(() => {
                const expectedObject = {
                    createdItems: [],
                    selectedItems: items,
                };
                expect(onSelection).toHaveBeenCalledWith(expectedObject);
            });

            const tags = container.querySelectorAll("span[data-tag-index]");

            expect(tags.length).toBe(items.length);
        });

        it("should correctly deselect all tags from input", async () => {
            const onSelection = jest.fn((values) => {
                // eslint-disable-next-line no-console
                console.log("Mocked onSelection function values 111: ", values);
            });

            const items = predefinedNotControlledValues.args.items;

            const args = { ...predefinedNotControlledValues.args, selectedItems: undefined, onSelection: onSelection };

            const { container } = render(
                <MultiSuggestField {...args} data-test-id="multi-suggest-field" prePopulateWithItems />,
            );

            await waitFor(() => {
                const expectedObject = {
                    createdItems: [],
                    selectedItems: items,
                };
                expect(onSelection).toHaveBeenCalledWith(expectedObject);
            });

            let tags = container.querySelectorAll("span[data-tag-index]");
            expect(tags.length).toBe(items.length);

            for (let i = 0; i < items.length; i += 1) {
                const tag = tags[0];
                expect(tag.querySelector("span")).toHaveTextContent(items[i].testLabel);

                const removeTagButton = tag.querySelector("button");
                expect(removeTagButton).toBeTruthy();

                fireEvent.click(removeTagButton!);

                await waitFor(() => {
                    const selected = items.slice(i + 1);

                    const expectedObject = {
                        createdItems: [],
                        newlyRemoved: items[i],
                        selectedItems: selected,
                    };

                    expect(onSelection).toHaveBeenCalledWith(expectedObject);
                });

                tags = container.querySelectorAll("span[data-tag-index]");
            }

            const tagsAfterRemove = container.querySelectorAll("span[data-tag-index]");
            expect(tagsAfterRemove.length).toBe(0);
        });

        it("should not contain the custom css property when limitHeightOpened not provided", async () => {
            const { container } = render(
                <MultiSuggestField {...Default.args} openOnKeyDown={false} data-testid="multi-suggest-field" />,
            );

            const [inputTargetContainer] = container.getElementsByClassName("eccgui-multiselect");

            fireEvent.click(inputTargetContainer);

            await waitFor(() => {
                const dropdown = screen.getByTestId("multi-suggest-field_dropdown");
                const customProperty = (dropdown as HTMLElement)?.style?.getPropertyValue(
                    "--eccgui-multisuggestfield-max-height",
                );

                expect(customProperty).toBeFalsy();
            });
        });

        it("should notcontain the custom css property when limitHeightOpened greater than 100", async () => {
            const { container } = render(
                <MultiSuggestField
                    {...Default.args}
                    openOnKeyDown={false}
                    limitHeightOpened={110}
                    data-testid="multi-suggest-field"
                />,
            );

            const [inputTargetContainer] = container.getElementsByClassName("eccgui-multiselect");

            fireEvent.click(inputTargetContainer);

            await waitFor(() => {
                const dropdown = screen.getByTestId("multi-suggest-field_dropdown");

                const customProperty = (dropdown as HTMLElement)?.style?.getPropertyValue(
                    "--eccgui-multisuggestfield-max-height",
                );

                expect(customProperty).toBeFalsy();
            });
        });

        it("should contain the custom css property when limitHeightOpened is true", async () => {
            const { container } = render(
                <MultiSuggestField
                    {...Default.args}
                    openOnKeyDown={false}
                    limitHeightOpened
                    data-testid="multi-suggest-field"
                />,
            );

            const [inputTargetContainer] = container.getElementsByClassName("eccgui-multiselect");

            fireEvent.click(inputTargetContainer);

            await waitFor(() => {
                const dropdown = screen.getByTestId("multi-suggest-field_dropdown");

                const customProperty = (dropdown as HTMLElement)?.style?.getPropertyValue(
                    "--eccgui-multisuggestfield-max-height",
                );

                expect(customProperty).toBeDefined();
            });
        });

        it("should contain the custom css property when limitHeightOpened a valid number value", async () => {
            const { container } = render(
                <MultiSuggestField
                    {...Default.args}
                    openOnKeyDown={false}
                    limitHeightOpened={80}
                    data-testid="multi-suggest-field"
                />,
            );

            const [inputTargetContainer] = container.getElementsByClassName("eccgui-multiselect");

            fireEvent.click(inputTargetContainer);

            await waitFor(() => {
                const dropdown = screen.getByTestId("multi-suggest-field_dropdown");

                const customProperty = (dropdown as HTMLElement)?.style?.getPropertyValue(
                    "--eccgui-multisuggestfield-max-height",
                );

                expect(customProperty).toBeDefined();
            });
        });
    });
});
