import React from "react";
import { ConnectionLineComponentProps, ConnectionLineType, Position } from "@xyflow/react";

import { CLASSPREFIX as eccgui } from "../../../configuration/constants";

import { EdgeBezier } from "./EdgeBezier";
import { EdgeDefaultV12Props } from "./EdgeDefaultV12";
import { EdgeStep } from "./EdgeStep";
import { EdgeStraight } from "./EdgeStraight";

/** Length of the arrow head in front of the end of the line, see `ReactFlowMarker`. */
const ARROW_TIP_LENGTH = 3.125;

/**
 * React Flow ends the line in the center of a connected handle.
 * The line is displayed above the nodes, so its arrow head would cover the handle.
 */
const lineEnd = ({ toX, toY, toHandle, toPosition, connectionStatus }: ConnectionLineComponentProps) => {
    if (!toHandle || connectionStatus !== "valid") return { x: toX, y: toY };

    const offsetX = toHandle.width / 2 + ARROW_TIP_LENGTH;
    const offsetY = toHandle.height / 2 + ARROW_TIP_LENGTH;
    switch (toPosition) {
        case Position.Left:
            return { x: toX - offsetX, y: toY };
        case Position.Right:
            return { x: toX + offsetX, y: toY };
        case Position.Top:
            return { x: toX, y: toY - offsetY };
        case Position.Bottom:
            return { x: toX, y: toY + offsetY };
        default:
            return { x: toX, y: toY };
    }
};

export const EdgeNew = (edgeNewProps: ConnectionLineComponentProps) => {
    const { connectionLineType, fromX, fromY, connectionStatus, fromPosition, toPosition } = edgeNewProps;
    const target = lineEnd(edgeNewProps);

    let EdgeType;

    switch (connectionLineType) {
        case ConnectionLineType.Step:
        case ConnectionLineType.SmoothStep:
            EdgeType = EdgeStep;
            break;
        case ConnectionLineType.Bezier:
        case ConnectionLineType.SimpleBezier:
            EdgeType = EdgeBezier;
            break;
        default:
            EdgeType = EdgeStraight;
    }

    return (
        <EdgeType
            {...({
                sourceX: fromX,
                sourceY: fromY,
                targetX: target.x,
                targetY: target.y,
                sourcePosition: fromPosition,
                targetPosition: toPosition,
                data: {
                    strokeType: !connectionStatus ? "dashed" : undefined,
                    edgeSvgProps: { className: `${eccgui}-graphviz__edge--dragged` },
                    intent:
                        connectionStatus === "valid"
                            ? "success"
                            : connectionStatus === "invalid"
                              ? "warning"
                              : "accent",
                },
            } as EdgeDefaultV12Props)}
        />
    );
};
