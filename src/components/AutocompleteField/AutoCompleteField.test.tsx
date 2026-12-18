import React from "react";
import { act, fireEvent, render, screen, waitFor } from "@testing-library/react";

import "@testing-library/jest-dom";

import { suggestFieldUtils } from "../SuggestField";

import { SuggestField } from "./AutoCompleteField";

describe("SuggestField", () => {
    it("renders suggestions as listbox options", async () => {
        render(
            <SuggestField<string, string>
                onSearch={() => ["Alpha"]}
                itemRenderer={(item) => item}
                itemValueRenderer={(item) => item}
                itemValueSelector={(item) => item}
                itemValueString={(item) => item}
                noResultText="No results"
            />,
        );

        fireEvent.focus(screen.getByRole("combobox"));

        const listbox = await screen.findByRole("listbox");
        expect(listbox.querySelectorAll('[role="option"]')).toHaveLength(1);
        expect(listbox.querySelectorAll('[role="menuitem"]')).toHaveLength(0);
    });

    it("sets an ID on the default option", async () => {
        render(
            <SuggestField<string, string>
                onSearch={() => ["Alpha"]}
                itemRenderer={(item) => item}
                itemValueRenderer={(item) => item}
                itemValueSelector={(item) => item}
                itemValueString={(item) => item}
                noResultText="No results"
            />,
        );

        const input = screen.getByRole("combobox");
        act(() => input.focus());

        await waitFor(() => expect(screen.getByRole("listbox")).toHaveTextContent("Alpha"));
        const listbox = screen.getByRole("listbox");
        const option = listbox.querySelector('[role="option"]');
        expect(option?.id).toBeTruthy();
    });

    it("provides the option ID to a custom item renderer", async () => {
        const ids: Array<string | undefined> = [];
        render(
            <SuggestField<string, string>
                onSearch={() => ["Alpha", "Beta"]}
                itemRenderer={(item, _query, modifiers, handleClick) => {
                    ids.push(modifiers.id);
                    return (
                        <li
                            key={item}
                            role="option"
                            id={modifiers.id}
                            aria-selected={modifiers.active}
                            onClick={handleClick}
                        >
                            {item}
                        </li>
                    );
                }}
                itemValueRenderer={(item) => item}
                itemValueSelector={(item) => item}
                itemValueString={(item) => item}
                noResultText="No results"
            />,
        );

        const input = screen.getByRole("combobox");
        act(() => input.focus());

        await waitFor(() => expect(screen.getByRole("listbox")).toHaveTextContent("Beta"));
        const listbox = screen.getByRole("listbox");
        const [alpha, beta] = Array.from(listbox.querySelectorAll('[role="option"]'));
        expect(alpha.id).toBeTruthy();
        expect(beta.id).toBeTruthy();
        expect(alpha.id).not.toBe(beta.id);
        expect(ids).toContain(alpha.id);
    });

    it("references the list of options from the input field", async () => {
        let resolveSearch!: (items: string[]) => void;
        render(
            <SuggestField<string, string>
                onSearch={() =>
                    new Promise<string[]>((resolve) => {
                        resolveSearch = resolve;
                    })
                }
                itemRenderer={(item) => item}
                itemValueRenderer={(item) => item}
                itemValueSelector={(item) => item}
                itemValueString={(item) => item}
                noResultText="No results"
            />,
        );

        const input = screen.getByRole("combobox");
        act(() => input.focus());
        await waitFor(() => expect(resolveSearch).toBeDefined());
        expect(screen.getByRole("progressbar")).toBeInTheDocument();
        const loadingList = screen.getByRole("listbox");
        expect(loadingList.id).toBeTruthy();
        expect(input).toHaveAttribute("aria-controls", loadingList.id);

        await act(async () => resolveSearch(["Alpha"]));
        await waitFor(() => expect(screen.getByRole("listbox")).toHaveTextContent("Alpha"));
        expect(input).toHaveAttribute("aria-controls", screen.getByRole("listbox").id);
    });

    it("references the active option from the input field", async () => {
        render(
            <SuggestField<string, string>
                onSearch={() => ["Alpha", "Beta"]}
                itemRenderer={(item) => item}
                itemValueRenderer={(item) => item}
                itemValueSelector={(item) => item}
                itemValueString={(item) => item}
                noResultText="No results"
            />,
        );

        const input = screen.getByRole("combobox");
        act(() => input.focus());
        await waitFor(() => expect(screen.getByRole("listbox")).toHaveTextContent("Beta"));
        const [alpha, beta] = Array.from(screen.getByRole("listbox").querySelectorAll('[role="option"]'));

        await waitFor(() => expect(input).toHaveAttribute("aria-activedescendant", alpha.id));
        expect(alpha).toHaveAttribute("aria-selected", "true");
        expect(beta).toHaveAttribute("aria-selected", "false");

        fireEvent.keyDown(input, { key: "ArrowDown" });
        await waitFor(() => expect(input).toHaveAttribute("aria-activedescendant", beta.id));
        expect(beta).toHaveAttribute("aria-selected", "true");

        fireEvent.keyDown(input, { key: "Escape" });
        await waitFor(() => expect(input).not.toHaveAttribute("aria-activedescendant"));
    });

    it.each([
        ["at the same position", "a"],
        ["at another position", "b"],
    ])("references the active option again if it is part of new results %s", async (_position, typed) => {
        render(
            <SuggestField<string, string>
                onSearch={(query) => ["Alpha", "Beta"].filter((item) => item.toLowerCase().includes(query))}
                itemRenderer={(item) => item}
                itemValueRenderer={(item) => item}
                itemValueSelector={(item) => item}
                itemValueString={(item) => item}
                noResultText="No results"
            />,
        );

        const input = screen.getByRole("combobox");
        act(() => input.focus());
        await waitFor(() => expect(screen.getByRole("listbox")).toHaveTextContent("Beta"));
        fireEvent.keyDown(input, { key: "ArrowDown" });
        await waitFor(() => expect(input).toHaveAttribute("aria-activedescendant"));

        fireEvent.change(input, { target: { value: typed } });
        await waitFor(() => expect(screen.queryByRole("progressbar")).not.toBeInTheDocument());
        const beta = Array.from(screen.getByRole("listbox").querySelectorAll('[role="option"]')).find(
            (option) => option.textContent === "Beta",
        );
        expect(beta).toHaveAttribute("aria-selected", "true");
        await waitFor(() => expect(input).toHaveAttribute("aria-activedescendant", beta?.id));
    });

    it("references the option to create a new item", async () => {
        render(
            <SuggestField<string, string>
                onSearch={() => []}
                itemRenderer={(item) => item}
                itemValueRenderer={(item) => item}
                itemValueSelector={(item) => item}
                itemValueString={(item) => item}
                noResultText="No results"
                createNewItem={{
                    itemFromQuery: (query) => query,
                    itemRenderer: suggestFieldUtils.createNewItemRendererFactory((query) => `Create "${query}"`),
                    showNewItemOptionFirst: true,
                }}
            />,
        );

        const input = screen.getByRole("combobox");
        act(() => input.focus());
        fireEvent.change(input, { target: { value: "Gamma" } });
        await waitFor(() => expect(screen.getByRole("listbox")).toHaveTextContent('Create "Gamma"'));
        const option = screen.getByRole("listbox").querySelector('[role="option"]');

        expect(option?.id).toBeTruthy();
        expect(option).toHaveAttribute("aria-selected", "true");
        await waitFor(() => expect(input).toHaveAttribute("aria-activedescendant", option?.id));
    });

    it("ignores an old result as soon as the query changes", async () => {
        jest.useFakeTimers();
        try {
            let resolveFirst!: (items: string[]) => void;
            const first = new Promise<string[]>((resolve) => {
                resolveFirst = resolve;
            });
            const onSearch = jest.fn((query: string) => (query === "first" ? first : Promise.resolve(["New choice"])));
            render(
                <SuggestField<string, string>
                    onSearch={onSearch}
                    itemRenderer={(item) => item}
                    itemValueRenderer={(item) => item}
                    itemValueSelector={(item) => item}
                    itemValueString={(item) => item}
                    noResultText="No results"
                />,
            );
            const input = screen.getByRole("combobox");
            act(() => input.focus());
            fireEvent.change(input, { target: { value: "first" } });
            await act(async () => jest.advanceTimersByTime(200));
            expect(onSearch).toHaveBeenCalledTimes(1);

            fireEvent.change(input, { target: { value: "second" } });
            await act(async () => resolveFirst(["Old choice"]));
            expect(onSearch).toHaveBeenCalledTimes(1);
            expect(screen.queryByRole("option", { name: "Old choice" })).not.toBeInTheDocument();
            expect(screen.getByRole("progressbar")).toBeVisible();

            await act(async () => jest.advanceTimersByTime(200));
            expect(screen.getByRole("option", { name: "New choice" })).toBeVisible();
        } finally {
            jest.useRealTimers();
        }
    });

    it("does not append a pending page to the next search", async () => {
        jest.useFakeTimers();
        try {
            let resolvePage!: (items: string[]) => void;
            const page = new Promise<string[]>((resolve) => {
                resolvePage = resolve;
            });
            const loadMoreResults = jest.fn(() => page);
            render(
                <SuggestField<string, string>
                    onSearch={(query) => (query ? ["Current choice"] : ["Initial choice"])}
                    loadMoreResults={loadMoreResults}
                    itemRenderer={(item) => item}
                    itemValueRenderer={(item) => item}
                    itemValueSelector={(item) => item}
                    itemValueString={(item) => item}
                    noResultText="No results"
                />,
            );
            const input = screen.getByRole("combobox");
            act(() => input.focus());
            await act(async () => jest.advanceTimersByTime(200));

            const listbox = screen.getByRole("listbox");
            fireEvent.scroll(listbox);
            fireEvent.scroll(listbox);
            expect(loadMoreResults).toHaveBeenCalledTimes(1);
            fireEvent.change(input, { target: { value: "next" } });
            await act(async () => jest.advanceTimersByTime(200));
            expect(screen.getByRole("option", { name: "Current choice" })).toBeVisible();

            await act(async () => resolvePage(["Stale page"]));
            expect(screen.queryByRole("option", { name: "Stale page" })).not.toBeInTheDocument();
            expect(screen.getByRole("option", { name: "Current choice" })).toBeVisible();
        } finally {
            jest.useRealTimers();
        }
    });

    it("applies menu props to the list of options", async () => {
        const onScroll = jest.fn();
        const loadMoreResults = jest.fn(async () => undefined);
        render(
            <SuggestField<string, string>
                onSearch={() => ["Alpha"]}
                itemRenderer={(item, _query, modifiers) => (
                    <li key={item} id={modifiers.id}>
                        {item} <button>Details</button>
                    </li>
                )}
                itemValueRenderer={(item) => item}
                itemValueSelector={(item) => item}
                itemValueString={(item) => item}
                noResultText="No results"
                loadMoreResults={loadMoreResults}
                menuProps={{ role: "list", "aria-label": "Suggestions", onScroll }}
            />,
        );

        const input = screen.getByRole("combobox");
        act(() => input.focus());
        await waitFor(() => expect(screen.getByRole("list", { name: "Suggestions" })).toHaveTextContent("Alpha"));
        const list = screen.getByRole("list", { name: "Suggestions" });

        expect(screen.queryByRole("listbox")).not.toBeInTheDocument();
        expect(input).toHaveAttribute("aria-controls", list.id);

        fireEvent.scroll(list);
        expect(onScroll).toHaveBeenCalledTimes(1);
        await waitFor(() => expect(loadMoreResults).toHaveBeenCalledTimes(1));
    });

    it("adapts the message without results to the list role", async () => {
        render(
            <SuggestField<string, string>
                onSearch={() => []}
                itemRenderer={(item) => item}
                itemValueRenderer={(item) => item}
                itemValueSelector={(item) => item}
                itemValueString={(item) => item}
                noResultText="No results"
                menuProps={{ role: "list" }}
            />,
        );

        act(() => screen.getByRole("combobox").focus());
        await waitFor(() => expect(screen.getByRole("list")).toHaveTextContent("No results"));
        const list = screen.getByRole("list");

        expect(list.querySelectorAll('[role="option"]')).toHaveLength(0);
        expect(screen.getByRole("listitem")).toHaveTextContent("No results");
    });
});
