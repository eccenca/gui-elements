import React from "react";
import { useStoreApi } from "@xyflow/react";

/**
 * Keeps a dragged connection at the mouse pointer when the page is scrolled during the drag operation.
 * It must be rendered inside the `ReactFlow` v12 component.
 *
 * React Flow measures the position of the canvas only once, when the drag operation starts (still the case in v13.1).
 * If the canvas is moved afterwards, then the connection line and the search for the nearest handle are off by that distance.
 * There is no option to update the position, so React Flow gets a `DOMRect` that is updated here.
 * This can be removed when https://github.com/xyflow/xyflow/issues/6272 is fixed.
 */
export const ConnectionScrollSync = () => {
    const reactFlowStore = useStoreApi();

    React.useEffect(() => {
        /** The canvas position that is used by React Flow for the current drag operation. */
        let canvasPosition: DOMRect | undefined;
        let stopProvidingPosition: (() => void) | undefined;

        const onDragStart = ({ target }: Event) => {
            const { domNode } = reactFlowStore.getState();
            if (
                !domNode ||
                !(target instanceof Element) ||
                !domNode.contains(target) ||
                !target.closest(".react-flow__handle, .react-flow__edgeupdater")
            ) {
                return;
            }
            stopProvidingPosition?.();
            const position = domNode.getBoundingClientRect();
            canvasPosition = position;
            // Only until React Flow has handled this event
            domNode.getBoundingClientRect = () => position;
            const timeout = setTimeout(() => stopProvidingPosition?.());
            stopProvidingPosition = () => {
                clearTimeout(timeout);
                stopProvidingPosition = undefined;
                // removes only the function from above, the original one is inherited
                delete (domNode as Partial<HTMLElement>).getBoundingClientRect;
            };
        };

        // Called before React Flow handles the same event
        const onDrag = () => {
            const { domNode } = reactFlowStore.getState();
            if (canvasPosition && domNode) {
                const { x, y } = domNode.getBoundingClientRect();
                canvasPosition.x = x;
                canvasPosition.y = y;
            }
        };

        const onDragEnd = () => {
            canvasPosition = undefined;
        };

        // The pointer has not moved in the browser window, but on the canvas
        const onScroll = () => {
            const { connection, domNode } = reactFlowStore.getState();
            if (canvasPosition && connection.inProgress && domNode) {
                domNode.ownerDocument.dispatchEvent(
                    new MouseEvent("mousemove", {
                        clientX: canvasPosition.x + connection.pointer.x,
                        clientY: canvasPosition.y + connection.pointer.y,
                    }),
                );
            }
        };

        const listeners: [string, (event: Event) => void][] = [
            ["mousedown", onDragStart],
            ["touchstart", onDragStart],
            ["mousemove", onDrag],
            ["touchmove", onDrag],
            ["mouseup", onDragEnd],
            ["touchend", onDragEnd],
            // scroll events do not bubble, but this also gets the ones of scrollable parent elements
            ["scroll", onScroll],
        ];
        listeners.forEach(([type, listener]) => window.addEventListener(type, listener, true));
        return () => {
            listeners.forEach(([type, listener]) => window.removeEventListener(type, listener, true));
            stopProvidingPosition?.();
        };
    }, [reactFlowStore]);

    return null;
};
