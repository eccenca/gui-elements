import React from "react";
import { act, fireEvent, render } from "@testing-library/react";
import { Handle, Node, NodeProps, Position, ReactFlowProvider, useStoreApi } from "@xyflow/react";

import { ReactFlowV12Container } from "../ReactFlowV12";

const HANDLE_ID = "port";
const HANDLE_SIZE = 10;

const TestNode = ({ data }: NodeProps<Node<{ type: "source" | "target" }>>) => (
    <Handle id={HANDLE_ID} type={data.type} position={data.type === "source" ? Position.Right : Position.Left} />
);
const nodeTypes = { test: TestNode };

const node = (id: string, type: "source" | "target", x: number): Node => ({
    id,
    type: "test",
    position: { x, y: 0 },
    width: 100,
    height: 100,
    data: { type },
    handles: [
        {
            id: HANDLE_ID,
            type,
            position: type === "source" ? Position.Right : Position.Left,
            x: type === "source" ? 100 - HANDLE_SIZE / 2 : -HANDLE_SIZE / 2,
            y: 50 - HANDLE_SIZE / 2,
            width: HANDLE_SIZE,
            height: HANDLE_SIZE,
        },
    ],
});
const nodes = [node("from", "source", 0), node("to", "target", 500)];

describe("ReactFlowV12Container", () => {
    const originalResizeObserver = global.ResizeObserver;
    const originalElementFromPoint = document.elementFromPoint;
    /** Position of the canvas in the browser window. */
    let canvasTop: number;

    beforeEach(() => {
        canvasTop = 200;
        global.ResizeObserver = class {
            observe = () => undefined;
            unobserve = () => undefined;
            disconnect = () => undefined;
        };
        document.elementFromPoint = () => null;
        jest.useFakeTimers();
        jest.spyOn(Element.prototype, "getBoundingClientRect").mockImplementation(
            () => new DOMRect(0, canvasTop, 1000, 1000),
        );
    });

    afterEach(() => {
        jest.restoreAllMocks();
        jest.useRealTimers();
        global.ResizeObserver = originalResizeObserver;
        document.elementFromPoint = originalElementFromPoint;
    });

    const setup = () => {
        let store: ReturnType<typeof useStoreApi>;
        const Store = () => {
            store = useStoreApi();
            return null;
        };
        const { container, unmount } = render(
            <ReactFlowProvider>
                <ReactFlowV12Container nodes={nodes} edges={[]} nodeTypes={nodeTypes} autoPanOnConnect={false} />
                <Store />
            </ReactFlowProvider>,
        );
        return {
            unmount,
            canvas: container.querySelector<HTMLElement>(".react-flow")!,
            connection: () => store.getState().connection,
            startDrag: () => {
                const handle = container.querySelector('[data-nodeid="from"]')!;
                fireEvent.mouseDown(handle, { button: 0, clientX: 100, clientY: canvasTop + 50 });
                act(() => void jest.advanceTimersByTime(10));
                fireEvent.mouseMove(document, { clientX: 300, clientY: canvasTop + 100 });
            },
            scroll: (distance: number) => {
                canvasTop -= distance;
                fireEvent.scroll(document);
            },
        };
    };

    it("keeps the dragged connection at the mouse pointer when the page is scrolled", () => {
        const { connection, startDrag, scroll } = setup();
        startDrag();
        expect(connection().pointer).toEqual({ x: 300, y: 100 });

        scroll(80);
        expect(connection().pointer).toEqual({ x: 300, y: 180 });
        scroll(-30);
        expect(connection().pointer).toEqual({ x: 300, y: 150 });

        fireEvent.mouseMove(document, { clientX: 310, clientY: canvasTop + 60 });
        expect(connection().pointer).toEqual({ x: 310, y: 60 });
    });

    it("connects to the handle at the mouse pointer after the page was scrolled", () => {
        const { connection, startDrag, scroll } = setup();
        startDrag();
        scroll(80);
        fireEvent.mouseMove(document, { clientX: 495, clientY: canvasTop + 50 });
        expect(connection().toHandle?.nodeId).toBe("to");
    });

    it("considers that the canvas was moved without a scroll event", () => {
        const { connection, startDrag } = setup();
        startDrag();
        canvasTop = 230;
        fireEvent.mouseMove(document, { clientX: 300, clientY: 330 });
        expect(connection().pointer).toEqual({ x: 300, y: 100 });
    });

    it("does nothing when the page is scrolled without a dragged connection", () => {
        const { canvas, connection, startDrag, scroll, unmount } = setup();
        const onMouseMove = jest.fn();
        document.addEventListener("mousemove", onMouseMove);
        scroll(80);
        expect(onMouseMove).not.toHaveBeenCalled();

        startDrag();
        fireEvent.mouseUp(document);
        expect(connection().inProgress).toBe(false);
        onMouseMove.mockClear();
        scroll(80);
        expect(onMouseMove).not.toHaveBeenCalled();
        expect(canvas.getBoundingClientRect().y).toBe(canvasTop);

        document.removeEventListener("mousemove", onMouseMove);
        unmount();
    });
});
