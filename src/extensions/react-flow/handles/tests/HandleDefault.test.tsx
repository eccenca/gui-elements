import React from "react";
import { OverlaysProvider } from "@blueprintjs/core";
import { act, fireEvent, render, screen } from "@testing-library/react";

import "@testing-library/jest-dom";

import { HandleDefault } from "../HandleDefault";

jest.mock("react-flow-renderer", () => {
    const React = require("react");
    return {
        Handle: React.forwardRef(
            ({ children, isConnectable, position, type, ...props }: any, ref: React.Ref<HTMLDivElement>) => (
                <div ref={ref} {...props}>
                    {children}
                </div>
            ),
        ),
    };
});

jest.mock("@xyflow/react", () => {
    const React = require("react");
    return {
        Handle: React.forwardRef(
            ({ children, isConnectable, position, type, ...props }: any, ref: React.Ref<HTMLDivElement>) => (
                <div ref={ref} {...props}>
                    {children}
                </div>
            ),
        ),
    };
});

jest.mock("../../versionsupport", () => ({
    useReactFlowVersion: () => "v9",
}));

describe("HandleDefault", () => {
    const renderHandleWithTooltip = () =>
        render(
            <OverlaysProvider>
                <HandleDefault
                    type="target"
                    isConnectable={true}
                    data-testid="handle"
                    data={{
                        extendedTooltip: "This is another Tooltip",
                        tooltipProps: {
                            hoverOpenDelay: 0,
                        },
                    }}
                />
            </OverlaysProvider>,
        );

    it("shows the extended tooltip on handle hover", async () => {
        renderHandleWithTooltip();

        fireEvent.mouseEnter(screen.getByTestId("handle"));

        expect(await screen.findByText("This is another Tooltip")).toBeVisible();
    });

    it("does not show the extended tooltip while something is dragged over the handle", () => {
        jest.useFakeTimers();
        renderHandleWithTooltip();

        fireEvent.mouseEnter(screen.getByTestId("handle"), { buttons: 1 });
        act(() => void jest.advanceTimersByTime(1000));

        expect(screen.queryByText("This is another Tooltip")).not.toBeInTheDocument();
        jest.useRealTimers();
    });
});
