import React from "react";
import { act, render } from "@testing-library/react";
import { Node, Position, ReactFlow, ReactFlowProvider, useStoreApi } from "@xyflow/react";

import "@testing-library/jest-dom";

import { NodeDefault } from "../../nodes/NodeDefault";
import { HandleDefaultProps } from "../HandleDefault";
import {
    HANDLE_INSERT_PREVIEW_ID,
    HandleInsertionContext,
    HandleInsertionDrop,
    useHandleInsertion,
    UseHandleInsertionProps,
} from "../handleInsertion";

const NODE_HEIGHT = 100;
const NODE_WIDTH = 200;
/** Horizontal distance between the example nodes. */
const NODE_DISTANCE = 1000;
const HIDE_DELAY = 1000;

const nodeIds = ["first", "second"];
const nodeTypes = { default: NodeDefault };

const inputHandles = (count: number): HandleDefaultProps[] =>
    Array.from({ length: count }, (_, index) => ({
        id: `${index}`,
        type: "target",
        position: Position.Left,
        category: "flexible",
    }));

type StoreApi = ReturnType<typeof useStoreApi>;

const setup = (getInsertPositions: UseHandleInsertionProps["getInsertPositions"], handleCount = 4) => {
    let reactFlowStore: StoreApi;
    let getInsertionDrop: () => HandleInsertionDrop | undefined;
    const nodes: Node[] = nodeIds.map((id, index) => ({
        id,
        position: { x: index * NODE_DISTANCE, y: 0 },
        width: NODE_WIDTH,
        height: NODE_HEIGHT,
        data: { label: id, minimalShape: "none", handles: inputHandles(handleCount) },
    }));

    const Canvas = () => {
        const store = useStoreApi();
        const insertion = useHandleInsertion({ getInsertPositions, hideDelay: HIDE_DELAY });
        React.useEffect(() => {
            reactFlowStore = store;
            getInsertionDrop = insertion.getInsertionDrop;
        });
        return (
            <HandleInsertionContext.Provider value={insertion.store}>
                <ReactFlow nodes={nodes} edges={[]} nodeTypes={nodeTypes} />
            </HandleInsertionContext.Provider>
        );
    };
    const { container, unmount } = render(
        <ReactFlowProvider>
            <Canvas />
        </ReactFlowProvider>,
    );

    const node = (id: string) => container.querySelector<HTMLElement>(`[data-id="${id}"].react-flow__node`)!;
    const nodeLeft = (id: string) => nodeIds.indexOf(id) * NODE_DISTANCE;
    const spacing = NODE_HEIGHT / (handleCount + 1);

    return {
        unmount,
        node,
        /** Simulates that React Flow has evaluated a pointer move. */
        drag: (
            pointer: { x: number; y: number },
            target?: { nodeId: string; id: string; type?: string },
            fromType: "source" | "target" = "source",
        ) =>
            act(() =>
                reactFlowStore.setState({
                    connection: {
                        inProgress: true,
                        pointer,
                        from: { x: 0, y: 0 },
                        to: pointer,
                        fromPosition: Position.Right,
                        toPosition: Position.Left,
                        fromHandle: { nodeId: "origin", id: "out", type: fromType },
                        toHandle: target ? { type: "target", ...target } : null,
                    } as unknown as ReturnType<StoreApi["getState"]>["connection"],
                }),
            ),
        release: () => act(() => reactFlowStore.getState().cancelConnection()),
        port: (nodeId: string, index: number) => ({ x: nodeLeft(nodeId), y: spacing * (index + 1) }),
        plus: (nodeId: string, position: number) => ({ x: nodeLeft(nodeId) + 10, y: spacing * (position + 0.5) }),
        outside: (nodeId: string) => ({ x: nodeLeft(nodeId) + NODE_WIDTH + 100, y: 50 }),
        body: (nodeId: string) => ({ x: nodeLeft(nodeId) + 100, y: 50 }),
        positions: (nodeId: string) =>
            Array.from(node(nodeId).querySelectorAll<HTMLElement>("[data-insert-position]")).map((element) =>
                Number(element.dataset.insertPosition),
            ),
        preview: (nodeId: string) => node(nodeId).querySelector<HTMLElement>("[data-insert-preview]"),
        handleTops: (nodeId: string) =>
            Array.from(
                node(nodeId).querySelectorAll<HTMLElement>(".react-flow__handle:not([data-insert-preview])"),
            ).map((element) => element.style.top),
        drop: () => getInsertionDrop(),
    };
};

