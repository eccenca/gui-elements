import React from "react";
import { render, screen } from "@testing-library/react";
import { Position, ReactFlowProvider } from "@xyflow/react";

import "@testing-library/jest-dom";

import { HandleDefaultProps } from "../handles/HandleDefault";

import { NodeContent } from "./NodeContent";

describe("NodeContent vertical sizing", () => {
    it.each([
        { savedHeight: 900, maxHeight: undefined, expectedMaxHeight: "none" },
        { savedHeight: 900, maxHeight: 600, expectedMaxHeight: "600px" },
        { savedHeight: undefined, maxHeight: undefined, expectedMaxHeight: "400px" },
    ])(
        "applies max-height $expectedMaxHeight with saved height $savedHeight and resize limit $maxHeight",
        ({ savedHeight, maxHeight, expectedMaxHeight }) => {
            render(
                <ReactFlowProvider>
                    <style>
                        {'[data-testid="node-content"] { min-width: 75px; min-height: 75px; max-height: 400px; }'}
                    </style>
                    <NodeContent
                        data-testid="node-content"
                        label="Note"
                        size="medium"
                        minimalShape="none"
                        handles={[]}
                        onNodeResize={jest.fn()}
                        nodeDimensions={savedHeight ? { width: 300, height: savedHeight } : undefined}
                        resizeMaxDimensions={maxHeight ? { height: maxHeight } : undefined}
                    />
                </ReactFlowProvider>,
            );

            const node = screen.getByTestId("node-content");
            expect(node).toHaveStyle({ maxHeight: expectedMaxHeight });
            if (savedHeight) {
                const height = Math.min(savedHeight, maxHeight ?? Infinity);
                expect(node).toHaveStyle({ height: `${height}px` });
                expect(node.parentElement).toHaveStyle({ height: `${height}px` });
            }
        },
    );
});

describe("NodeContent handles", () => {
    const nodeWithInputHandles = (handleIds: string[]) => (
        <ReactFlowProvider>
            <NodeContent
                flowVersion="v12"
                label="Node"
                size="medium"
                minimalShape="none"
                handles={handleIds.map((id): HandleDefaultProps => ({
                    id,
                    type: "target",
                    position: Position.Left,
                    category: "flexible",
                }))}
            />
        </ReactFlowProvider>
    );
    const renderedHandleIds = (container: HTMLElement) =>
        Array.from(container.querySelectorAll(".react-flow__handle")).map((handle) =>
            handle.getAttribute("data-handleid"),
        );

    it.each([
        { change: "the number of handles changes", before: ["0", "1", "2"], after: ["0", "3", "1", "4"] },
        { change: "the number of handles stays the same", before: ["0", "1", "2"], after: ["1", "2", "3"] },
    ])("updates the handle IDs when $change", ({ before, after }) => {
        const { container, rerender } = render(nodeWithInputHandles(before));
        expect(renderedHandleIds(container)).toEqual(before);

        rerender(nodeWithInputHandles(after));

        expect(renderedHandleIds(container)).toEqual(after);
    });
});
