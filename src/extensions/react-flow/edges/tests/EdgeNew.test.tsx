import React from "react";
import { render } from "@testing-library/react";
import { ConnectionLineComponentProps, ConnectionLineType, Position, ReactFlowProvider } from "@xyflow/react";

import { EdgeNew } from "../EdgeNew";

const HANDLE_SIZE = 10;
const ARROW_TIP = 3.125;

describe("EdgeNew", () => {
    const renderedLineEnd = (props: Partial<ConnectionLineComponentProps>) => {
        const { container } = render(
            <ReactFlowProvider>
                <svg>
                    <EdgeNew
                        {...({
                            connectionLineType: ConnectionLineType.Straight,
                            fromX: 0,
                            fromY: 0,
                            toX: 100,
                            toY: 50,
                            fromPosition: Position.Right,
                            toPosition: Position.Left,
                            connectionStatus: null,
                            toHandle: null,
                            ...props,
                        } as ConnectionLineComponentProps)}
                    />
                </svg>
            </ReactFlowProvider>,
        );
        const path = container.querySelector("path")!.getAttribute("d")!;
        return path
            .match(/-?[\d.]+/g)!
            .slice(-2)
            .map(Number);
    };
    const handleAt = (position: Position) => ({
        toPosition: position,
        toHandle: {
            nodeId: "node",
            type: "target" as const,
            position,
            x: 100,
            y: 50,
            width: HANDLE_SIZE,
            height: HANDLE_SIZE,
        },
    });

    it("ends at the pointer if it is not connected to a handle", () => {
        expect(renderedLineEnd({})).toEqual([100, 50]);
    });

    it("ends at the pointer if the handle does not allow the connection", () => {
        expect(renderedLineEnd({ ...handleAt(Position.Left), connectionStatus: "invalid" })).toEqual([100, 50]);
    });

    const offset = HANDLE_SIZE / 2 + ARROW_TIP;
    it.each([
        [Position.Left, [100 - offset, 50]],
        [Position.Right, [100 + offset, 50]],
        [Position.Top, [100, 50 - offset]],
        [Position.Bottom, [100, 50 + offset]],
    ])("ends in front of a connected handle on the %s side", (position, expectedEnd) => {
        expect(renderedLineEnd({ ...handleAt(position), connectionStatus: "valid" })).toEqual(expectedEnd);
    });
});
