import React from "react";
import { ConnectionState, useNodeId, useStoreApi, useUpdateNodeInternals } from "@xyflow/react";

import { CLASSPREFIX as eccgui } from "../../../configuration/constants";

/** Handle ID of the preview handle. It only exists during a drag operation and must never be used in a stored connection. */
export const HANDLE_INSERT_PREVIEW_ID = `${eccgui}-insert-preview`;

const DEFAULT_HIDE_DELAY = 1000;

export interface HandleInsertZoneState {
    /** The node that displays the insert zone. */
    nodeId: string;
    /** Indexes of the left handles before which a new handle can be inserted. */
    positions: number[];
    /** The position whose button is currently hovered. */
    hoveredPosition?: number;
}

export interface HandleInsertionRequest {
    /** The node the dragged connection points to. */
    nodeId: string;
    /** The handle the dragged connection points to. */
    handleId?: string | null;
    /** The node the dragged connection comes from. */
    fromNodeId: string;
    /** The handle the dragged connection comes from. */
    fromHandleId?: string | null;
}

/**
 * Tells what the release of a dragged connection means for the insert zone.
 * `insert`: the connection was dropped on an insert position.
 * `cancelled`: the connection still points to a preview handle that is not displayed anymore, nothing should be changed.
 */
export type HandleInsertionDrop =
    { type: "insert"; nodeId: string; position: number } | { type: "cancelled"; nodeId: string };

class HandleInsertionStore {
    private zone: HandleInsertZoneState | undefined;
    private listeners = new Set<() => void>();

    getZone = () => this.zone;

    setZone = (zone: HandleInsertZoneState | undefined) => {
        this.zone = zone;
        this.listeners.forEach((listener) => listener());
    };

    subscribe = (listener: () => void) => {
        this.listeners.add(listener);
        return () => {
            this.listeners.delete(listener);
        };
    };
}

/**
 * Connects the canvas, which uses `useHandleInsertion`, to the nodes that display the insert zone.
 * The state is not part of the node data because it is only relevant during a drag operation.
 */
export const HandleInsertionContext = React.createContext<HandleInsertionStore | undefined>(undefined);

const subscribeToNothing = () => () => undefined;

/** Returns the insert zone state if the zone is currently displayed for the surrounding node. */
export const useHandleInsertZone = () => {
    const nodeId = useNodeId();
    const store = React.useContext(HandleInsertionContext);
    const getNodeZone = () => {
        const zone = store?.getZone();
        return zone && zone.nodeId === nodeId ? zone : undefined;
    };
    return React.useSyncExternalStore(store?.subscribe ?? subscribeToNothing, getNodeZone, getNodeZone);
};

interface Point {
    x: number;
    y: number;
}

const contains = (element: Element, { x, y }: Point) => {
    const { left, right, top, bottom } = element.getBoundingClientRect();
    return x >= left && x < right && y >= top && y < bottom;
};

/** The part of the zone that is covered by another node does not count. */
const isOverZone = (zoneElement: Element, pointer: Point) => {
    if (!contains(zoneElement, pointer)) return false;
    const topmostNode = zoneElement.ownerDocument.elementFromPoint(pointer.x, pointer.y)?.closest(".react-flow__node");
    return !topmostNode || topmostNode.contains(zoneElement);
};

const insertPositionAt = (zoneElement: Element, pointer: Point): number | undefined => {
    const target = Array.from(zoneElement.querySelectorAll<HTMLElement>("[data-insert-position]")).find((element) =>
        contains(element, pointer),
    );
    return target ? Number(target.dataset.insertPosition) : undefined;
};

export interface UseHandleInsertionProps {
    /**
     * Returns the indexes of the left handles before which the dragged connection can be inserted.
     * The insert zone is not displayed for an empty list.
     * It is called when a connection dragged from a source handle, or the target end of an existing edge, points to a target handle.
     *
     * This is the only check before a connection is inserted.
     * It is also called for handles that do not allow the connection, so the result must consider if the connection is valid.
     * It is not called again if the handles change during the drag operation, so check the position again before inserting.
     */
    getInsertPositions: (request: HandleInsertionRequest) => number[];
    /** Time in ms the insert zone is still displayed after the pointer has left it and the connection does not point to a handle of the node anymore. */
    hideDelay?: number;
}

/**
 * Manages the insert zone of nodes during a drag operation.
 * It must be used below a `ReactFlowProvider` and supports only React Flow v12.
 * Provide the returned `store` by a `HandleInsertionContext.Provider` around the `ReactFlow` container.
 * Use `ReactFlowExtended` as container, otherwise the hovered position is not found after the page was scrolled during the drag operation.
 */