/** jsdom has no layout, so the relevant elements are placed as they are by the styles. */
const elementRect = (element: Element): DOMRect => {
    const nodeElement = element.closest<HTMLElement>(".react-flow__node");
    if (!nodeElement) return new DOMRect(0, 0, 5000, 5000);
    const left = nodeIds.indexOf(nodeElement.dataset.id!) * NODE_DISTANCE;
    const { insertPosition } = (element as HTMLElement).dataset;
    if (insertPosition !== undefined) {
        const { top, height } = (element as HTMLElement).style;
        const heightPx = (parseFloat(height) * NODE_HEIGHT) / 100;
        return new DOMRect(left + 5, (parseFloat(top) * NODE_HEIGHT) / 100 - heightPx / 2, 14, heightPx);
    }
    if (element.querySelector(":scope > [data-insert-position]")) {
        return new DOMRect(left + 5, 0, 14, NODE_HEIGHT);
    }
    return new DOMRect(left, 0, NODE_WIDTH, NODE_HEIGHT);
};

class ResizeObserverMock implements ResizeObserver {
    observe = () => undefined;
    unobserve = () => undefined;
    disconnect = () => undefined;
}

/** React Flow reads the zoom factor from it when it measures the handles. */
class DOMMatrixReadOnlyMock {
    m22 = 1;
}

