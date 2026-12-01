import React from "react";
import { EditorView } from "@codemirror/view";
import { act, fireEvent, render, screen, waitFor } from "@testing-library/react";

import "@testing-library/jest-dom";

import CodeAutocompleteField, { CodeAutocompleteFieldProps } from "../AutoSuggestion";

describe("CodeAutocompleteField", () => {
    let props: CodeAutocompleteFieldProps;

    beforeAll(() => {
        document.createRange = () => {
            const range = new Range();
            range.getBoundingClientRect = jest.fn();
            range.getClientRects = () => {
                return {
                    item: () => null,
                    length: 0,
                    [Symbol.iterator]: jest.fn(),
                };
            };
            return range;
        };
    });

    beforeEach(() => {
        props = {
            label: "test value path",
            initialValue: "",
            onChange: jest.fn(),
            fetchSuggestions: jest.fn(() => undefined),
            checkInput: jest.fn(() => ({
                valid: true,
            })),
            onInputChecked: jest.fn(),
            validationErrorText: "",
            clearIconText: "",
            onFocusChange: jest.fn(),
            id: "test-auto-suggestion",
        };
    });

    it("should render properly", () => {
        const { container } = render(<CodeAutocompleteField {...props} />);
        expect(container).not.toBeEmptyDOMElement();
    });

    it("should set label prop properly", () => {
        const { getByText } = render(<CodeAutocompleteField {...props} />);
        expect(getByText(props.label!)).toBeTruthy();
    });

    it("forwards focus events to the latest callback after a rerender", async () => {
        const { rerender } = render(<CodeAutocompleteField {...props} />);
        const editor = screen.getByRole("combobox");
        await act(async () => editor.focus());
        expect(props.onFocusChange).toHaveBeenCalledWith(true);

        const nextOnFocusChange = jest.fn();
        rerender(<CodeAutocompleteField {...props} onFocusChange={nextOnFocusChange} />);
        await act(async () => editor.blur());

        expect(nextOnFocusChange).toHaveBeenCalledWith(false);
        expect(props.onFocusChange).not.toHaveBeenCalledWith(false);
    });

    it("connects the focused editor to the active suggestion", async () => {
        const { container } = render(
            <CodeAutocompleteField
                {...props}
                initialValue="value"
                autoCompletionRequestDelay={0}
                fetchSuggestions={(inputString, cursorPosition) => ({
                    inputString,
                    cursorPosition,
                    replacementResults: [
                        {
                            replacementInterval: { from: 0, length: 5 },
                            extractedQuery: "",
                            replacements: [{ value: "first" }, { value: "second" }],
                        },
                    ],
                })}
            />,
        );
        const editor = screen.getByRole("combobox");
        act(() => editor.focus());
        const options = await screen.findAllByRole("option");
        expect(container.querySelector('[aria-haspopup="menu"]')).toBeNull();
        expect(editor).toHaveAttribute("aria-haspopup", "listbox");
        expect(editor).toHaveAttribute("aria-controls", options[0].parentElement?.id);
        expect(editor).toHaveAttribute("aria-activedescendant", options[0].id);
        fireEvent.keyDown(editor, { key: "ArrowDown", code: "ArrowDown", keyCode: 40 });
        await waitFor(() => expect(editor).toHaveAttribute("aria-activedescendant", options[1].id));
        const onEscape = jest.fn();
        container.addEventListener("keydown", onEscape);
        fireEvent.keyDown(editor, { key: "Escape", code: "Escape", keyCode: 27 });
        expect(onEscape).not.toHaveBeenCalled();
        await waitFor(() => expect(editor).toHaveAttribute("aria-expanded", "false"));
        expect(editor).not.toHaveAttribute("aria-activedescendant");
        fireEvent.keyDown(editor, { key: "Escape", code: "Escape", keyCode: 27 });
        expect(onEscape).toHaveBeenCalledTimes(1);
    });

    it.each([false, true])("updates the container height (multiline: %s)", (multiline) => {
        const { container, rerender } = render(<CodeAutocompleteField {...props} multiline={multiline} height={120} />);
        const editorContainer = container.querySelector<HTMLElement>(".eccgui-codeeditor");
        expect(editorContainer).toHaveStyle({ height: "120px" });

        rerender(<CodeAutocompleteField {...props} multiline={multiline} height="10rem" />);
        expect(editorContainer).toHaveStyle({ height: "10rem" });

        rerender(<CodeAutocompleteField {...props} multiline={multiline} />);
        expect(editorContainer?.style.height).toBe("");
    });

    it.each([false, true])(
        "leaves Tab available for focus navigation with suggestions open or closed (multiline: %s)",
        async (multiline) => {
            render(
                <CodeAutocompleteField
                    {...props}
                    initialValue="value"
                    mode="json"
                    multiline={multiline}
                    autoCompletionRequestDelay={0}
                    fetchSuggestions={(inputString, cursorPosition) => ({
                        inputString,
                        cursorPosition,
                        replacementResults: [
                            {
                                replacementInterval: { from: 0, length: 5 },
                                extractedQuery: "",
                                replacements: [{ value: "completion" }],
                            },
                        ],
                    })}
                />,
            );
            const editor = screen.getByRole("combobox");
            act(() => editor.focus());
            expect(await screen.findByText("completion")).toBeVisible();
            expect(fireEvent.keyDown(editor, { key: "Tab", code: "Tab", keyCode: 9 })).toBe(true);
            expect(fireEvent.keyDown(editor, { key: "Tab", code: "Tab", keyCode: 9, shiftKey: true })).toBe(true);
            const view = EditorView.findFromDOM(editor);
            act(() => view?.dispatch({ selection: { anchor: 0, head: 5 } }));
            const initialContent = editor.textContent;

            // With suggestions open, Escape only closes the dropdown.
            expect(fireEvent.keyDown(editor, { key: "Escape", code: "Escape", keyCode: 27 })).toBe(false);

            await waitFor(() => expect(screen.queryByText("completion")).not.toBeInTheDocument());
            expect(editor).toHaveFocus();
            expect(editor.textContent).toBe(initialContent);

            expect(fireEvent.keyDown(editor, { key: "Tab", code: "Tab", keyCode: 9 })).toBe(true);
            expect(editor.textContent).toBe(initialContent);
            expect(props.onChange).not.toHaveBeenCalled();
        },
    );
});
