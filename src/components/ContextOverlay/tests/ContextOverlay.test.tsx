import React from "react";
import { PopoverInteractionKind } from "@blueprintjs/core";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { omit } from "lodash";

import "@testing-library/jest-dom";

import { CLASSPREFIX as eccgui } from "../../../configuration/constants";

import ContextOverlay, { PopupKind } from "./../ContextOverlay";
import { Default as ContextOverlayStory } from "./../ContextOverlay.stories";

const overlayWrapper = `${eccgui}-contextoverlay`;
const placeholderClass = `${overlayWrapper}__wrapper--placeholder`;

const checkForPlaceholderClass = (container: HTMLElement, tobe: number) => {
    expect(container.getElementsByClassName(placeholderClass).length).toBe(tobe);
};

describe("ContextOverlay", () => {
    it("does not announce generic attached content as a menu", () => {
        render(
            <ContextOverlay content={<p>Attached information</p>}>
                <button>Show information</button>
            </ContextOverlay>,
        );
        expect(screen.getByRole("button", { name: "Show information" })).toHaveAttribute("aria-haspopup", "false");
    });

    it.each([PopupKind.MENU, PopupKind.LISTBOX, PopupKind.DIALOG])(
        "announces an explicit %s before and after replacing the placeholder",
        async (popupKind) => {
            render(
                <ContextOverlay usePlaceholder popupKind={popupKind} content={<div role={popupKind}>Popup</div>}>
                    <button>Open popup</button>
                </ContextOverlay>,
            );
            expect(screen.getByRole("button", { name: "Open popup" })).toHaveAttribute("aria-haspopup", popupKind);
            fireEvent.click(screen.getByRole("button", { name: "Open popup" }));
            expect(await screen.findByText("Popup")).toBeVisible();
            expect(screen.getByRole("button", { name: "Open popup" })).toHaveAttribute("aria-haspopup", popupKind);
        },
    );

    it.each([false, true])(
        "keeps aria-haspopup of the target element instead of popupKind (placeholder: %s)",
        async (usePlaceholder) => {
            render(
                <ContextOverlay
                    usePlaceholder={usePlaceholder}
                    popupKind={PopupKind.MENU}
                    content={<div role="dialog">Popup</div>}
                >
                    <button aria-haspopup="dialog">Open popup</button>
                </ContextOverlay>,
            );
            expect(screen.getByRole("button", { name: "Open popup" })).toHaveAttribute("aria-haspopup", "dialog");
            fireEvent.click(screen.getByRole("button", { name: "Open popup" }));
            expect(await screen.findByText("Popup")).toBeVisible();
            expect(screen.getByRole("button", { name: "Open popup" })).toHaveAttribute("aria-haspopup", "dialog");
        },
    );

    it("keeps aria-haspopup of the target element without popupKind", () => {
        render(
            <ContextOverlay content={<ul role="listbox">Options</ul>}>
                <button aria-haspopup="listbox">Open options</button>
            </ContextOverlay>,
        );
        expect(screen.getByRole("button", { name: "Open options" })).toHaveAttribute("aria-haspopup", "listbox");
    });

    it("does not advertise a menu to a custom target renderer", () => {
        render(
            <ContextOverlay
                content={<p>Attached information</p>}
                renderTarget={(targetProps) => <button {...omit(targetProps, "isOpen")}>Show information</button>}
            />,
        );
        expect(screen.getByRole("button", { name: "Show information" })).toHaveAttribute("aria-haspopup", "false");
    });

    it("should not render placeholder automatically", () => {
        const { container } = render(<ContextOverlay {...ContextOverlayStory.args} />);
        checkForPlaceholderClass(container, 0);
    });
    it("should render placeholder when `usePlaceholder===true`", () => {
        const { container } = render(<ContextOverlay {...ContextOverlayStory.args} usePlaceholder={true} />);
        checkForPlaceholderClass(container, 1);
    });
    it("should render no placeholder when `usePlaceholder===false`", () => {
        const { container } = render(<ContextOverlay {...ContextOverlayStory.args} usePlaceholder={false} />);
        checkForPlaceholderClass(container, 0);
    });
    it("if no placeholder is used the overlay should be displayed on click", async () => {
        const { container } = render(<ContextOverlay {...ContextOverlayStory.args} usePlaceholder={false} />);
        fireEvent.click(container.getElementsByClassName(overlayWrapper)[0]);
        expect(await screen.findByText("Overlay:")).toBeVisible();
    });
    it("if no placeholder is used the overlay should be displayed on hover (hover interactionKind)", async () => {
        const { container } = render(
            <ContextOverlay
                {...ContextOverlayStory.args}
                usePlaceholder={false}
                interactionKind={PopoverInteractionKind.HOVER}
            />,
        );
        fireEvent.mouseEnter(container.getElementsByClassName(overlayWrapper)[0]);
        expect(await screen.findByText("Overlay:")).toBeVisible();
    });
    it("if placeholder is used the overlay should be displayed on click", async () => {
        const { container } = render(<ContextOverlay {...ContextOverlayStory.args} usePlaceholder={true} />);
        fireEvent.click(container.getElementsByClassName(overlayWrapper)[0]);
        expect(await screen.findByText("Overlay:")).toBeVisible();
    });
    it("if placeholder is used the overlay should be displayed on hover (hover interactionKind)", async () => {
        const { container } = render(
            <ContextOverlay
                {...ContextOverlayStory.args}
                usePlaceholder={true}
                interactionKind={PopoverInteractionKind.HOVER}
            />,
        );
        checkForPlaceholderClass(container, 1);
        fireEvent.mouseEnter(container.getElementsByClassName(overlayWrapper)[0]);
        await waitFor(async () => {
            expect(screen.queryByDisplayValue("Overlay:")).toBeNull();
            checkForPlaceholderClass(container, 0);
            // we need to emulate another mouseover to simulate real user behaviour
            fireEvent.mouseOver(container.getElementsByClassName(overlayWrapper)[0]);
            expect(await screen.findByText("Overlay:")).toBeVisible();
        });
    });
});