describe("useHandleInsertion", () => {
    const originalResizeObserver = global.ResizeObserver;
    const originalDOMMatrixReadOnly = global.DOMMatrixReadOnly;
    const originalElementFromPoint = document.elementFromPoint;
    /** The element at the pointer position, jsdom cannot determine it. */
    let topmostElement: Element | null;

    beforeAll(() => {
        global.ResizeObserver = ResizeObserverMock;
        global.DOMMatrixReadOnly = DOMMatrixReadOnlyMock as unknown as typeof DOMMatrixReadOnly;
        topmostElement = null;
        document.elementFromPoint = () => topmostElement;
    });

    afterAll(() => {
        global.ResizeObserver = originalResizeObserver;
        global.DOMMatrixReadOnly = originalDOMMatrixReadOnly;
        document.elementFromPoint = originalElementFromPoint;
    });

    beforeEach(() => {
        jest.useFakeTimers();
        jest.spyOn(Element.prototype, "getBoundingClientRect").mockImplementation(function (this: Element) {
            return elementRect(this);
        });
    });

    afterEach(() => {
        jest.restoreAllMocks();
        jest.useRealTimers();
    });

    it("displays the offered positions when a connection points to an input handle", () => {
        const getInsertPositions = jest.fn(() => [0, 2]);
        const { drag, port, positions, preview } = setup(getInsertPositions);

        drag(port("first", 1), { nodeId: "first", id: "1" });

        expect(getInsertPositions).toHaveBeenCalledWith({
            nodeId: "first",
            handleId: "1",
            fromNodeId: "origin",
            fromHandleId: "out",
        });
        expect(positions("first")).toEqual([0, 2]);
        expect(positions("second")).toEqual([]);
        expect(preview("first")).toBeNull();
    });

    it("displays nothing when no position is offered", () => {
        const { drag, port, positions } = setup(() => []);
        drag(port("first", 1), { nodeId: "first", id: "1" });
        expect(positions("first")).toEqual([]);
    });

    it("displays nothing when the connection is dragged from an input handle", () => {
        const getInsertPositions = jest.fn(() => [0]);
        const { drag, port, positions } = setup(getInsertPositions);
        drag(port("first", 1), { nodeId: "first", id: "1" }, "target");
        expect(getInsertPositions).not.toHaveBeenCalled();
        expect(positions("first")).toEqual([]);
    });

    it("displays the preview handle only while a position is hovered, without moving the other handles", () => {
        const { drag, port, plus, preview, handleTops } = setup(() => [0, 1, 2]);
        drag(port("first", 1), { nodeId: "first", id: "1" });
        const topsBefore = handleTops("first");

        drag(plus("first", 1), { nodeId: "first", id: "1" });
        expect(preview("first")).toHaveAttribute("data-handleid", HANDLE_INSERT_PREVIEW_ID);
        expect(preview("first")).toHaveStyle({ top: "30%" });
        expect(handleTops("first")).toEqual(topsBefore);

        drag({ x: 0, y: plus("first", 1).y }, { nodeId: "first", id: HANDLE_INSERT_PREVIEW_ID });
        expect(preview("first")).toBeNull();
    });

    it("lets React Flow evaluate the connection again after the preview was added and removed", () => {
        const { drag, port, plus } = setup(() => [0, 1, 2]);
        const onMouseMove = jest.fn();
        document.addEventListener("mousemove", onMouseMove);
        const nextFrames = () => act(() => void jest.advanceTimersByTime(50));

        drag(port("first", 1), { nodeId: "first", id: "1" });
        nextFrames();
        expect(onMouseMove).not.toHaveBeenCalled();

        drag(plus("first", 1), { nodeId: "first", id: "1" });
        nextFrames();
        expect(onMouseMove).toHaveBeenCalledTimes(1);
        expect(onMouseMove.mock.calls[0][0]).toMatchObject({ clientX: 10, clientY: 30 });

        drag(port("first", 1), { nodeId: "first", id: HANDLE_INSERT_PREVIEW_ID });
        nextFrames();
        expect(onMouseMove).toHaveBeenCalledTimes(2);
        document.removeEventListener("mousemove", onMouseMove);
    });

    it("reports an insertion if a position is hovered, even if React Flow reports a neighbouring handle", () => {
        const { drag, port, plus, drop, release } = setup(() => [0, 1, 2]);
        drag(port("first", 1), { nodeId: "first", id: "1" });
        expect(drop()).toBeUndefined();

        drag(plus("first", 2), { nodeId: "first", id: "1" });
        expect(drop()).toEqual({ type: "insert", nodeId: "first", position: 2 });

        release();
        expect(drop()).toBeUndefined();
    });

    it("reports a cancelled drop if the connection still points to a removed preview handle", () => {
        const { drag, port, plus, drop } = setup(() => [0, 1, 2]);
        drag(port("first", 1), { nodeId: "first", id: "1" });
        drag(plus("first", 1), { nodeId: "first", id: HANDLE_INSERT_PREVIEW_ID });
        drag(port("first", 1), { nodeId: "first", id: HANDLE_INSERT_PREVIEW_ID });
        expect(drop()).toEqual({ type: "cancelled", nodeId: "first" });

        drag(port("first", 1), { nodeId: "first", id: "1" });
        expect(drop()).toBeUndefined();
    });

    it("stays while a handle or the zone is targeted and disappears with a delay afterwards, even over the node", () => {
        const { drag, port, plus, body, outside, positions } = setup(() => [0, 1]);
        const wait = (time: number) => act(() => void jest.advanceTimersByTime(time));
        drag(port("first", 1), { nodeId: "first", id: "1" });

        wait(2 * HIDE_DELAY);
        expect(positions("first")).toEqual([0, 1]);

        // over the zone, but not over an offered position
        drag(plus("first", 3));
        wait(2 * HIDE_DELAY);
        expect(positions("first")).toEqual([0, 1]);

        drag(body("first"));
        wait(HIDE_DELAY - 100);
        expect(positions("first")).toEqual([0, 1]);
        drag(port("first", 1), { nodeId: "first", id: "1" });
        wait(HIDE_DELAY);
        expect(positions("first")).toEqual([0, 1]);

        drag(body("first"));
        wait(HIDE_DELAY - 100);
        drag(outside("first"));
        wait(100);
        expect(positions("first")).toEqual([]);

        drag(port("first", 1), { nodeId: "first", id: "1" });
        expect(positions("first")).toEqual([0, 1]);
    });

    it("stays if the connection points to another handle of the node before the delay has passed", () => {
        const { drag, port, body, positions } = setup(() => [0, 1]);
        drag(port("first", 1), { nodeId: "first", id: "1" });
        drag(body("first"));
        act(() => void jest.advanceTimersByTime(HIDE_DELAY - 100));

        drag(port("first", 2), { nodeId: "first", id: "2" });
        act(() => void jest.advanceTimersByTime(HIDE_DELAY));
        expect(positions("first")).toEqual([0, 1]);
    });

    it("ignores an insert position that is covered by another node", () => {
        const { drag, port, plus, node, preview, drop } = setup(() => [0, 1]);
        drag(port("first", 1), { nodeId: "first", id: "1" });

        topmostElement = node("second");
        drag(plus("first", 1), { nodeId: "first", id: "1" });
        expect(!!preview("first")).toBe(false);
        expect(drop()).toBeUndefined();

        topmostElement = node("first");
        drag(plus("first", 1), { nodeId: "first", id: "1" });
        expect(!!preview("first")).toBe(true);
        expect(drop()).toEqual({ type: "insert", nodeId: "first", position: 1 });
    });

    it("disappears if the connection points to another handle of the node that does not support insertion", () => {
        const { drag, port, positions } = setup(({ handleId }) => (handleId === "config" ? [] : [0, 1]));
        drag(port("first", 1), { nodeId: "first", id: "1" });
        expect(positions("first")).toEqual([0, 1]);

        drag(port("first", 0), { nodeId: "first", id: "config" });
        expect(positions("first")).toEqual([]);

        drag(port("first", 1), { nodeId: "first", id: "1" });
        expect(positions("first")).toEqual([0, 1]);
    });

    it("moves to another node immediately", () => {
        const { drag, port, positions } = setup(({ nodeId }) => (nodeId === "first" ? [0, 1] : [2]));
        drag(port("first", 1), { nodeId: "first", id: "1" });
        drag(port("second", 1), { nodeId: "second", id: "1" });
        expect(positions("first")).toEqual([]);
        expect(positions("second")).toEqual([2]);
    });

    it("disappears immediately when the drag operation ends", () => {
        const { drag, port, plus, release, positions, preview } = setup(() => [0, 1]);
        drag(port("first", 1), { nodeId: "first", id: "1" });
        drag(plus("first", 1), { nodeId: "first", id: "1" });
        release();
        expect(positions("first")).toEqual([]);
        expect(preview("first")).toBeNull();
    });
});