export const useHandleInsertion = ({ getInsertPositions, hideDelay = DEFAULT_HIDE_DELAY }: UseHandleInsertionProps) => {
    const reactFlowStore = useStoreApi();
    const updateNodeInternals = useUpdateNodeInternals();
    const [store] = React.useState(() => new HandleInsertionStore());
    const currentGetInsertPositions = React.useRef(getInsertPositions);

    React.useEffect(() => {
        currentGetInsertPositions.current = getInsertPositions;
    }, [getInsertPositions]);

    React.useEffect(() => {
        let hideTimer: ReturnType<typeof setTimeout> | undefined;
        let connectionUpdate: number | undefined;
        let requestedHandle: string | undefined;

        const pointerPosition = (connection: ConnectionState): Point | undefined => {
            const canvas = reactFlowStore.getState().domNode?.getBoundingClientRect();
            return connection.pointer && canvas
                ? { x: canvas.left + connection.pointer.x, y: canvas.top + connection.pointer.y }
                : undefined;
        };

        // React Flow evaluates the connection only if the pointer moves, so it does not notice that a handle was added or removed
        const updateConnection = () => {
            const { connection, domNode } = reactFlowStore.getState();
            const pointer = pointerPosition(connection);
            if (pointer) {
                domNode?.ownerDocument.dispatchEvent(
                    new MouseEvent("mousemove", { clientX: pointer.x, clientY: pointer.y }),
                );
            }
        };

        const stopHideTimer = () => {
            if (hideTimer !== undefined) clearTimeout(hideTimer);
            hideTimer = undefined;
        };

        const changeZone = (zone: HandleInsertZoneState | undefined) => {
            const previousZone = store.getZone();
            store.setZone(zone);
            const nodesWithChangedPreview = [
                ...(previousZone?.hoveredPosition !== undefined ? [previousZone.nodeId] : []),
                ...(zone?.hoveredPosition !== undefined ? [zone.nodeId] : []),
            ];
            if (nodesWithChangedPreview.length > 0) {
                updateNodeInternals([...new Set(nodesWithChangedPreview)]);
                if (connectionUpdate !== undefined) cancelAnimationFrame(connectionUpdate);
                // `updateNodeInternals` measures the handles in the next frame, too, but was scheduled before
                connectionUpdate = requestAnimationFrame(updateConnection);
            }
        };

        const onConnectionChange = (connection: ConnectionState) => {
            if (!connection.inProgress) {
                stopHideTimer();
                requestedHandle = undefined;
                if (store.getZone()) changeZone(undefined);
                return;
            }

            const { fromHandle, toHandle } = connection;
            const pointer = pointerPosition(connection);
            // only one node displays the zone at a time
            const zoneElement = reactFlowStore.getState().domNode?.querySelector(`.${eccgui}-graphviz__insertzone`);
            const overZone = !!pointer && !!zoneElement && isOverZone(zoneElement, pointer);
            const hoveredPosition = overZone ? insertPositionAt(zoneElement, pointer) : undefined;
            const targetHandle =
                fromHandle.type === "source" && toHandle?.type === "target" && toHandle.id !== HANDLE_INSERT_PREVIEW_ID
                    ? toHandle
                    : undefined;

            if (
                hoveredPosition === undefined &&
                targetHandle &&
                requestedHandle !== `${targetHandle.nodeId} ${targetHandle.id}`
            ) {
                stopHideTimer();
                requestedHandle = `${targetHandle.nodeId} ${targetHandle.id}`;
                const positions = currentGetInsertPositions.current({
                    nodeId: targetHandle.nodeId,
                    handleId: targetHandle.id,
                    fromNodeId: fromHandle.nodeId,
                    fromHandleId: fromHandle.id,
                });
                changeZone(positions.length > 0 ? { nodeId: targetHandle.nodeId, positions } : undefined);
                return;
            }

            const zone = store.getZone();
            if (!zone) return;
            if (zone.hoveredPosition !== hoveredPosition) {
                changeZone({ ...zone, hoveredPosition });
            }

            if (overZone || targetHandle?.nodeId === zone.nodeId) {
                stopHideTimer();
            } else if (hideTimer === undefined) {
                hideTimer = setTimeout(() => {
                    hideTimer = undefined;
                    requestedHandle = undefined;
                    changeZone(undefined);
                }, hideDelay);
            }
        };

        const unsubscribe = reactFlowStore.subscribe((state, previousState) => {
            if (state.connection !== previousState.connection) {
                onConnectionChange(state.connection);
            }
        });

        return () => {
            unsubscribe();
            stopHideTimer();
            if (connectionUpdate !== undefined) cancelAnimationFrame(connectionUpdate);
            store.setZone(undefined);
        };
    }, [reactFlowStore, store, updateNodeInternals, hideDelay]);

    /**
     * Needs to be checked first in `onConnect`, `onConnectEnd`, `onReconnect` and `onReconnectEnd`.
     * If it returns a value then the connection reported by React Flow must be ignored.
     * Insert the connection only in `onConnectEnd` because it is the only callback that is called for every release.
     */
    const getInsertionDrop = React.useCallback((): HandleInsertionDrop | undefined => {
        const zone = store.getZone();
        if (zone?.hoveredPosition !== undefined) {
            return { type: "insert", nodeId: zone.nodeId, position: zone.hoveredPosition };
        }
        const { toHandle } = reactFlowStore.getState().connection;
        return toHandle?.id === HANDLE_INSERT_PREVIEW_ID ? { type: "cancelled", nodeId: toHandle.nodeId } : undefined;
    }, [reactFlowStore, store]);

    return { store, getInsertionDrop };
};
