import React from "react";
import { act, fireEvent, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";

import "@testing-library/jest-dom";

import { CLASSPREFIX as eccgui } from "../../configuration/constants";

import Tooltip from "./Tooltip";
import { Default as TooltipStory } from "./Tooltip.stories";

const checkForPlaceholderClass = (container: HTMLElement, tobe: number) => {
    expect(container.getElementsByClassName(`${eccgui}-tooltip__wrapper--placeholder`).length).toBe(tobe);
};

const renderOpenTooltip = (tooltip: React.ReactElement) => act(async () => void render(tooltip));

const defaultSwapPlaceholderDelay = 100;
const passSwapPlaceholderDelay = () => act(() => jest.advanceTimersByTime(defaultSwapPlaceholderDelay * 2));

describe("Tooltip", () => {
    it("should render placeholder automatically for text tooltip", () => {
        const { container } = render(<Tooltip {...TooltipStory.args} content="this is a simple text tooltip" />);
        checkForPlaceholderClass(container, 1);
    });
    it("should render no placeholder automatically for html tooltip", () => {
        const { container } = render(
            <Tooltip {...TooltipStory.args} content={<div>this is a simple text tooltip</div>} />,
        );
        checkForPlaceholderClass(container, 0);
    });
    it("should render placeholder when `usePlaceholder===true`", () => {
        const { container } = render(
            <Tooltip {...TooltipStory.args} content={<div>this is a simple text tooltip</div>} usePlaceholder={true} />,
        );
        checkForPlaceholderClass(container, 1);
    });
    it("should render no placeholder when `usePlaceholder===false`", () => {
        const { container } = render(
            <Tooltip {...TooltipStory.args} content="this is a simple text tooltip" usePlaceholder={false} />,
        );
        checkForPlaceholderClass(container, 0);
    });
    it("should be displayed on first mouse hover when no placeholder is used", async () => {
        const { container } = render(<Tooltip {...TooltipStory.args} usePlaceholder={false} />);
        fireEvent.mouseEnter(container.getElementsByClassName(`${eccgui}-tooltip__wrapper`)[0]);
        expect(await screen.findByText(TooltipStory.args.content)).toBeVisible();
    });
    it("should not be displayed on first mouse hover when placeholder is used but placeholder markup is swapped", async () => {
        const { container } = render(<Tooltip {...TooltipStory.args} usePlaceholder={true} />);
        fireEvent.mouseEnter(container.getElementsByClassName(`${eccgui}-tooltip__wrapper--placeholder`)[0]);
        checkForPlaceholderClass(container, 1);
        await waitFor(() => {
            checkForPlaceholderClass(container, 0);
        });
        expect(screen.queryAllByText(TooltipStory.args.content as string)).toHaveLength(0);
    });
    it("should be displayed on two continues mouse hover when placeholder is used", async () => {
        const { container } = render(<Tooltip {...TooltipStory.args} usePlaceholder={true} />);
        fireEvent.mouseEnter(container.getElementsByClassName(`${eccgui}-tooltip__wrapper`)[0]);
        checkForPlaceholderClass(container, 1);
        await waitFor(() => {
            checkForPlaceholderClass(container, 0);
        });
        expect(screen.queryAllByText(TooltipStory.args.content as string)).toHaveLength(0);
        fireEvent.mouseEnter(container.getElementsByClassName(`${eccgui}-tooltip__wrapper`)[0]);
        expect(await screen.findByText(TooltipStory.args.content as string)).toBeVisible();
    });
    it("should be displayed on focus when no placeholder is used", async () => {
        // Blueprint ignores focus events with null relatedTarget (page-refocus guard), so we tab
        // from a preceding element to produce a non-null relatedTarget.
        render(
            <>
                <button>previous element</button>
                <Tooltip {...TooltipStory.args} usePlaceholder={false} />
            </>,
        );
        const user = userEvent.setup();
        await user.tab(); // focuses "previous element"
        await user.tab(); // focuses tooltip target, relatedTarget is non-null → Blueprint opens
        expect(await screen.findByText(TooltipStory.args.content as string)).toBeVisible();
    });
    it("should be displayed after keyboard focus when placeholder is used", async () => {
        // Use a focusable button child so refocus() can call .focus() on it after the swap.
        // Tab from a preceding element so relatedTarget is non-null when Blueprint handles focus.
        const { container } = render(
            <>
                <button>previous element</button>
                <Tooltip {...TooltipStory.args} usePlaceholder={true}>
                    <button>tooltip target</button>
                </Tooltip>
            </>,
        );
        const user = userEvent.setup();
        await user.tab(); // focuses "previous element"
        await user.tab(); // focuses placeholder inner button, triggers focusin swap
        checkForPlaceholderClass(container, 1);
        await waitFor(() => {
            checkForPlaceholderClass(container, 0);
        });
        expect(await screen.findByText(TooltipStory.args.content as string)).toBeVisible();
    });
    it("should not apply the accent intent class when intent is undefined", async () => {
        await renderOpenTooltip(
            <Tooltip {...TooltipStory.args} isOpen intent={undefined}>
                <span>target</span>
            </Tooltip>,
        );
        expect(document.querySelectorAll(`.${eccgui}-intent--accent`)).toHaveLength(0);
    });
    it("should apply the accent intent class for the custom accent intent", async () => {
        await renderOpenTooltip(
            <Tooltip {...TooltipStory.args} isOpen intent="accent">
                <span>target</span>
            </Tooltip>,
        );
        expect(document.querySelectorAll(`.${eccgui}-intent--accent`)).toHaveLength(1);
    });

    describe("focusability of the placeholder target", () => {
        const placeholderTarget = (container: HTMLElement) =>
            container.getElementsByClassName(`${eccgui}-tooltip__wrapper--placeholder`)[0].children[0];

        it("is focusable by default, like the target of the actual tooltip", () => {
            const { container } = render(
                <Tooltip content="text tooltip">
                    <span>target</span>
                </Tooltip>,
            );
            expect(placeholderTarget(container)).toHaveAttribute("tabindex", "0");
        });
        it("is not focusable with `openOnTargetFocus={false}`", () => {
            const { container } = render(
                <Tooltip content="text tooltip" openOnTargetFocus={false}>
                    <span>target</span>
                </Tooltip>,
            );
            expect(placeholderTarget(container)).not.toHaveAttribute("tabindex");
        });
        it("is not focusable for a click interaction", () => {
            const { container } = render(
                <Tooltip content="text tooltip" interactionKind="click">
                    <span>target</span>
                </Tooltip>,
            );
            expect(placeholderTarget(container)).not.toHaveAttribute("tabindex");
        });
        it("keeps the tab index of the target", () => {
            const { container } = render(
                <Tooltip content="text tooltip">
                    <span tabIndex={-1}>target</span>
                </Tooltip>,
            );
            expect(placeholderTarget(container)).toHaveAttribute("tabindex", "-1");
        });
        it("keeps the same tab index after the placeholder is replaced", async () => {
            const { container } = render(
                <Tooltip content="text tooltip" openOnTargetFocus={false}>
                    <span>target</span>
                </Tooltip>,
            );
            fireEvent.mouseEnter(container.getElementsByClassName(`${eccgui}-tooltip__wrapper--placeholder`)[0]);
            await waitFor(() => checkForPlaceholderClass(container, 0));
            expect(screen.getByText("target")).not.toHaveAttribute("tabindex");
        });
    });

    describe("cancelling the placeholder swap", () => {
        const placeholderElement = (container: HTMLElement) =>
            container.getElementsByClassName(`${eccgui}-tooltip__wrapper--placeholder`)[0];
        beforeEach(() => jest.useFakeTimers());
        afterEach(() => jest.useRealTimers());

        it.each([
            ["a focusable target with an element child", {}, <b key="child">target</b>],
            ["a target with a text child", {}, "target"],
            ["a target with `openOnTargetFocus={false}`", { openOnTargetFocus: false }, <b key="child">target</b>],
            ["a target with a click interaction", { interactionKind: "click" as const }, <b key="child">target</b>],
        ])("keeps the placeholder after a brief hover over %s", (_description, props, child) => {
            const { container } = render(
                <Tooltip content="text tooltip" {...props}>
                    <span>{child}</span>
                </Tooltip>,
            );
            fireEvent.mouseEnter(placeholderElement(container));
            fireEvent.mouseLeave(placeholderElement(container));
            passSwapPlaceholderDelay();
            checkForPlaceholderClass(container, 1);
        });
        it("swaps the placeholder if the focus stays on it", () => {
            const { container } = render(
                <Tooltip content="text tooltip">
                    <span>target</span>
                </Tooltip>,
            );
            fireEvent.focusIn(screen.getByText("target"));
            passSwapPlaceholderDelay();
            checkForPlaceholderClass(container, 0);
        });
        it("keeps the placeholder if the focus leaves it before the delay is over", () => {
            const { container } = render(
                <Tooltip content="text tooltip">
                    <span>target</span>
                </Tooltip>,
            );
            fireEvent.focusIn(screen.getByText("target"));
            fireEvent.focusOut(screen.getByText("target"));
            passSwapPlaceholderDelay();
            checkForPlaceholderClass(container, 1);
        });
        it("swaps the placeholder if the cursor stays on it", () => {
            const { container } = render(
                <Tooltip content="text tooltip" openOnTargetFocus={false}>
                    <span>target</span>
                </Tooltip>,
            );
            fireEvent.mouseEnter(placeholderElement(container));
            passSwapPlaceholderDelay();
            checkForPlaceholderClass(container, 0);
        });
        it("swaps the placeholder after a cancelled hover on the next hover", () => {
            const { container } = render(
                <Tooltip content="text tooltip" openOnTargetFocus={false}>
                    <span>target</span>
                </Tooltip>,
            );
            fireEvent.mouseEnter(placeholderElement(container));
            fireEvent.mouseLeave(placeholderElement(container));
            fireEvent.mouseEnter(placeholderElement(container));
            passSwapPlaceholderDelay();
            checkForPlaceholderClass(container, 0);
        });
    });

    describe("keeping the focus", () => {
        beforeEach(() => jest.useFakeTimers());
        afterEach(() => jest.useRealTimers());

        it.each([
            ["`openOnTargetFocus={false}`", { openOnTargetFocus: false }],
            ["a click interaction", { interactionKind: "click" as const }],
        ])("does not swap the placeholder on focus inside a target with %s", async (_description, props) => {
            const user = userEvent.setup({ advanceTimers: jest.advanceTimersByTime });
            const { container } = render(
                <>
                    <button>before</button>
                    <Tooltip content="text tooltip" {...props}>
                        <span>
                            <button>inner</button>
                        </span>
                    </Tooltip>
                    <button>after</button>
                </>,
            );
            await user.click(screen.getByRole("button", { name: "before" }));
            await user.tab();
            expect(screen.getByRole("button", { name: "inner" })).toHaveFocus();
            passSwapPlaceholderDelay();
            // a swap would re-mount the target and the focused element inside it
            checkForPlaceholderClass(container, 1);
            expect(screen.getByRole("button", { name: "inner" })).toHaveFocus();
            await user.tab();
            expect(screen.getByRole("button", { name: "after" })).toHaveFocus();
        });
        it("keeps the focus on a focusable target when the placeholder is swapped", async () => {
            const user = userEvent.setup({ advanceTimers: jest.advanceTimersByTime });
            const { container } = render(
                <>
                    <button>before</button>
                    <Tooltip content="text tooltip">
                        <span>target</span>
                    </Tooltip>
                </>,
            );
            await user.click(screen.getByRole("button", { name: "before" }));
            await user.tab();
            expect(screen.getByText("target")).toHaveFocus();
            passSwapPlaceholderDelay();
            checkForPlaceholderClass(container, 0);
            expect(screen.getByText("target")).toHaveFocus();
        });
    });
});
